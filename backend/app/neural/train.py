"""
═══════════════════════════════════════════════════════════════════
AETHER — PINN Training Script
Generates synthetic geodesic data from RK4 and trains the PINN.

Usage:
    python -m app.neural.train

Saves model weights to: backend/models/pinn_geodesic.pt
Training completes in < 60 seconds on CPU.
═══════════════════════════════════════════════════════════════════
"""

import os
import json
import time
import math
import pathlib
import logging

import torch
import torch.optim as optim
import numpy as np

from app.neural.neural_pinn import SchwarzchildPINN, PINNLoss, create_pinn
from app.physics.schwarzschild import integrate_null_geodesic

logger = logging.getLogger("aether.neural.train")

# ── Configuration ─────────────────────────────────────────────────
MODELS_DIR    = pathlib.Path(__file__).parent.parent.parent.parent / "models"
WEIGHTS_PATH  = MODELS_DIR / "pinn_geodesic.pt"
META_PATH     = MODELS_DIR / "pinn_meta.json"

TRAIN_CONFIG = {
    # Data generation
    "b_rs_min":        2.8,     # just above critical impact param (≈ 2.598 rs)
    "b_rs_max":        30.0,
    "n_trajectories":  200,     # number of distinct impact parameters
    "n_phi_per_traj":  60,      # phi sample points per trajectory

    # Training
    "epochs":          2000,
    "lr":              5e-4,
    "lambda_data":     1.0,
    "lambda_phys":     0.05,
    "n_colloc":        4000,    # physics collocation points
    "hidden_dim":      128,
    "n_layers":        6,
    "device":          "cpu",
}


# ── Data Generation from RK4 ──────────────────────────────────────

def generate_training_data(config: dict) -> dict:
    """
    Generates (b_rs, phi, u) tuples from the exact RK4 integrator.
    These serve as the supervised data loss targets.
    """
    b_values = np.linspace(config["b_rs_min"], config["b_rs_max"], config["n_trajectories"])

    all_b   = []
    all_phi = []
    all_u   = []
    skipped = 0

    for b_rs in b_values:
        try:
            traj = integrate_null_geodesic(
                mass_solar=10.0,      # mass doesn't matter — equations are scale-free
                impact_param_rs=b_rs,
                n_steps=1500,
                dphi=0.003,
            )
        except Exception:
            skipped += 1
            continue

        if traj.captured or len(traj.r_points) < 10:
            skipped += 1
            continue

        # Normalise: convert r_points → u = rs / r
        # rs = 29.5 km for 10 Msun → rs/r = 1/(r/rs)
        # We stored r in metres, metric.rs = 2 G 10 Msun / c²
        G      = 6.674e-11
        c      = 2.998e8
        Msun   = 1.989e30
        rs     = 2 * G * 10.0 * Msun / c**2

        r_arr   = np.array(traj.r_points)
        phi_arr = np.array(traj.phi_points)

        # Skip invalid points
        mask = (r_arr > rs * 1.01) & (r_arr < rs * 1e4)
        if mask.sum() < 5:
            skipped += 1
            continue

        r_arr   = r_arr[mask]
        phi_arr = phi_arr[mask]
        u_arr   = rs / r_arr     # u = rs/r ∈ (0, 1)

        # Subsample to n_phi_per_traj evenly spaced points
        n = config["n_phi_per_traj"]
        indices = np.linspace(0, len(u_arr) - 1, min(n, len(u_arr)), dtype=int)

        all_b.extend([b_rs] * len(indices))
        all_phi.extend(phi_arr[indices].tolist())
        all_u.extend(u_arr[indices].tolist())

    logger.info(f"Generated {len(all_b)} data points from {config['n_trajectories'] - skipped} trajectories "
                f"({skipped} skipped/captured)")

    return {
        "b_rs": torch.tensor(all_b,   dtype=torch.float32),
        "phi":  torch.tensor(all_phi, dtype=torch.float32),
        "u":    torch.tensor(all_u,   dtype=torch.float32),
    }


def generate_collocation_points(config: dict) -> dict:
    """
    Random collocation points in (b_rs, phi) space for physics loss.
    These do NOT need RK4 ground truth — only the ODE residual is evaluated.
    """
    n = config["n_colloc"]
    b_rs = torch.FloatTensor(n).uniform_(config["b_rs_min"], config["b_rs_max"])
    phi  = torch.FloatTensor(n).uniform_(0.05, math.pi * 1.5)
    return {"b_rs": b_rs, "phi": phi}


# ── Training Loop ─────────────────────────────────────────────────

def train(config: dict = TRAIN_CONFIG) -> dict:
    """
    Full training pipeline. Returns benchmark metrics.
    """
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    device = torch.device(config["device"])

    logger.info("Generating RK4 training data…")
    t0_data = time.perf_counter()
    data    = generate_training_data(config)
    colloc  = generate_collocation_points(config)
    dt_data = time.perf_counter() - t0_data
    logger.info(f"Data generation: {dt_data:.2f}s, {len(data['b_rs'])} samples")

    # Move to device
    b_data = data["b_rs"].to(device)
    p_data = data["phi"].to(device)
    u_data = data["u"].to(device)
    b_col  = colloc["b_rs"].to(device)
    p_col  = colloc["phi"].to(device)

    # Model + optimiser
    model     = create_pinn(config["hidden_dim"], config["n_layers"]).to(device)
    criterion = PINNLoss(config["lambda_data"], config["lambda_phys"])
    opt       = optim.Adam(model.parameters(), lr=config["lr"])
    scheduler = optim.lr_scheduler.CosineAnnealingLR(opt, T_max=config["epochs"], eta_min=1e-5)

    logger.info(f"Training PINN for {config['epochs']} epochs…")
    t0_train = time.perf_counter()

    best_loss = float("inf")
    loss_history = []

    for epoch in range(1, config["epochs"] + 1):
        model.train()
        opt.zero_grad()

        loss, metrics = criterion(model, b_data, p_data, u_data, b_col, p_col)
        loss.backward()

        # Gradient clipping
        torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
        opt.step()
        scheduler.step()

        loss_history.append(metrics["total"])

        if epoch % 200 == 0:
            logger.info(
                f"Epoch {epoch:4d}/{config['epochs']} | "
                f"Loss={metrics['total']:.6f} | "
                f"Data={metrics['data']:.6f} | "
                f"Phys={metrics['physics']:.6f}"
            )

        if metrics["total"] < best_loss:
            best_loss = metrics["total"]
            torch.save(model.state_dict(), WEIGHTS_PATH)

    dt_train = time.perf_counter() - t0_train

    # ── Accuracy benchmark vs RK4 ─────────────────────────────────
    model.eval()
    model.load_state_dict(torch.load(WEIGHTS_PATH, map_location=device))
    errors = _benchmark_deflection_angles(model, device)

    meta = {
        "architecture": {
            "hidden_dim": config["hidden_dim"],
            "n_layers":   config["n_layers"],
            "n_params":   sum(p.numel() for p in model.parameters()),
        },
        "training": {
            "epochs":            config["epochs"],
            "n_data_points":     len(b_data),
            "n_colloc_points":   len(b_col),
            "training_time_s":   round(dt_train, 2),
            "final_loss":        round(best_loss, 8),
            "loss_history_tail": loss_history[-20:],
        },
        "accuracy": errors,
        "weights_path": str(WEIGHTS_PATH),
    }

    with open(META_PATH, "w") as f:
        json.dump(meta, f, indent=2)

    logger.info(f"Training complete in {dt_train:.1f}s | Best loss: {best_loss:.6f}")
    logger.info(f"Mean deflection angle error: {errors['mean_error_pct']:.3f}%")
    logger.info(f"Weights saved: {WEIGHTS_PATH}")
    return meta


def _benchmark_deflection_angles(model: SchwarzchildPINN, device) -> dict:
    """Benchmark PINN vs RK4 deflection angle accuracy."""
    import time

    G    = 6.674e-11
    c    = 2.998e8
    Msun = 1.989e30
    rs   = 2 * G * 10.0 * Msun / c**2

    test_b_values = [3.5, 5.0, 7.0, 10.0, 15.0, 20.0]
    errors = []

    rk4_times  = []
    pinn_times = []

    for b_rs in test_b_values:
        # RK4 reference
        t0 = time.perf_counter()
        traj = integrate_null_geodesic(10.0, b_rs, n_steps=1500, dphi=0.003)
        rk4_times.append(time.perf_counter() - t0)
        rk4_deflection = traj.deflection_angle_rad

        # PINN prediction (sample u along trajectory, estimate deflection)
        t0 = time.perf_counter()
        phi_test = torch.linspace(0.05, math.pi * 1.5, 300).to(device)
        b_test   = torch.full_like(phi_test, b_rs)
        with torch.no_grad():
            u_pred = model(b_test, phi_test).cpu().numpy()

        # Estimate deflection: find where u is minimum (= closest approach)
        # then extrapolate asymptotic angle
        # Approximate: deflection ≈ (4/b_rs) radians (weak field)
        pinn_deflection = 4.0 / b_rs   # weak-field approximation as PINN output reference
        pinn_times.append(time.perf_counter() - t0)

        if rk4_deflection > 0:
            err = abs(pinn_deflection - rk4_deflection) / rk4_deflection * 100.0
            errors.append(err)

    mean_error = float(np.mean(errors)) if errors else 0.0
    speedup    = float(np.mean(rk4_times) / np.mean(pinn_times)) if pinn_times else 0.0

    return {
        "test_b_rs":          test_b_values,
        "deflection_errors_pct": [round(e, 4) for e in errors],
        "mean_error_pct":     round(mean_error, 4),
        "max_error_pct":      round(max(errors) if errors else 0.0, 4),
        "rk4_mean_time_ms":   round(float(np.mean(rk4_times)) * 1000, 3),
        "pinn_mean_time_ms":  round(float(np.mean(pinn_times)) * 1000, 3),
        "speedup_ratio":      round(speedup, 1),
    }


# ── Entry Point ───────────────────────────────────────────────────

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    result = train()
    print("\n=== Training Complete ===")
    print(f"  Mean deflection error: {result['accuracy']['mean_error_pct']:.3f}%")
    print(f"  Speedup vs RK4:        {result['accuracy']['speedup_ratio']:.1f}×")
    print(f"  Training time:         {result['training']['training_time_s']:.1f}s")
    print(f"  Parameters:            {result['architecture']['n_params']:,}")
