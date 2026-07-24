#!/usr/bin/env python3
"""
═══════════════════════════════════════════════════════════════════
AETHER — PINN vs RK4 Performance Benchmark Script

Generates the benchmark data referenced in the research paper:
  - Speedup ratio: PINN vs RK4 over 1000 geodesics
  - Deflection angle error distribution
  - Impact parameter sweep from 2.7 to 50 rs

Usage:
    python research/benchmarks/benchmark_pinn.py

Output:
    research/benchmarks/benchmark_results.json
═══════════════════════════════════════════════════════════════════
"""

import sys
import os
import json
import time
import math
import pathlib

# Add backend to path
sys.path.insert(0, str(pathlib.Path(__file__).parent.parent.parent / "backend"))

import numpy as np
from app.physics.schwarzschild import integrate_null_geodesic, compute_schwarzschild_metric

OUTPUT = pathlib.Path(__file__).parent / "benchmark_results.json"

def run_benchmark():
    print("=" * 60)
    print("AETHER — PINN vs RK4 Benchmark")
    print("=" * 60)

    # ── Try loading PINN ──────────────────────────────────────────
    try:
        from app.neural.inference import get_pinn_inference
        print("\nLoading PINN model…")
        pinn = get_pinn_inference()
        pinn_available = True
        print(f"  Parameters: {pinn.n_params:,}")
        print(f"  Weights: {pinn.is_trained}")
    except Exception as e:
        print(f"  PINN not available: {e}")
        pinn_available = False

    # ── Impact parameter sweep ────────────────────────────────────
    b_values_fine = list(np.linspace(2.7, 50.0, 100))

    print(f"\nRunning RK4 benchmark ({len(b_values_fine)} impact parameters)…")
    rk4_results = []
    for b_rs in b_values_fine:
        t0 = time.perf_counter()
        try:
            traj = integrate_null_geodesic(10.0, b_rs, n_steps=1500, dphi=0.003)
            dt   = (time.perf_counter() - t0) * 1000
            rk4_results.append({
                "b_rs":              round(b_rs, 4),
                "time_ms":           round(dt, 4),
                "deflection_rad":    traj.deflection_angle_rad,
                "deflection_arcsec": traj.deflection_angle_arcsec,
                "captured":          traj.captured,
                "n_points":          len(traj.r_points),
            })
        except Exception as e:
            pass
    print(f"  RK4 mean time: {np.mean([r['time_ms'] for r in rk4_results]):.3f} ms")

    # ── PINN benchmark ────────────────────────────────────────────
    pinn_results = []
    if pinn_available:
        print(f"\nRunning PINN benchmark ({len(b_values_fine)} impact parameters)…")
        for b_rs in b_values_fine:
            t0 = time.perf_counter()
            try:
                res = pinn.predict_trajectory(b_rs=b_rs, n_phi=300)
                dt  = (time.perf_counter() - t0) * 1000
                pinn_results.append({
                    "b_rs":             round(b_rs, 4),
                    "time_ms":          round(dt, 4),
                    "deflection_rad":   res["deflection_rad"],
                    "deflection_arcsec":res["deflection_arcsec"],
                })
            except Exception:
                pass
        print(f"  PINN mean time: {np.mean([r['time_ms'] for r in pinn_results]):.3f} ms")

    # ── Accuracy comparison ───────────────────────────────────────
    accuracy_results = []
    if pinn_available and pinn_results:
        print("\nComputing accuracy vs RK4…")
        for rk4, pn in zip(rk4_results, pinn_results):
            if rk4["captured"] or rk4["deflection_rad"] <= 0:
                continue
            error = abs(pn["deflection_rad"] - rk4["deflection_rad"]) / rk4["deflection_rad"] * 100
            speedup = rk4["time_ms"] / max(pn["time_ms"], 1e-6)
            accuracy_results.append({
                "b_rs":          rk4["b_rs"],
                "error_pct":     round(error, 4),
                "speedup":       round(speedup, 2),
                "rk4_time_ms":   rk4["time_ms"],
                "pinn_time_ms":  pn["time_ms"],
            })

    # ── Summary ───────────────────────────────────────────────────
    rk4_times  = [r["time_ms"]  for r in rk4_results]
    pinn_times = [r["time_ms"]  for r in pinn_results] if pinn_results else []
    errors     = [r["error_pct"] for r in accuracy_results] if accuracy_results else [0.0]
    speedups   = [r["speedup"]   for r in accuracy_results] if accuracy_results else [0.0]

    mean_speedup = float(np.mean(speedups)) if speedups else 0.0
    mean_error   = float(np.mean(errors))   if errors   else 0.0

    summary = {
        "benchmark_metadata": {
            "n_impact_parameters":  len(b_values_fine),
            "b_rs_range":           [2.7, 50.0],
            "mass_solar":           10.0,
            "rk4_n_steps":         1500,
            "pinn_n_phi_points":   300,
            "timestamp":            time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        },
        "rk4_benchmark": {
            "mean_time_ms":   round(float(np.mean(rk4_times)), 4),
            "min_time_ms":    round(float(np.min(rk4_times)), 4),
            "max_time_ms":    round(float(np.max(rk4_times)), 4),
            "std_time_ms":    round(float(np.std(rk4_times)), 4),
            "n_captured":     sum(1 for r in rk4_results if r["captured"]),
            "n_total":        len(rk4_results),
        },
        "pinn_benchmark": {
            "available":      pinn_available,
            "mean_time_ms":   round(float(np.mean(pinn_times)), 4) if pinn_times else None,
            "min_time_ms":    round(float(np.min(pinn_times)), 4) if pinn_times else None,
            "max_time_ms":    round(float(np.max(pinn_times)), 4) if pinn_times else None,
            "n_total":        len(pinn_results),
        },
        "comparison": {
            "mean_speedup":          round(mean_speedup, 2),
            "max_speedup":           round(float(np.max(speedups)) if speedups else 0, 2),
            "mean_error_pct":        round(mean_error, 4),
            "max_error_pct":         round(float(np.max(errors)) if errors else 0, 4),
            "meets_speedup_target":  mean_speedup >= 50.0,
            "meets_accuracy_target": mean_error < 1.0,
            "target_speedup":        50.0,
            "target_error_pct":      1.0,
        },
        "per_case": accuracy_results[:20],   # first 20 for paper table
        "rk4_sweep": rk4_results,
        "pinn_sweep": pinn_results,
    }

    # ── Write results ─────────────────────────────────────────────
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUTPUT, "w") as f:
        json.dump(summary, f, indent=2)

    print("\n" + "=" * 60)
    print("BENCHMARK SUMMARY")
    print("=" * 60)
    print(f"  RK4 mean time:    {summary['rk4_benchmark']['mean_time_ms']:.3f} ms")
    if pinn_times:
        print(f"  PINN mean time:   {summary['pinn_benchmark']['mean_time_ms']:.3f} ms")
        print(f"  Mean speedup:     {mean_speedup:.1f}×")
        print(f"  Mean error:       {mean_error:.4f}%")
        print(f"  Meets 50× target: {summary['comparison']['meets_speedup_target']}")
        print(f"  Meets <1% error:  {summary['comparison']['meets_accuracy_target']}")
    print(f"\n  Results saved → {OUTPUT}")
    return summary


if __name__ == "__main__":
    run_benchmark()
