"""
═══════════════════════════════════════════════════════════════════
AETHER — Kerr Metric Physics Engine
Rotating Black Hole — Boyer-Lindquist Coordinates

Computes:
  - Kerr metric coefficients (g_tt, g_tφ, g_rr, g_θθ, g_φφ)
  - Frame dragging angular velocity (ω = Ω_LT)
  - ISCO for prograde/retrograde orbits (Bardeen formula)
  - Ergosphere radius
  - Penrose process energy extraction
  - Spin-dependent photon ring geometry
═══════════════════════════════════════════════════════════════════
"""

import math
from dataclasses import dataclass
from typing import Tuple

G       = 6.674e-11
C_LIGHT = 2.998e8
M_SUN   = 1.989e30


@dataclass
class KerrMetric:
    """Kerr metric parameters at a given point."""
    mass_solar: float
    spin: float              # a/M dimensionless (0 to 0.998)
    rs: float                # Schwarzschild radius [m]
    r_ergosphere_eq: float   # equatorial ergosphere [m]
    r_isco_pro: float        # prograde ISCO [m]
    r_isco_retro: float      # retrograde ISCO [m]
    r_photon_pro: float      # prograde photon ring [m]
    r_photon_retro: float    # retrograde photon ring [m]
    frame_drag_eq_rad_s: float   # frame dragging at equatorial ergosphere
    specific_ang_momentum: float  # a in [m]
    max_penrose_efficiency: float # max energy extraction efficiency


def compute_kerr_metric(mass_solar: float, spin: float) -> KerrMetric:
    """
    Compute Kerr metric parameters using Boyer-Lindquist formulation.
    spin = a/M (dimensionless), clipped to [0, 0.998].
    """
    a_dim = max(0.0, min(abs(spin), 0.998))  # dimensionless a/M
    M_kg  = mass_solar * M_SUN
    rs    = 2 * G * M_kg / C_LIGHT**2        # Schwarzschild radius
    M_geo = rs / 2.0                          # M in geometric units (= G M / c²)
    a_geo = a_dim * M_geo                     # specific angular momentum [m]

    # ── Ergosphere (equatorial, θ = π/2) ─────────────────────────
    # r_ergo = M + sqrt(M² - a²cos²θ)  → θ=π/2 → r_ergo = M + sqrt(M² - 0) = 2M = rs
    # More carefully: r_ergo(θ) = M + sqrt(M² - a²cos²θ)
    # At equator: r_ergo = M + sqrt(M² - 0) = 2M = rs [but this is in geometric M units]
    # In SI: multiply by 2 (since M_geo = rs/2)
    r_ergo_geo = M_geo + math.sqrt(M_geo**2 - a_geo**2 * 0.0)  # cos²(π/2) = 0
    r_ergo_eq  = 2.0 * r_ergo_geo   # ≈ rs (equatorial)

    # ── ISCO (Bardeen-Press-Teukolsky formula) ────────────────────
    # Z1 = 1 + (1-a²)^{1/3} [(1+a)^{1/3} + (1-a)^{1/3}]
    a = a_dim
    if a < 1e-6:
        r_isco_pro   = 3.0 * rs
        r_isco_retro = 3.0 * rs
    else:
        Z1 = 1.0 + (1.0 - a**2)**(1/3) * ((1.0 + a)**(1/3) + (1.0 - a)**(1/3))
        Z2 = math.sqrt(3.0 * a**2 + Z1**2)
        r_pro   = (3.0 + Z2 - math.sqrt((3.0 - Z1) * (3.0 + Z1 + 2.0*Z2)))  # in M units
        r_retro = (3.0 + Z2 + math.sqrt((3.0 - Z1) * (3.0 + Z1 + 2.0*Z2)))  # in M units
        # Convert to metres: 1 M_geo = rs/2
        r_isco_pro   = r_pro   * rs / 2.0
        r_isco_retro = r_retro * rs / 2.0

    # ── Photon Ring Radii ─────────────────────────────────────────
    # r_ph = 2M{1 + cos[2/3 arccos(∓a)]}   (∓ = prograde/retrograde)
    M_geo_m = rs / 2.0
    if a < 1e-6:
        r_ph_pro   = 1.5 * rs
        r_ph_retro = 1.5 * rs
    else:
        r_ph_pro   = 2.0 * M_geo_m * (1.0 + math.cos((2.0/3.0) * math.acos(-a)))
        r_ph_retro = 2.0 * M_geo_m * (1.0 + math.cos((2.0/3.0) * math.acos(+a)))

    # ── Frame Dragging ────────────────────────────────────────────
    # Lense-Thirring precession rate at equatorial ergosphere
    # Ω_LT = -g_tφ/g_φφ = a M / (r³ + a²r + 2Ma²)  (geometric)
    r_fd  = r_ergo_eq
    r_geo = r_fd / 2.0   # convert to geometric units (M=1 → M_geo=rs/2)
    num   = a_geo * M_geo
    denom = r_geo**3 + a_geo**2 * r_geo + 2.0 * M_geo * a_geo**2
    omega_fd_geo = num / max(denom, 1e-30)
    # Convert from c/rs units to rad/s: multiply by c/rs
    omega_fd_SI  = omega_fd_geo * C_LIGHT / rs

    # ── Penrose Process Max Efficiency ─────────────────────────────
    # η_max = 1 - 1/sqrt(2) ≈ 29%  for a=1 (extreme Kerr)
    # More precisely: η = 1 - (r_isco_pro / rs) * (something)
    # Use: η ≈ 1 - sqrt((1 - E_isco)) where E_isco for prograde ISCO is:
    # E_isco = (1 - 2/(3 r_isco_pro/M))^{1/2}  for Schwarzschild
    r_isco_norm = r_isco_pro / M_geo_m   # in units of M
    if r_isco_norm > 2.0:
        E_isco  = math.sqrt(1.0 - 2.0 / (3.0 * r_isco_norm / 2.0))
        eta_max = 1.0 - E_isco
    else:
        eta_max = 0.42   # extremal Kerr limit

    return KerrMetric(
        mass_solar=mass_solar,
        spin=a_dim,
        rs=rs,
        r_ergosphere_eq=r_ergo_eq,
        r_isco_pro=r_isco_pro,
        r_isco_retro=r_isco_retro,
        r_photon_pro=r_ph_pro,
        r_photon_retro=r_ph_retro,
        frame_drag_eq_rad_s=omega_fd_SI,
        specific_ang_momentum=a_geo,
        max_penrose_efficiency=eta_max,
    )


def kerr_metric_at_point(
    mass_solar: float,
    spin: float,
    r_m: float,
    theta_rad: float = math.pi / 2.0,
) -> dict:
    """
    Full Boyer-Lindquist metric components at (r, θ).
    Returns metric tensor components g_μν and derived quantities.
    """
    M_kg  = mass_solar * M_SUN
    rs    = 2.0 * G * M_kg / C_LIGHT**2
    M_geo = rs / 2.0
    a_dim = max(0.0, min(abs(spin), 0.998))
    a_geo = a_dim * M_geo

    r   = r_m / M_geo    # convert to geometric units (M=1)
    th  = theta_rad

    Delta = r**2 - 2.0*r*1.0 + a_dim**2   # Δ = r² - 2Mr + a² (M=1)
    Sigma = r**2 + (a_dim * math.cos(th))**2  # Σ = r² + a²cos²θ
    sin_th = math.sin(th)
    cos_th = math.cos(th)
    rho2   = Sigma

    g_tt   = -(1.0 - 2.0*r/rho2)
    g_tr   = 0.0
    g_tphi = 2.0 * r * a_dim * sin_th**2 / rho2
    g_rr   = rho2 / max(Delta, 1e-30)
    g_thth = rho2
    g_phph = (r**2 + a_dim**2 + 2.0*r*a_dim**2*sin_th**2/rho2) * sin_th**2

    # Frame drag angular velocity Ω = -g_tφ / g_φφ
    omega_fd = -g_tphi / max(abs(g_phph), 1e-30)

    return {
        "g_tt":   g_tt,
        "g_tphi": g_tphi,
        "g_rr":   g_rr,
        "g_thth": g_thth,
        "g_phph": g_phph,
        "Delta":  Delta,
        "Sigma":  Sigma,
        "frame_drag_omega": omega_fd,
        "r_geometric":      r,
    }


def ergosphere_profile(mass_solar: float, spin: float, n_theta: int = 64) -> dict:
    """
    Compute ergosphere shape as a function of polar angle θ.
    Returns arrays of (θ, r_ergo) pairs in metres for visualisation.
    """
    M_kg  = mass_solar * M_SUN
    rs    = 2.0 * G * M_kg / C_LIGHT**2
    M_geo = rs / 2.0
    a_dim = max(0.0, min(abs(spin), 0.998))
    a_geo = a_dim * M_geo

    thetas = [i * math.pi / (n_theta - 1) for i in range(n_theta)]
    r_ergos = []
    for th in thetas:
        # r_ergo(θ) = M + sqrt(M² - a²cos²θ)  in geometric units
        disc = M_geo**2 - a_geo**2 * math.cos(th)**2
        if disc < 0:
            disc = 0.0
        r_e = M_geo + math.sqrt(disc)
        # Convert back to SI by ×2 (geometric M = rs/2)
        r_ergos.append(r_e * 2.0)

    return {
        "theta_rad": thetas,
        "r_ergo_m":  r_ergos,
        "r_ergo_rs": [r / rs for r in r_ergos],
    }
