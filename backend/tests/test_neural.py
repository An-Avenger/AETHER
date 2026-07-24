"""
═══════════════════════════════════════════════════════════════════
AETHER — Neural PINN Test Suite
Tests the PINN model loading, prediction, and accuracy vs RK4.

Run: pytest backend/tests/test_neural.py -v
Note: First run may trigger auto-training (~20 seconds on CPU).
═══════════════════════════════════════════════════════════════════
"""

import math
import pytest
import torch

from app.neural.neural_pinn import SchwarzchildPINN, PINNLoss, create_pinn


# ── PINN Architecture Tests ───────────────────────────────────────

class TestPINNArchitecture:

    def test_pinn_forward_shape(self):
        """PINN forward pass returns correct tensor shape"""
        model = create_pinn()
        N     = 100
        b_rs  = torch.rand(N) * 20 + 3.0
        phi   = torch.rand(N) * math.pi
        u_out = model(b_rs, phi)
        assert u_out.shape == (N,), f"Expected shape ({N},), got {u_out.shape}"

    def test_pinn_output_in_physical_range(self):
        """u = rs/r must be in (0, 1) — r > rs"""
        model = create_pinn()
        b_rs  = torch.tensor([5.0, 10.0, 20.0])
        phi   = torch.tensor([0.1, 0.5, 1.0])
        u_out = model(b_rs, phi)
        assert (u_out > 0).all(),  "u must be positive (r < ∞)"
        assert (u_out < 1).all(),  "u must be < 1 (r > rs)"

    def test_pinn_physics_residual_shape(self):
        """Physics residual returns correct shape"""
        model = create_pinn()
        N     = 50
        b_rs  = torch.rand(N) * 20 + 3.0
        phi   = torch.rand(N) * math.pi * 1.5
        res   = model.physics_residual(b_rs, phi)
        assert res.shape == (N,), f"Residual shape mismatch: {res.shape}"

    def test_pinn_parameter_count(self):
        """PINN should have > 10k parameters"""
        model  = create_pinn(hidden_dim=128, n_layers=6)
        n_par  = sum(p.numel() for p in model.parameters())
        assert n_par > 10_000, f"Too few parameters: {n_par}"

    def test_pinn_small_model(self):
        """Smaller PINN still runs without error"""
        model = create_pinn(hidden_dim=32, n_layers=3)
        b_rs  = torch.tensor([5.0, 7.0])
        phi   = torch.tensor([0.5, 1.0])
        out   = model(b_rs, phi)
        assert out.shape == (2,)


class TestPINNLoss:

    def test_loss_runs_without_error(self):
        """PINN loss computes without error"""
        model     = create_pinn()
        criterion = PINNLoss()
        N         = 20

        b_data = torch.rand(N) * 20 + 3.0
        p_data = torch.rand(N) * math.pi
        u_tgt  = torch.rand(N) * 0.3   # u ∈ (0, 0.3) — physically reasonable

        b_col  = torch.rand(N) * 20 + 3.0
        p_col  = torch.rand(N) * math.pi * 1.5

        loss, metrics = criterion(model, b_data, p_data, u_tgt, b_col, p_col)

        assert loss.item() >= 0
        assert "total"   in metrics
        assert "data"    in metrics
        assert "physics" in metrics

    def test_data_loss_decreases_with_training(self):
        """Data loss should decrease after a few gradient steps"""
        model     = create_pinn(hidden_dim=32, n_layers=3)
        criterion = PINNLoss(lambda_data=1.0, lambda_phys=0.0)
        opt       = torch.optim.Adam(model.parameters(), lr=1e-3)

        N      = 30
        b_data = torch.rand(N) * 15 + 3.0
        p_data = torch.rand(N) * math.pi
        u_tgt  = torch.full((N,), 0.1)   # constant target for easy convergence
        b_col  = b_data.clone()
        p_col  = p_data.clone()

        losses = []
        for _ in range(30):
            opt.zero_grad()
            loss, m = criterion(model, b_data, p_data, u_tgt, b_col, p_col)
            loss.backward()
            opt.step()
            losses.append(m["data"])

        assert losses[-1] < losses[0], (
            f"Data loss did not decrease: {losses[0]:.6f} → {losses[-1]:.6f}"
        )


# ── Inference Tests (requires trained model or auto-train) ────────

class TestPINNInference:

    @pytest.fixture(scope="class")
    def pinn(self):
        """Load or auto-train the PINN (shared across tests in class)."""
        from app.neural.inference import get_pinn_inference
        return get_pinn_inference()

    def test_pinn_loads(self, pinn):
        """PINN inference object should load without error"""
        assert pinn is not None
        assert pinn.n_params > 0

    def test_predict_trajectory_returns_arrays(self, pinn):
        """predict_trajectory returns all expected keys"""
        result = pinn.predict_trajectory(b_rs=10.0, n_phi=100)
        assert "phi_rad"   in result
        assert "r_rs"      in result
        assert "x_rs"      in result
        assert "y_rs"      in result
        assert "deflection_rad" in result
        assert len(result["phi_rad"]) == 100

    def test_predict_trajectory_timing(self, pinn):
        """PINN prediction should be < 100 ms for 300 points"""
        result = pinn.predict_trajectory(b_rs=5.0, n_phi=300)
        assert result["inference_time_us"] < 100_000, (
            f"Inference too slow: {result['inference_time_us']:.0f} µs"
        )

    def test_compare_with_rk4_structure(self, pinn):
        """compare_with_rk4 returns expected comparison fields"""
        result = pinn.compare_with_rk4(b_rs=10.0)
        assert "pinn_time_ms"       in result
        assert "rk4_time_ms"        in result
        assert "speedup_ratio"      in result
        assert "deflection_error_pct" in result

    def test_rk4_slower_than_pinn(self, pinn):
        """RK4 should be measurably slower than PINN"""
        result = pinn.compare_with_rk4(b_rs=10.0)
        assert result["rk4_time_ms"] > result["pinn_time_ms"], (
            "Expected RK4 to be slower than PINN"
        )

    def test_batch_benchmark_structure(self, pinn):
        """batch_benchmark returns aggregate stats"""
        result = pinn.batch_benchmark([5.0, 10.0, 15.0])
        assert "mean_speedup"    in result
        assert "mean_error_pct"  in result
        assert "n_cases"         in result
        assert result["n_cases"] == 3

    def test_pinn_model_is_not_nan(self, pinn):
        """PINN output must not contain NaN or Inf"""
        import torch
        b = torch.tensor([5.0, 10.0, 20.0])
        p = torch.tensor([0.5, 1.0, 1.5])
        with torch.no_grad():
            u = pinn.model(b, p)
        assert not torch.isnan(u).any(), "PINN output contains NaN"
        assert not torch.isinf(u).any(), "PINN output contains Inf"
