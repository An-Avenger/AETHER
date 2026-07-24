"""
═══════════════════════════════════════════════════════════════════
AETHER — AI Scientist API
Provides a lightweight AI-driven scientific recommendation endpoint
built on top of the existing Gemini assistant.
═══════════════════════════════════════════════════════════════════
"""

from typing import Dict, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.ai.assistant import get_assistant

router = APIRouter()


class ScientistContext(BaseModel):
    mass_solar: float = Field(10.0, ge=0.1, le=1e10)
    spin: float = Field(0.0, ge=0.0, le=0.998)
    bh_type: str = Field("schwarzschild")
    observer_rs: float = Field(50.0, ge=1.01, le=1e5)
    time_dilation: Optional[float] = None
    redshift_z: Optional[float] = None


class ScientistRequest(BaseModel):
    context: ScientistContext
    ask_for: Optional[str] = Field(None, description="Optional area for the AI scientist to focus on")


class ScientistResponse(BaseModel):
    recommendation: str
    mode: str


@router.post("/scientist/recommendation", summary="AI Scientist recommendation for the current simulation")
async def get_scientist_recommendation(req: ScientistRequest) -> ScientistResponse:
    assistant = get_assistant()
    try:
        prompt = (
            "You are AETHER's AI Scientist. Based on the current black hole simulation state, "
            "provide one focused research recommendation and one concrete experiment idea that "
            "the user can explore with this simulator. Be specific, reference the current values "
            "if available, and keep the answer concise."
        )

        if req.ask_for:
            prompt += f" Focus on: {req.ask_for}."

        answer = await assistant.chat(prompt, context=req.context.model_dump())
        return ScientistResponse(recommendation=answer.strip(), mode=assistant.model_name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
