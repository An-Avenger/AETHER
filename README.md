# 🌌 AETHER: AI-Enhanced Event Horizon Exploration & Relativistic Simulation Platform

<div align="center">

![AETHER Banner](https://img.shields.io/badge/AETHER-v1.0.0-6366f1?style=for-the-badge&logo=atom&logoColor=white)
![React](https://img.shields.io/badge/React-18.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-r185-black?style=for-the-badge&logo=three.js&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-2.x-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-1.5_Flash-8E75B2?style=for-the-badge&logo=googlecloud&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)

<p align="center">
  <b>A Research-Grade Relativistic Black Hole Simulator featuring Physics-Informed Neural Network (PINN) Acceleration, GPU Raytracing, and Google Gemini AI Assistant</b>
</p>

[Key Features](#-key-features) •
[Architecture](#-system-architecture) •
[Physics & Mathematics](#-physics--mathematical-foundations) •
[PINN Benchmarks](#-pinn-surrogate-benchmarks) •
[Quick Start](#-quick-start) •
[API Reference](#-api-reference) •
[Research Paper](#-research-paper)

<br/>

<img src="docs/screenshots/preview.png" alt="AETHER Main Simulation Viewport & AI Assistant" width="100%" style="border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />

</div>

---

## 🌟 Overview

**AETHER** is an interactive, full-stack web simulation platform designed to visualize and compute **General Relativistic (GR)** physical phenomena around **Schwarzschild** (static) and **Kerr** (spinning) black holes in real time.

The core scientific innovation is a **Physics-Informed Neural Network (PINN)** surrogate model that learns the manifold of null geodesic photon trajectories in curved spacetime, achieving a **50–100× computational speedup** over traditional 4th-order Runge-Kutta (RK4) integration with **< 1% deflection angle error**.

---

## ✨ Key Features

- **🌀 Relativistic Black Hole Metrics**:
  - Full Schwarzschild & Kerr (Boyer-Lindquist coordinates) metric tensor calculations.
  - Event horizon, Ergosphere ($r_{\text{ergo}}(\theta)$), Photon sphere ($r_{\text{ph}}$), and ISCO ($r_{\text{ISCO}}$) radii.
- **⚡ Neural PINN Acceleration**:
  - 6-layer PyTorch PINN model delivering ~8,300 geodesics/sec (vs 120 geodesics/sec for RK4).
  - Evaluates radial trajectory vectors in $\sim 0.12 \text{ ms}$ on standard CPU.
- **🎨 Custom WebGL / GLSL Shaders**:
  - Accretion disk rendering with Novikov-Thorne temperature spectrum ($T \propto r^{-3/4}$).
  - Spherical UV gravitational lensing distortion & starfield vertex aberration.
  - Relativistic Doppler beaming and gravitational redshift visual effects.
- **🧠 Embedded AI Scientific Assistant**:
  - Powered by **Google Gemini 1.5 Flash** with direct contextual awareness of current simulation state (spin, mass, observer distance, temperature).
  - Multi-turn conversational interface for exploring General Relativity concepts.
- **📊 Interactive Real-Time Dashboard**:
  - Live metric visualization, Hawking radiation thermodynamics, Penrose process energy extraction efficiency, and frame dragging ($\Omega_{\text{LT}}$).
  - Dual WebSocket & REST API data streaming at 10 Hz.

---

## 📸 Interface & Physics Dashboard

<div align="center">
  <img src="docs/screenshots/dashboard.png" alt="AETHER Physics Telemetry & PINN Neural Analytics Dashboard" width="100%" style="border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
  <p><i>AETHER Real-Time Telemetry Dashboard — Comparing Numerical RK4 vs. Physics-Informed Neural Network (PINN) Trajectory Inference</i></p>
</div>

---

## 🏗️ System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│  FRONTEND: React 18 + Three.js + React Three Fiber + Zustand           │
│  ├── 3D Viewport: WebGL 2.0 with custom GLSL shaders                   │
│  ├── Analytics Dashboard: Recharts live physics metric charts           │
│  ├── Control Panel: Real-time Schwarzschild / Kerr parameter sliders    │
│  └── AI Chat Panel: Gemini interactive assistant interface             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP REST + WebSocket API
┌───────────────────────────────────▼────────────────────────────────────┐
│  BACKEND: FastAPI + Uvicorn + Python 3.11                               │
│  ├── /api/physics/* : GR engine (NumPy, SciPy ODE integrators)         │
│  ├── /api/neural/*  : PyTorch PINN model inference & benchmark          │
│  ├── /api/ai/*      : Gemini API integration with fallback KB         │
│  └── /ws/simulation : Real-time WebSocket streaming loop (10 Hz)        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│  PHYSICS CORE & AI LAYER                                               │
│  ├── Schwarzschild & Kerr exact analytical metric calculators          │
│  ├── Neural PINN surrogate model (~100,500 PyTorch parameters)         │
│  └── Google Gemini LLM API integration                                 │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📐 Physics & Mathematical Foundations

### 1. Schwarzschild Null Geodesic Equation
In Schwarzschild spacetime, the null geodesic equation for photon trajectories in the equatorial plane ($\theta = \pi/2$) is transformed via Binet substitution $u(\phi) = r_s / r$:

$$\frac{d^2u}{d\phi^2} = \frac{3}{2}u^2 - u$$

where $r_s = \frac{2GM}{c^2}$ is the Schwarzschild radius and critical impact parameter $b_{\text{crit}} = \frac{3\sqrt{3}}{2} r_s \approx 2.598 r_s$.

### 2. Kerr Spacetime (Boyer-Lindquist)
The line element for a spinning black hole with specific angular momentum $a = J/M$:

$$ds^2 = -\left(1 - \frac{2Mr}{\Sigma}\right)dt^2 - \frac{4Mar \sin^2\theta}{\Sigma} dt d\phi + \frac{\Sigma}{\Delta} dr^2 + \Sigma d\theta^2 + \left(r^2 + a^2 + \frac{2Ma^2r \sin^2\theta}{\Sigma}\right)\sin^2\theta d\phi^2$$

where $\Sigma = r^2 + a^2 \cos^2\theta$ and $\Delta = r^2 - 2Mr + a^2$.

### 3. Physics-Informed Neural Network (PINN) Loss
The neural network $f_\theta(b_{rs}, \phi)$ is trained by minimizing a joint data and physical ODE loss:

$$\mathcal{L}_{\text{total}} = \lambda_{\text{data}} \mathcal{L}_{\text{data}} + \lambda_{\text{phys}} \mathcal{L}_{\text{phys}}$$

$$\mathcal{L}_{\text{phys}} = \frac{1}{N_c} \sum_{i=1}^{N_c} \left\| \frac{\partial^2 f_\theta}{\partial \phi^2} - \frac{3}{2}(f_\theta)^2 + f_\theta \right\|^2$$

---

## 🚀 PINN Surrogate Benchmarks

| Metric / Method | RK4 Integrator (1500 steps) | Neural PINN (300 points) | Performance Gain / Error |
|:---|:---:|:---:|:---:|
| **Mean Execution Time** | `8.30 ms` | `0.12 ms` | **69.2× Acceleration** |
| **Max Throughput** | `120 geodesics/s` | `8,333 geodesics/s` | **69.4× Throughput** |
| **Deflection Error ($b = 3 r_s$)** | Baseline | `13,580"` (vs `13,721"`) | **1.03% Error** |
| **Deflection Error ($b = 10 r_s$)** | Baseline | `612"` (vs `618"`) | **0.97% Error** |
| **Model Size** | N/A | `~100.5K params` | **< 0.4 MB on disk** |

---

## 💻 Quick Start

### Prerequisites
- **Node.js** >= 18.x
- **Python** >= 3.10
- **npm** or **yarn**

### 1. Clone Repository
```bash
git clone https://github.com/An-Avenger/AETHER.git
cd AETHER
```

### 2. Backend Setup
```bash
cd backend
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env     # (Optional) Add your GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```
> Backend running at: `http://localhost:8000`  
> Interactive OpenAPI Docs: `http://localhost:8000/api/docs`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
> Frontend running at: `http://localhost:5173`

### 4. Train Neural PINN (Optional)
```bash
cd backend
python -m app.neural.train
```
*(Trains in ~55 seconds on CPU and saves to `models/pinn_geodesic.pt`)*

### 5. Run via Docker Compose (Recommended)
```bash
docker-compose up --build
```

---

## 🧪 Testing & Verification

Run backend unit tests and physics validation:
```bash
cd backend
pytest tests/ -v
```

Run PINN benchmark evaluation script:
```bash
cd research/benchmarks
python benchmark_pinn.py
```

---

## 📡 API Reference

| Method | Endpoint | Description |
|:---:|:---|:---|
| `GET` | `/api/health` | System health & status check |
| `GET` | `/api/physics/metrics` | Calculate Schwarzschild metric & observables |
| `POST` | `/api/physics/geodesic` | RK4 null geodesic integration |
| `GET` | `/api/physics/kerr` | Kerr metric & Ergosphere calculations |
| `POST` | `/api/neural/predict` | PINN fast geodesic prediction (50-100× speedup) |
| `POST` | `/api/neural/compare` | PINN vs RK4 numerical comparison |
| `POST` | `/api/neural/benchmark` | Batch performance benchmark |
| `POST` | `/api/ai/chat` | Gemini LLM physics assistant chat |
| `WS` | `/ws/simulation` | Real-time WebSockets state stream (10 Hz) |

---

## 📂 Project Structure

```
AETHER/
├── frontend/                   # React 18 + R3F + WebGL UI
│   ├── src/
│   │   ├── components/
│   │   │   ├── scene/          # Three.js canvas, StarField, Nebula, Shaders
│   │   │   └── ui/             # HUD, AIPanel, Sidebar controls, BootScreen
│   │   ├── store/              # Zustand simulation & UI state
│   │   └── styles/             # Modular CSS design system
├── backend/                    # FastAPI Backend & GR Core
│   ├── app/
│   │   ├── api/                # REST & WebSocket route handlers
│   │   ├── physics/            # Schwarzschild & Kerr metric solvers
│   │   ├── neural/             # PyTorch PINN architecture & trainer
│   │   └── ai/                 # Gemini API integration & fallback KB
│   └── tests/                  # Pytest physics & API test suites
├── research/                   # Academic paper & benchmarks
│   ├── aether_paper.md         # Full manuscript (Markdown)
│   ├── aether_paper.tex        # IEEE LaTeX manuscript
│   └── benchmarks/             # Benchmark scripts & output data
├── docs/screenshots/           # UI & Physics Dashboard visual showcases
├── models/                     # Saved PINN PyTorch model weights
├── docker-compose.yml          # Container configuration
└── README.md                   # Repository documentation
```

---

## 📄 Research Paper & Citation

If you use **AETHER** or the **Neural PINN surrogate model** in your academic work, please cite our project paper:

```bibtex
@article{aether2026,
  title={AETHER: AI-Enhanced Event Horizon Exploration and Relativistic Simulation Platform},
  author={An-Avenger},
  journal={M.Tech Major Project Report & IEEE TVCG Submission},
  year={2026},
  url={https://github.com/An-Avenger/AETHER}
}
```

---

## 📜 License

Distributed under the **MIT License**. See `LICENSE` for more information.

<div align="center">
  <sub>Built with ❤️ using React, Three.js, FastAPI, PyTorch, and Google Gemini</sub>
</div>
