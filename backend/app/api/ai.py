"""
═══════════════════════════════════════════════════════════════════
AETHER — AI Assistant API Endpoints
Powered by Google Gemini Pro

Endpoints:
  POST /api/ai/chat       — conversational Q&A
  POST /api/ai/explain    — explain a specific physics metric
  GET  /api/ai/status     — check AI availability
═══════════════════════════════════════════════════════════════════
"""

from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from app.ai.assistant import get_assistant

router = APIRouter()


# ── Request / Response Models ────────────────────────────────────

class ChatMessage(BaseModel):
    role:    str = Field(..., description="'user' or 'model'")
    content: str = Field(..., description="Message text")


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User question")
    context: Optional[Dict[str, Any]] = Field(
        None,
        description="Current simulation parameters to give the AI context",
        example={
            "mass_solar":    10.0,
            "spin":          0.5,
            "bh_type":       "kerr",
            "observer_rs":   50.0,
            "rs_km":         29.53,
            "time_dilation": 0.9901,
            "redshift_z":    0.0101,
        }
    )
    history: Optional[List[ChatMessage]] = Field(
        None,
        description="Previous conversation turns for multi-turn dialogue"
    )


class ExplainRequest(BaseModel):
    metric_name: str   = Field(..., description="Name of the metric to explain")
    value:       float = Field(..., description="Numeric value of the metric")
    unit:        str   = Field("",  description="Unit string")
    context:     Optional[Dict[str, Any]] = None


# ── Endpoints ─────────────────────────────────────────────────────

@router.get("/status", summary="AI assistant availability status")
async def ai_status():
    """Returns whether the Gemini AI assistant is available."""
    assistant = get_assistant()
    return {
        "available":     assistant.available,
        "model":         assistant.model_name if assistant.available else "fallback",
        "mode":          "gemini" if assistant.available else "local-knowledge-base",
        "capabilities":  [
            "astrophysics_qa",
            "metric_explanation",
            "simulation_analysis",
            "gr_concepts",
        ],
    }


@router.post("/chat", summary="Chat with the AETHER AI scientific assistant")
async def ai_chat(req: ChatRequest):
    """
    Ask the AETHER scientific assistant a question about General Relativity,
    black holes, or the current simulation state.

    Optionally provide 'context' with current simulation parameters to get
    context-aware answers. Optionally provide 'history' for multi-turn dialogue.
    """
    assistant = get_assistant()

    history_dicts = None
    if req.history:
        history_dicts = [
            {"role": m.role, "parts": [m.content]}
            for m in req.history
        ]

    response = await assistant.chat(
        message=req.message,
        context=req.context,
        history=history_dicts,
    )

    return {
        "response":      response,
        "mode":          "gemini" if assistant.available else "fallback",
        "context_used":  req.context is not None,
    }


@router.post("/explain", summary="Explain a physics metric in plain language")
async def explain_metric(req: ExplainRequest):
    """
    Get a plain-language explanation of any physics metric displayed
    in the AETHER dashboard (e.g., time dilation, Schwarzschild radius, ISCO).
    """
    assistant = get_assistant()

    response = await assistant.explain_metric(
        metric_name=req.metric_name,
        value=req.value,
        unit=req.unit,
        context=req.context,
    )

    return {
        "metric":    req.metric_name,
        "value":     req.value,
        "unit":      req.unit,
        "explanation": response,
        "mode":      "gemini" if assistant.available else "fallback",
    }


class InsightRequest(BaseModel):
    context: Dict[str, Any] = Field(..., description="Current simulation parameters")


@router.post("/insight", summary="Generate a proactive scientific insight from current simulation state")
async def generate_insight(req: InsightRequest):
    """
    Uses Gemini to generate a fascinating, context-specific scientific insight
    based on the current black hole simulation parameters.
    Perfect for the 'Did you know?' feature in the dashboard.
    """
    assistant = get_assistant()
    insight = await assistant.generate_simulation_insight(req.context)
    return {
        "insight": insight,
        "mode":    "gemini" if assistant.available else "fallback",
    }
