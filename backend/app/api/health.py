"""
AETHER — Health Check API
Returns system health, version, and capability status.
"""

import os
import platform
import time
from datetime import datetime, timezone

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

# Record startup time for uptime calculation
_START_TIME = time.time()


class HealthResponse(BaseModel):
    status: str
    version: str
    uptime_seconds: float
    timestamp: str
    system: dict
    capabilities: dict


def _check_ai_assistant() -> bool:
    """Check if Gemini AI assistant is available."""
    try:
        from app.ai.assistant import get_assistant
        return get_assistant().available
    except Exception:
        return False


def _check_neural_surrogate() -> bool:
    """Check if PINN model is loaded (non-blocking)."""
    try:
        from app.neural import inference as _inf
        return _inf._model is not None
    except Exception:
        return False


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="System health check",
    description="Returns the health status, uptime, and feature capability flags of the AETHER backend.",
)
async def health_check() -> HealthResponse:
    """
    Health check endpoint.

    Returns:
        - status: 'ok' if all systems operational
        - version: API version
        - uptime_seconds: seconds since server start
        - system: platform information
        - capabilities: which AETHER modules are active
    """
    uptime = round(time.time() - _START_TIME, 2)

    ai_ok     = _check_ai_assistant()
    neural_ok = _check_neural_surrogate()
    api_key_set = bool(os.environ.get("GEMINI_API_KEY", ""))

    return HealthResponse(
        status="ok",
        version="1.0.0",
        uptime_seconds=uptime,
        timestamp=datetime.now(timezone.utc).isoformat(),
        system={
            "python_version": platform.python_version(),
            "platform":       platform.system(),
            "architecture":   platform.machine(),
        },
        capabilities={
            "physics_engine":    True,
            "ai_assistant":      ai_ok,
            "gemini_key_set":    api_key_set,
            "neural_surrogate":  neural_ok,
            "websocket_stream":  True,
            "doc_generator":     True,
        },
    )


@router.get("/ping", summary="Lightweight ping", include_in_schema=False)
async def ping():
    return {"pong": True, "ts": datetime.now(timezone.utc).isoformat()}
