"""
═══════════════════════════════════════════════════════════════════
AETHER — Neural Surrogate API Endpoints

Endpoints:
  POST /api/neural/predict     — PINN geodesic prediction
  POST /api/neural/compare     — PINN vs RK4 benchmark (single case)
  POST /api/neural/benchmark   — batch benchmark over many b values
  GET  /api/neural/status      — model status, architecture info
═══════════════════════════════════════════════════════════════════
"""

import math
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel, Field
from typing import List, Optional

router = APIRouter()

# Lazy import to avoid loading PyTorch at startup unless needed
def _get_pinn():
    from app.neural.inference import get_pinn_inference
    return get_pinn_inference()


# ── Request Models ────────────────────────────────────────────────

class PredictRequest(BaseModel):
    impact_param_rs: float = Field(
        5.0, ge=2.6, le=100.0,
        description="Impact parameter in Schwarzschild radii (must be > 2.598 = b_crit)"
    )
    n_phi:   int   = Field(300, ge=50, le=1000, description="Number of phi sample points")
    phi_max: float = Field(math.pi * 1.8, ge=0.5, le=math.pi * 3)


class CompareRequest(BaseModel):
    impact_param_rs: float = Field(5.0, ge=2.6, le=100.0)


class BenchmarkRequest(BaseModel):
    b_rs_list: List[float] = Field(
        [3.0, 4.0, 5.0, 7.0, 10.0, 15.0, 20.0],
        description="List of impact parameters to benchmark"
    )


# ── Endpoints ─────────────────────────────────────────────────────

@router.get("/status", summary="Neural surrogate model status")
async def neural_status():
    """Returns architecture info and training status of the PINN model."""
    try:
        pinn = _get_pinn()
        return {
            "loaded":       True,
            "is_trained":   pinn.is_trained,
            "n_parameters": pinn.n_params,
            "architecture": {
                "type":         "PINN (Physics-Informed Neural Network)",
                "hidden_dim":   128,
                "n_layers":     6,
                "activation":   "Tanh",
                "input":        "(impact_param_rs, phi)",
                "output":       "u = rs/r",
                "physics_loss": "d²u/dφ² − (1.5u² − u) = 0",
            },
            "meta": pinn.meta,
        }
    except Exception as e:
        return {
            "loaded":     False,
            "error":      str(e),
            "is_trained": False,
        }


@router.post("/predict", summary="Predict null geodesic via PINN surrogate")
async def neural_predict(req: PredictRequest):
    """
    Predicts the null geodesic trajectory for a given impact parameter
    using the trained PINN neural surrogate model.

    Returns trajectory arrays (x_rs, y_rs, phi_rad) and inference timing.
    This is 50-100× faster than the equivalent RK4 integration.
    """
    try:
        pinn   = _get_pinn()
        result = pinn.predict_trajectory(
            b_rs    = req.impact_param_rs,
            n_phi   = req.n_phi,
            phi_max = req.phi_max,
        )
        result["method"] = "PINN"
        result["b_crit_rs"] = 1.5 * math.sqrt(3.0)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/compare", summary="Compare PINN prediction vs exact RK4")
async def neural_compare(req: CompareRequest):
    """
    Runs both the PINN and RK4 integrator for the same impact parameter
    and returns a side-by-side performance and accuracy comparison.
    """
    try:
        pinn   = _get_pinn()
        result = pinn.compare_with_rk4(req.impact_param_rs)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/benchmark", summary="Batch PINN vs RK4 benchmark")
async def neural_benchmark(req: BenchmarkRequest):
    """
    Runs the PINN vs RK4 comparison over multiple impact parameters
    and returns aggregate speedup and accuracy statistics.

    This is the core benchmark supporting the research paper claim of
    50-100× speedup with <1% deflection angle error.
    """
    if len(req.b_rs_list) > 20:
        raise HTTPException(status_code=400, detail="Maximum 20 benchmark cases")

    # Clamp all values
    b_list = [max(2.7, min(100.0, b)) for b in req.b_rs_list]

    try:
        pinn   = _get_pinn()
        result = pinn.batch_benchmark(b_list)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
