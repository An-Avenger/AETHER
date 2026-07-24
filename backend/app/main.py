"""
═══════════════════════════════════════════════════════════════════
AETHER Backend — FastAPI Application Entry Point
AI-Enhanced Event Horizon Exploration & Relativistic Simulation Platform

Architecture:
  /api/health     — System health check
  /api/physics/*  — GR physics computations (Schwarzschild + Kerr)
  /api/ai/*       — AI assistant endpoints (Gemini Pro)
  /api/neural/*   — Neural PINN surrogate model
  /ws/simulation  — WebSocket: real-time simulation stream (10 Hz)
═══════════════════════════════════════════════════════════════════
"""

# ── Load .env FIRST before any module imports ─────────────────────
import pathlib as _pathlib
try:
    from dotenv import load_dotenv as _load_dotenv
    _env_file = _pathlib.Path(__file__).parent.parent / ".env"
    if _env_file.exists():
        _load_dotenv(dotenv_path=_env_file, override=True)
except ImportError:
    pass  # python-dotenv not installed — rely on shell env

import logging
import time
import uuid
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from slowapi.middleware import SlowAPIMiddleware
from app.core.config import get_settings

from app.api.health import router as health_router
settings = get_settings()
limiter = Limiter(key_func=get_remote_address, default_limits=[settings.rate_limit])

# ── Structured Logging Setup ──────────────────────────────────────
structlog.configure(
    processors=[
        structlog.contextvars.merge_contextvars,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.stdlib.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.dev.ConsoleRenderer(),
    ],
    wrapper_class=structlog.stdlib.BoundLogger,
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    cache_logger_on_first_use=True,
)
logger = structlog.get_logger("aether.main")

# ── Lifespan (startup / shutdown) ────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("AETHER backend starting", version="1.0.0")

    # Pre-warm the AI assistant synchronously (fast — just reads env)
    try:
        from app.ai.assistant import get_assistant
        get_assistant()
        logger.info("AI assistant initialized")
    except Exception as e:
        logger.warning("AI assistant init failed", error=str(e))

    # Pre-warm PINN in a background thread so startup is non-blocking.
    # The PINN auto-trains if no weights exist (~60s CPU) — we don't want
    # that blocking the server from accepting requests.
    import asyncio
    import threading

    def _warm_pinn():
        try:
            from app.neural.inference import get_pinn_inference
            get_pinn_inference()
            logger.info("PINN neural surrogate ready")
        except Exception as e:
            logger.warning("PINN pre-warm failed", error=str(e))

    threading.Thread(target=_warm_pinn, daemon=True, name="pinn-warmup").start()
    logger.info("PINN warmup started in background thread")

    yield
    logger.info("AETHER backend shutting down")

# ── FastAPI App ───────────────────────────────────────────────────
app = FastAPI(
    title="AETHER Backend API",
    description=(
        "Backend for the AI-Enhanced Event Horizon Exploration & "
        "Relativistic Simulation Platform. Provides GR physics "
        "computations, neural surrogate inference, and AI assistant."
    ),
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, lambda request, exc: JSONResponse(status_code=429, content={"error": "Rate limit exceeded"}))

# ── Middleware ────────────────────────────────────────────────────

# CORS — allow the Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Gzip compression for large physics payloads
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.trusted_hosts)
app.add_middleware(SlowAPIMiddleware)

# ── Request Logging Middleware ────────────────────────────────────
@app.middleware("http")
async def log_requests(request: Request, call_next):
    req_id = str(uuid.uuid4())[:8]
    structlog.contextvars.bind_contextvars(request_id=req_id)
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = (time.perf_counter() - start) * 1000
    logger.info(
        "request",
        method=request.method,
        path=request.url.path,
        status=response.status_code,
        elapsed_ms=round(elapsed_ms, 2),
    )
    response.headers["X-Request-ID"] = req_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Frame-Options"] = "DENY"
    structlog.contextvars.clear_contextvars()
    return response

# ── Global Exception Handler ──────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("unhandled_exception", exc_info=exc, path=request.url.path)
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": "Unexpected server error" if settings.environment == "production" else str(exc),
            "path": str(request.url.path),
        },
    )

# ── Route Registration ────────────────────────────────────────────
app.include_router(health_router, prefix="/api", tags=["health"])

from app.api.physics import router as physics_router
app.include_router(physics_router, prefix="/api/physics", tags=["physics"])

from app.api.ai import router as ai_router
app.include_router(ai_router, prefix="/api/ai", tags=["AI Assistant"])

from app.api.ai_scientist import router as ai_scientist_router
app.include_router(ai_scientist_router, prefix="/api/ai", tags=["AI Scientist"])

from app.api.neural import router as neural_router
app.include_router(neural_router, prefix="/api/neural", tags=["Neural PINN"])

from app.api.websocket import router as ws_router
app.include_router(ws_router, prefix="/ws", tags=["WebSocket"])

from app.api.auth import router as auth_router
from app.api.simulations import router as simulations_router
app.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])
app.include_router(simulations_router, prefix="/api/simulations", tags=["Simulations"])

from app.api.users import router as users_router
app.include_router(users_router, prefix="/api/users", tags=["Users"])


# ── Root ──────────────────────────────────────────────────────────
@app.get("/", include_in_schema=False)
async def root():
    return {
        "name": "AETHER API",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/api/docs",
    }
