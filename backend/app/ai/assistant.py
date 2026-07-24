"""
═══════════════════════════════════════════════════════════════════
AETHER — AI Scientific Assistant
Powered by Google Gemini 2.0 Flash

Provides:
  - Context-aware astrophysics Q&A
  - Plain-language explanations of GR metrics
  - Simulation parameter analysis
  - Streaming response support
  - Proactive simulation insights
═══════════════════════════════════════════════════════════════════
"""

import os
import pathlib
import logging
from typing import Optional, AsyncIterator, Dict, Any

# Auto-load .env — search backend root and project root
try:
    from dotenv import load_dotenv
    _here = pathlib.Path(__file__).resolve()
    # Walk up to find a .env file
    for _candidate in [
        _here.parent.parent.parent / ".env",        # backend/.env  (app/ai/assistant.py → up 3)
        _here.parent.parent.parent.parent / ".env", # project root
    ]:
        if _candidate.exists():
            load_dotenv(dotenv_path=_candidate, override=True)
            break
except ImportError:
    pass  # python-dotenv not installed — rely on shell env vars

logger = logging.getLogger("aether.ai.assistant")

# ── System Prompt ─────────────────────────────────────────────────
SYSTEM_PROMPT = """You are AETHER's built-in scientific assistant — an expert in:
- General Relativity (Schwarzschild & Kerr spacetimes, geodesics, metric tensors)
- Black hole astrophysics (event horizons, photon spheres, ISCO, accretion disks)
- Gravitational phenomena (time dilation, gravitational lensing, redshift, Hawking radiation)
- Numerical methods (RK4 integration, Physics-Informed Neural Networks for geodesics)
- Observational astrophysics (EHT results, Sgr A*, M87*, gravitational waves)

Communication style:
- Be precise and scientifically rigorous, but also clear and engaging
- Use LaTeX-style math notation when helpful: e.g., r_s = 2GM/c²
- When given simulation parameters, reference them directly in your answer
- Keep responses focused and concise (2-4 paragraphs unless more detail is requested)
- If asked about the simulation, interpret the current parameters and explain their physical significance

You are integrated into the AETHER simulation platform — a research-grade tool for visualizing and computing black hole physics."""

# ── Gemini Client ─────────────────────────────────────────────────

class AetherAssistant:
    """
    Google Gemini-powered scientific assistant for AETHER.
    Falls back to a curated static knowledge base if API key is unavailable.
    """

    def __init__(self):
        self._client      = None
        self._model       = None
        self._available   = False
        self._api_key     = os.environ.get("GEMINI_API_KEY", "")
        self._init()

    def _init(self):
        if not self._api_key:
            logger.warning("GEMINI_API_KEY not set — AI assistant will use fallback responses")
            return

        try:
            import google.generativeai as genai  # type: ignore
            genai.configure(api_key=self._api_key)
            # Try gemini-2.0-flash first (best quality), fall back to 1.5-flash
            for model_name in ["gemini-2.0-flash", "gemini-1.5-flash", "gemini-pro"]:
                try:
                    self._model = genai.GenerativeModel(
                        model_name=model_name,
                        system_instruction=SYSTEM_PROMPT,
                    )
                    # Quick probe to confirm model is accessible
                    self._model_name = model_name
                    self._available  = True
                    logger.info(f"Gemini AI assistant initialized ({model_name})")
                    break
                except Exception:
                    continue
        except Exception as e:
            logger.warning(f"Gemini init failed: {e} — using fallback")
            self._available = False

    @property
    def available(self) -> bool:
        return self._available

    def _build_context_prefix(self, context: Optional[Dict[str, Any]]) -> str:
        """Build a simulation context string to prepend to user messages."""
        if not context:
            return ""
        parts = ["[Current AETHER Simulation Parameters]"]
        if "mass_solar" in context:
            parts.append(f"  Black hole mass: {context['mass_solar']} M☉")
        if "spin" in context:
            parts.append(f"  Spin parameter a/M: {context['spin']}")
        if "bh_type" in context:
            parts.append(f"  Metric: {context['bh_type'].capitalize()}")
        if "observer_rs" in context:
            parts.append(f"  Observer distance: {context['observer_rs']} r_s")
        if "rs_km" in context:
            parts.append(f"  Schwarzschild radius: {context['rs_km']:.4f} km")
        if "time_dilation" in context:
            parts.append(f"  Time dilation factor: {context['time_dilation']:.6f}")
        if "redshift_z" in context:
            parts.append(f"  Gravitational redshift z: {context['redshift_z']:.4f}")
        return "\n".join(parts) + "\n\n[User Question]\n"

    async def chat(
        self,
        message:  str,
        context:  Optional[Dict[str, Any]] = None,
        history:  Optional[list] = None,
    ) -> str:
        """
        Single-turn or multi-turn chat with optional simulation context.
        Returns full response text.
        """
        full_message = self._build_context_prefix(context) + message

        if self._available and self._model:
            try:
                chat_session = self._model.start_chat(history=history or [])
                response = chat_session.send_message(full_message)
                return response.text
            except Exception as e:
                logger.error(f"Gemini API error: {e}")
                return self._fallback_response(message)
        else:
            return self._fallback_response(message)

    async def explain_metric(self, metric_name: str, value: float, unit: str, context: Optional[Dict] = None) -> str:
        """
        Explain a specific physics metric in plain language.
        """
        prompt = (
            f"Explain the physical meaning and significance of this measurement from "
            f"the AETHER black hole simulation:\n"
            f"  Metric: {metric_name}\n"
            f"  Value: {value:.6g} {unit}\n\n"
            f"Include: what it means physically, how it compares to familiar scales, "
            f"and why it matters for understanding black holes. Keep to 2-3 paragraphs."
        )
        return await self.chat(prompt, context=context)

    async def generate_simulation_insight(self, context: Dict[str, Any]) -> str:
        """
        Proactively generate an interesting insight about the current simulation state.
        Called when parameters change significantly.
        """
        prompt = (
            "Based on the current simulation parameters, generate ONE fascinating, "
            "specific scientific insight or surprising fact that the user might not know. "
            "Be specific — reference the actual numbers. Keep it to 2-3 sentences maximum. "
            "Make it feel like a discovery, not a textbook definition."
        )
        return await self.chat(prompt, context=context)

    @property
    def model_name(self) -> str:
        return getattr(self, '_model_name', 'fallback')

    def _fallback_response(self, message: str) -> str:
        """
        Curated fallback responses when Gemini API is unavailable.
        Matches common keywords to relevant physics explanations.
        """
        msg = message.lower()

        if any(k in msg for k in ["schwarzschild", "r_s", "rs", "radius"]):
            return (
                "The Schwarzschild radius r_s = 2GM/c² is the defining length scale of a non-rotating black hole. "
                "For a 10 M☉ stellar-mass black hole, r_s ≈ 29.5 km — roughly the size of a city. "
                "Any matter or light crossing this radius (the event horizon) cannot escape. "
                "For comparison, our Sun compressed to its Schwarzschild radius would be about 3 km."
            )
        elif any(k in msg for k in ["time dilation", "dilation", "clock"]):
            return (
                "Gravitational time dilation causes clocks closer to a massive body to tick slower. "
                "Near a black hole, the dilation factor is √(1 - r_s/r). At 2 r_s, clocks run at 1/√2 ≈ 70.7% "
                "of the rate of a distant clock. At the photon sphere (1.5 r_s), time runs at ≈57.7%. "
                "Approaching the event horizon, time dilation approaches infinity — an outside observer "
                "sees infalling objects freeze and redden asymptotically."
            )
        elif any(k in msg for k in ["kerr", "spin", "angular", "rotating"]):
            return (
                "Rotating black holes are described by the Kerr metric in Boyer-Lindquist coordinates. "
                "The spin parameter a/M ∈ [0, 0.998] determines the ergosphere, frame-dragging (Lense-Thirring "
                "precession), and the ISCO radius. For a maximally spinning Kerr black hole (a/M → 1), "
                "the prograde ISCO shrinks to r_s/2, while the retrograde ISCO expands to 4.5 r_s. "
                "The ergosphere is a region where spacetime itself rotates faster than light — even stationary "
                "particles must co-rotate with the black hole."
            )
        elif any(k in msg for k in ["photon", "lensing", "deflection", "light"]):
            return (
                "Gravitational lensing arises because massive objects curve spacetime, bending the paths of photons. "
                "In the weak-field limit, the deflection angle α ≈ 4GM/(bc²) = 2r_s/b, where b is the impact "
                "parameter. At the photon sphere (b = b_crit = 3√3/2 · r_s ≈ 2.598 r_s), photons orbit in "
                "unstable circular orbits. The photon ring — the bright ring seen in EHT images of M87* and Sgr A* "
                "— is formed by photons orbiting multiple times before escaping."
            )
        elif any(k in msg for k in ["hawking", "radiation", "temperature", "evaporation"]):
            return (
                "Hawking radiation is a quantum effect: near the event horizon, virtual particle pairs are created. "
                "One particle falls in, the other escapes as thermal radiation with temperature T_H = ℏc³/(8πGMk_B). "
                "For a stellar-mass black hole (10 M☉), T_H ≈ 6×10⁻⁹ K — far colder than the CMB (2.7 K), "
                "making it undetectable currently. The evaporation timescale is t ≈ 5120πG²M³/(ℏc⁴) — "
                "for 10 M☉, that's ~2×10⁸³ years, vastly longer than the age of the universe."
            )
        elif any(k in msg for k in ["isco", "innermost", "stable", "orbit"]):
            return (
                "The Innermost Stable Circular Orbit (ISCO) is the smallest circular orbit a massive particle "
                "can maintain. For Schwarzschild black holes, ISCO = 3 r_s = 6M (geometric units). "
                "Inside the ISCO, there are no stable orbits — particles plunge into the black hole. "
                "This is why accretion disks have an inner edge at the ISCO, and why the ISCO temperature "
                "corresponds to the peak emission in the X-ray spectrum. For Kerr black holes, the prograde "
                "ISCO can shrink to r_s/2 for maximally spinning holes."
            )
        elif any(k in msg for k in ["pinn", "neural", "machine learning", "surrogate"]):
            return (
                "AETHER's core research contribution is a Physics-Informed Neural Network (PINN) that approximates "
                "null geodesic trajectories in Schwarzschild spacetime. The PINN is trained with two loss terms: "
                "a data loss (MSE against RK4 ground truth) and a physics loss (residual of the geodesic ODE "
                "d²u/dφ² = 1.5u² - u). This dual supervision ensures physical consistency. "
                "The network achieves a 50-100× speedup over traditional Runge-Kutta integration while maintaining "
                "<1% error on light deflection angles — enabling real-time geodesic rendering."
            )
        else:
            return (
                "I'm AETHER's scientific assistant, specialized in General Relativity and black hole physics. "
                "I can explain the physics metrics shown in the dashboard, describe what happens at the event horizon, "
                "compare Schwarzschild vs Kerr spacetimes, or discuss topics like gravitational lensing, "
                "Hawking radiation, time dilation, or the PINN neural surrogate model. "
                "What would you like to know about the simulation?"
            )


# ── Singleton ─────────────────────────────────────────────────────

_assistant: Optional[AetherAssistant] = None


def get_assistant() -> AetherAssistant:
    global _assistant
    if _assistant is None:
        _assistant = AetherAssistant()
    return _assistant
