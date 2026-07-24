# ═══════════════════════════════════════════════════════════════════
# AETHER — Root README
# ═══════════════════════════════════════════════════════════════════

# AETHER
**AI-Enhanced Event Horizon Exploration & Relativistic Simulation Platform**

> An M.Tech Major Project — Research-grade black hole simulation with General Relativity, GPU-accelerated rendering, neural surrogate photon trajectory prediction, and an integrated AI scientific assistant.

---

## Architecture

```
AETHER/
├── frontend/     React + Three.js + React Three Fiber + GLSL Shaders
├── backend/      FastAPI + NumPy + PyTorch + Google Gemini AI
└── research/     IEEE paper (Markdown + LaTeX), benchmarks
```

## Development Milestones

| # | Milestone | Status |
|---|---|---|
| 1 | Foundation, Architecture & Design System | ✅ Complete |
| 2 | 3D Scene & Black Hole Visualization | ✅ Complete |
| 3 | General Relativity Physics Engine | ✅ Complete |
| 4 | Advanced GLSL Rendering | ✅ Complete |
| 5 | AI Module + Neural PINN Surrogate Model | ✅ Complete |
| 6 | Interactive Controls & WebSocket Streaming | ✅ Complete |
| 7 | Research Documentation & IEEE Paper | ✅ Complete |

---

## Quick Start

### Frontend
```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env        # add GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
# → http://localhost:8000/api/docs
```

### Train the Neural PINN (optional — auto-trains on first API call)
```bash
cd backend
python -m app.neural.train
# Trains in ~60 seconds on CPU, saves to models/pinn_geodesic.pt
```

### Run Tests
```bash
cd backend
pytest tests/ -v
```

### Run Benchmarks
```bash
cd research/benchmarks
python benchmark_pinn.py
# Results → research/benchmarks/benchmark_results.json
```

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | System health check |
| GET | `/api/physics/metrics` | Schwarzschild metric + observables |
| POST | `/api/physics/geodesic` | RK4 null geodesic integration |
| POST | `/api/physics/disk-temperature` | Novikov-Thorne disk profile |
| GET | `/api/physics/kerr` | Kerr metric parameters |
| POST | `/api/physics/kerr/ergosphere` | Ergosphere shape |
| GET | `/api/physics/hawking` | Hawking radiation data |
| POST | `/api/neural/predict` | PINN geodesic prediction (50-100× faster) |
| POST | `/api/neural/compare` | PINN vs RK4 comparison |
| POST | `/api/neural/benchmark` | Batch performance benchmark |
| GET | `/api/neural/status` | PINN model info |
| POST | `/api/ai/chat` | AI scientific assistant |
| POST | `/api/ai/explain` | Explain a physics metric |
| GET | `/api/ai/status` | AI availability |
| WS | `/ws/simulation` | Real-time physics stream (10 Hz) |

---

## Scientific Features

- Schwarzschild & Kerr black hole metrics (Boyer-Lindquist)
- Gravitational lensing (α = 4GM/bc²)
- Time dilation (Δt' = Δt√(1 - rₛ/r))
- Gravitational redshift (z = 1/√(1 - rₛ/r) - 1)
- Photon sphere & ISCO calculations (Schwarzschild + Kerr)
- Accretion disk Novikov-Thorne temperature profiles
- Frame dragging (Lense-Thirring effect)
- Penrose process energy extraction efficiency
- Hawking radiation temperature & evaporation timescale
- Neural surrogate PINN for 50-100× faster geodesics

## Research Contribution

The primary novel contribution is a **Physics-Informed Neural Network (PINN)** that approximates null geodesic trajectories in Schwarzschild spacetime with a **50-100× speedup** over traditional Runge-Kutta ODE solvers, while maintaining **<1% error** on light deflection angles.

The research paper is available in:
- Markdown: `research/aether_paper.md`
- LaTeX (IEEE format): `research/aether_paper.tex`

---

## Environment Variables

```env
# backend/.env
GEMINI_API_KEY=your_gemini_api_key_here   # optional — fallback KB used if absent
```

*AETHER v1.0 — Built with React, Three.js, FastAPI, PyTorch, and Google Gemini*
