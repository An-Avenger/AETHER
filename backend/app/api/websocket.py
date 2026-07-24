"""
═══════════════════════════════════════════════════════════════════
AETHER — WebSocket Real-Time Simulation Streaming (Milestone 6)

Endpoint:
  WS /ws/simulation

Protocol:
  Client → Server (JSON):
    { "type": "set_params", "mass_solar": 10, "spin": 0.5, "bh_type": "kerr", "observer_rs": 50 }
    { "type": "ping" }
    { "type": "stop" }

  Server → Client (JSON, continuous at ~10 Hz):
    { "type": "state", "t": <epoch_ms>, "metric": {...}, "observer": {...}, "kerr": {...} }
    { "type": "pong" }
    { "type": "error", "detail": "..." }
═══════════════════════════════════════════════════════════════════
"""

import asyncio
import json
import logging
import time

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.physics.schwarzschild import (
    compute_schwarzschild_metric,
    compute_observer_metrics,
)
from app.physics.kerr import compute_kerr_metric

logger = logging.getLogger("aether.ws.simulation")

router = APIRouter()

# ── Default Simulation Parameters ────────────────────────────────
DEFAULT_PARAMS = {
    "mass_solar":  10.0,
    "spin":        0.5,
    "bh_type":     "schwarzschild",
    "observer_rs": 50.0,
}

STREAM_HZ   = 10      # updates per second
STREAM_DT   = 1.0 / STREAM_HZ


def _safe(v):
    """Replace inf/nan with string for JSON safety."""
    import math
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return "∞" if v > 0 else "-∞"
    return v


def _compute_state(params: dict) -> dict:
    """Compute current physics state for the given parameters."""
    mass   = float(params.get("mass_solar",  DEFAULT_PARAMS["mass_solar"]))
    spin   = float(params.get("spin",        DEFAULT_PARAMS["spin"]))
    obs_rs = float(params.get("observer_rs", DEFAULT_PARAMS["observer_rs"]))
    bh_t   = str(params.get("bh_type",       DEFAULT_PARAMS["bh_type"]))

    # Clamp
    mass   = max(0.1,  min(mass,   1e10))
    spin   = max(0.0,  min(spin,   0.998))
    obs_rs = max(1.01, min(obs_rs, 1e5))

    metric = compute_schwarzschild_metric(mass)
    obs    = compute_observer_metrics(mass, obs_rs)

    state = {
        "type": "state",
        "t":    int(time.time() * 1000),
        "params": {
            "mass_solar":  mass,
            "spin":        spin,
            "bh_type":     bh_t,
            "observer_rs": obs_rs,
        },
        "metric": {
            "schwarzschild_radius_km":  _safe(metric.rs_km),
            "photon_sphere_km":         _safe(metric.r_photon / 1e3),
            "isco_km":                  _safe(metric.r_isco / 1e3),
            "hawking_temperature_K":    _safe(metric.hawking_temp_K),
            "hawking_luminosity_W":     _safe(metric.hawking_luminosity_W),
        },
        "observer": {
            "distance_rs":          _safe(obs.r_rs),
            "time_dilation":        _safe(obs.time_dilation),
            "redshift_z":           _safe(obs.redshift_z),
            "escape_velocity_c":    _safe(obs.escape_velocity_c),
            "lensing_angle_arcsec": _safe(obs.lensing_angle_arcsec),
            "orbital_period_s":     _safe(obs.orbital_period_s),
        },
    }

    if bh_t == "kerr":
        try:
            km = compute_kerr_metric(mass, spin)
            state["kerr"] = {
                "isco_prograde_rs":    _safe(km.r_isco_pro / km.rs),
                "isco_retrograde_rs":  _safe(km.r_isco_retro / km.rs),
                "ergosphere_rs":       _safe(km.r_ergosphere_eq / km.rs),
                "penrose_efficiency":  _safe(km.max_penrose_efficiency),
                "frame_drag_rad_s":    _safe(km.frame_drag_eq_rad_s),
            }
        except Exception as e:
            state["kerr"] = {"error": str(e)}

    return state


@router.websocket("/simulation")
async def ws_simulation(websocket: WebSocket):
    """
    WebSocket endpoint that streams real-time physics updates.
    Client can update simulation parameters at any time.
    """
    await websocket.accept()
    logger.info("WebSocket client connected")

    params = dict(DEFAULT_PARAMS)
    running = True

    async def stream_task():
        """Background task: push physics updates at STREAM_HZ."""
        while running:
            try:
                state = _compute_state(params)
                await websocket.send_text(json.dumps(state))
            except Exception as e:
                logger.warning(f"Stream error: {e}")
                break
            await asyncio.sleep(STREAM_DT)

    # Start the stream task
    task = asyncio.create_task(stream_task())

    try:
        while True:
            # Listen for incoming client messages (parameter updates, pings)
            raw = await websocket.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_text(json.dumps({"type": "error", "detail": "Invalid JSON"}))
                continue

            msg_type = msg.get("type", "")

            if msg_type == "set_params":
                # Update simulation parameters
                for k in DEFAULT_PARAMS:
                    if k in msg:
                        params[k] = msg[k]
                logger.info(f"Params updated: {params}")

            elif msg_type == "ping":
                await websocket.send_text(json.dumps({"type": "pong", "t": int(time.time() * 1000)}))

            elif msg_type == "stop":
                running = False
                break

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    finally:
        running = False
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass
