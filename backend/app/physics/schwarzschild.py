"""
═══════════════════════════════════════════════════════════════════
AETHER — Schwarzschild Metric & Geodesic Physics Engine
General Relativity Physics Module — Milestone 3

Computes:
  - Schwarzschild metric coefficients
  - Null geodesics (photon trajectories) via RK4 integration
  - Timelike geodesics (massive particles)
  - All derived observables: redshift, time dilation, ISCO, photon sphere
  - Gravitational lensing deflection angle
═══════════════════════════════════════════════════════════════════
"""

import math
import numpy as np
from dataclasses import dataclass, field
from typing import List, Tuple, Optional

# ── Physical Constants ────────────────────────────────────────────
G       = 6.674e-11      # m³ kg⁻¹ s⁻²
C_LIGHT = 2.998e8        # m/s
M_SUN   = 1.989e30       # kg
K_B     = 1.381e-23      # J/K
HBAR    = 1.055e-34      # J·s

# ── Data Classes ──────────────────────────────────────────────────

@dataclass
class SchwarzschildMetric:
    """Schwarzschild metric coefficients and derived quantities in SI units."""
    mass_solar: float          # M in solar masses
    mass_kg: float             # M in kg
    rs: float                  # Schwarzschild radius [m]
    rs_km: float               # Schwarzschild radius [km]
    r_photon: float            # Photon sphere radius [m]  = 3/2 * rs
    r_isco: float              # ISCO radius [m]           = 3 * rs
    r_ibco: float              # IBCO radius [m]           = 2 * rs
    hawking_temp_K: float      # Hawking temperature [K]
    hawking_luminosity_W: float # Hawking luminosity [W]

@dataclass
class ObserverMetrics:
    """Relativistic observables at a given observer position."""
    r_rs: float                # observer distance in units of rs
    r_m: float                 # observer distance in metres
    time_dilation: float       # Δt_local / Δt_infinity = sqrt(1 - rs/r)
    redshift_z: float          # gravitational redshift z
    escape_velocity_c: float   # v_esc / c
    orbital_period_s: float    # Keplerian orbital period [s]
    circular_velocity_c: float # circular orbit velocity / c
    lensing_angle_arcsec: float # light deflection angle [arcsec] for b=r

@dataclass
class PhotonTrajectory:
    """Result of a null geodesic integration."""
    r_points: List[float]      # radial coordinates [m]
    phi_points: List[float]    # azimuthal angles [rad]
    x_points: List[float]      # Cartesian x [m]
    y_points: List[float]      # Cartesian y [m]
    deflection_angle_rad: float
    deflection_angle_arcsec: float
    closest_approach_m: float
    captured: bool             # True if photon fell into BH

# ── Schwarzschild Metric ──────────────────────────────────────────

def compute_schwarzschild_metric(mass_solar: float) -> SchwarzschildMetric:
    """Compute full Schwarzschild metric parameters for a given mass."""
    M_kg = mass_solar * M_SUN
    rs   = 2 * G * M_kg / (C_LIGHT ** 2)

    # Hawking radiation
    # T_H = ℏ c³ / (8π G M k_B)
    T_H = (HBAR * C_LIGHT**3) / (8 * math.pi * G * M_kg * K_B)

    # Stefan-Boltzmann: L = 4π σ r²  T⁴  (approximate BH luminosity)
    # For Hawking: L_H ≈ ℏ c^6 / (15360 π G² M²)
    L_H = (HBAR * C_LIGHT**6) / (15360 * math.pi * G**2 * M_kg**2)

    return SchwarzschildMetric(
        mass_solar=mass_solar,
        mass_kg=M_kg,
        rs=rs,
        rs_km=rs / 1000.0,
        r_photon=1.5 * rs,
        r_isco=3.0 * rs,
        r_ibco=2.0 * rs,
        hawking_temp_K=T_H,
        hawking_luminosity_W=L_H,
    )


def compute_observer_metrics(
    mass_solar: float,
    distance_rs: float,    # in units of Schwarzschild radii
) -> ObserverMetrics:
    """
    Compute all observables for an observer at radial distance r = distance_rs * rs.
    """
    d = max(distance_rs, 1.001)   # clamp: must be outside event horizon
    M = SchwarzschildMetric.__new__(SchwarzschildMetric)
    metric = compute_schwarzschild_metric(mass_solar)
    r_m = d * metric.rs

    # Time dilation: sqrt(1 - rs/r)
    time_dilation = math.sqrt(1.0 - 1.0 / d)

    # Gravitational redshift
    redshift_z = 1.0 / time_dilation - 1.0

    # Escape velocity / c = sqrt(rs / r)
    v_esc_c = math.sqrt(1.0 / d)

    # Keplerian orbital period: T = 2π sqrt(r³ / (GM))
    T_orb = 2 * math.pi * math.sqrt(r_m**3 / (G * metric.mass_kg))

    # Circular orbit velocity: v_circ = sqrt(GM/r) / c
    v_circ_c = math.sqrt(G * metric.mass_kg / r_m) / C_LIGHT

    # Gravitational lensing deflection (weak-field, impact param b = r)
    # α ≈ 4GM/(bc²) = 2 rs / r = 2/d  [radians]
    alpha_rad     = 2.0 / d
    alpha_arcsec  = alpha_rad * (180.0 / math.pi) * 3600.0

    return ObserverMetrics(
        r_rs=d,
        r_m=r_m,
        time_dilation=time_dilation,
        redshift_z=redshift_z,
        escape_velocity_c=v_esc_c,
        orbital_period_s=T_orb,
        circular_velocity_c=v_circ_c,
        lensing_angle_arcsec=alpha_arcsec,
    )


# ── Photon Trajectory (Null Geodesic) ────────────────────────────

def _effective_potential(r: float, rs: float, L: float = 1.0) -> float:
    """Effective potential for photon in Schwarzschild (geometric units, L=1)."""
    if r <= 0:
        return float('inf')
    return (1.0 - rs / r) / (r ** 2) * L**2


def _photon_rhs(u: float, phi: float, rs: float) -> float:
    """
    RHS of the photon orbit equation in terms of u = rs/r, φ:
       d²u/dφ² = 3/2 u² - u
    This is the standard Binet-like form for Schwarzschild null geodesics.
    Returns d²u/dφ².
    """
    return 1.5 * u**2 - u


def integrate_null_geodesic(
    mass_solar: float,
    impact_param_rs: float,   # impact parameter in units of rs
    n_steps: int = 2000,
    dphi: float = 0.003,
) -> PhotonTrajectory:
    """
    Integrate null geodesic (photon orbit) via RK4 in the (u, φ) plane.
    u = rs/r, so r = rs/u.
    b is impact parameter; critical impact parameter b_crit = 3√3/2 * rs.

    Returns trajectory in physical coords [metres].
    """
    metric = compute_schwarzschild_metric(mass_solar)
    rs = metric.rs
    b = impact_param_rs * rs

    # b_crit = 3√3/2 * rs ≈ 2.598 * rs
    b_crit = 1.5 * math.sqrt(3.0) * rs

    # Initial conditions: photon approaches from r → ∞
    # u = rs/r → 0, du/dφ = -rs/b  (incoming)
    u0    = 1e-6             # nearly zero (far away)
    du0   = rs / b           # du/dφ at start

    r_pts  = []
    phi_pts= []
    x_pts  = []
    y_pts  = []

    u      = u0
    du     = du0
    phi    = 0.0
    captured = False
    r_min  = float('inf')

    def f(u_):
        return 1.5 * u_**2 - u_

    for _ in range(n_steps):
        if u <= 0:
            u = 1e-10
        r = rs / u if u > 1e-10 else float('inf')
        r_min = min(r_min, r)

        r_pts.append(r)
        phi_pts.append(phi)
        x_pts.append(r * math.cos(phi))
        y_pts.append(r * math.sin(phi))

        # Capture condition: r < 1.05 * rs  (inside event horizon)
        if u > 0.95:     # r < rs / 0.95 ≈ 1.05 * rs
            captured = True
            break

        # RK4 step for du/dφ  (u' = du, u'' = f(u))
        k1_u  = du
        k1_du = f(u)

        u2  = u + 0.5*dphi*k1_u
        du2 = du + 0.5*dphi*k1_du
        k2_u  = du2
        k2_du = f(u2)

        u3  = u + 0.5*dphi*k2_u
        du3 = du + 0.5*dphi*k2_du
        k3_u  = du3
        k3_du = f(u3)

        u4  = u + dphi*k3_u
        du4 = du + dphi*k3_du
        k4_u  = du4
        k4_du = f(u4)

        u  += (dphi/6.0) * (k1_u  + 2*k2_u  + 2*k3_u  + k4_u)
        du += (dphi/6.0) * (k1_du + 2*k2_du + 2*k3_du + k4_du)
        phi += dphi

        # If photon escaping (du < 0, u decreasing → r increasing)
        # and phi > π, deflection is measured
        if du < 0 and phi > math.pi and not captured:
            break

    # Deflection angle: αdef = |phi - π|  (weak-field)
    deflection_rad     = max(0.0, abs(phi) - math.pi)
    deflection_arcsec  = deflection_rad * (180.0 / math.pi) * 3600.0

    # Limit arrays to reasonable size for JSON serialisation
    MAX_PTS = 500
    step = max(1, len(r_pts) // MAX_PTS)

    return PhotonTrajectory(
        r_points=[r_pts[i] for i in range(0, len(r_pts), step)],
        phi_points=[phi_pts[i] for i in range(0, len(phi_pts), step)],
        x_points=[x_pts[i] for i in range(0, len(x_pts), step)],
        y_points=[y_pts[i] for i in range(0, len(y_pts), step)],
        deflection_angle_rad=deflection_rad,
        deflection_angle_arcsec=deflection_arcsec,
        closest_approach_m=r_min,
        captured=captured,
    )


# ── Accretion Disk Spectrum ───────────────────────────────────────

def disk_temperature_profile(
    mass_solar: float,
    r_rs_values: List[float],
    mass_accretion_rate_si: float = 1e21,   # kg/s (≈ 0.016 M_sun/yr)
) -> List[float]:
    """
    Novikov-Thorne thin-disk temperature profile.
    T(r) = T_* * f(r)^(1/4) where T_* depends on accretion rate.
    Returns temperature in Kelvin for each r (in units of rs).
    """
    metric = compute_schwarzschild_metric(mass_solar)
    rs   = metric.rs
    M_kg = metric.mass_kg
    r_isco = 3.0 * rs

    # Characteristic temperature scale
    # T_* = (3 G M Mdot / (8 π σ r_isco³))^(1/4)
    sigma_SB = 5.67e-8   # W/m²/K⁴
    T_star = (3 * G * M_kg * mass_accretion_rate_si / (8 * math.pi * sigma_SB * r_isco**3)) ** 0.25

    temps = []
    for r_rs in r_rs_values:
        r = r_rs * rs
        if r <= r_isco:
            temps.append(0.0)
            continue
        x     = math.sqrt(r / r_isco)
        f     = max(0.0, 1.0 - 1.0 / x)
        T     = T_star * (r_isco / r) ** 0.75 * f ** 0.25
        temps.append(T)

    return temps


# ── Orbital Mechanics ─────────────────────────────────────────────

def keplerian_omega(r_m: float, mass_kg: float) -> float:
    """Angular velocity for circular orbit ω = sqrt(GM/r³) [rad/s]."""
    return math.sqrt(G * mass_kg / r_m**3)


def relativistic_signal_delay(mass_solar: float, distance_rs: float, signal_velocity_c: float = 0.9999) -> dict:
    """
    Practical mission-planning utility for communications near a massive body.
    Computes the effective time delay, frequency shift, and warning margin for a signal
    transmitted from a position near a black hole or compact object.
    """
    metric = compute_schwarzschild_metric(mass_solar)
    d = max(distance_rs, 1.001)
    r_m = d * metric.rs

    # Gravitational time dilation factor at the emitter location
    time_dilation = math.sqrt(1.0 - 1.0 / d)
    redshift_z = 1.0 / time_dilation - 1.0

    # Effective propagation delay due to strong-field effects and signal speed near c
    c = C_LIGHT * signal_velocity_c
    light_travel_s = r_m / c

    # Conservative warning margin: how much extra time a mission planner should budget
    delay_budget_s = light_travel_s * (1.0 + 0.5 * redshift_z)
    warning_margin_s = max(0.0, delay_budget_s - light_travel_s)

    return {
        "mass_solar": mass_solar,
        "distance_rs": distance_rs,
        "distance_m": r_m,
        "time_dilation": time_dilation,
        "redshift_z": redshift_z,
        "signal_speed_c": signal_velocity_c,
        "light_travel_s": light_travel_s,
        "delay_budget_s": delay_budget_s,
        "warning_margin_s": warning_margin_s,
        "warning_margin_ms": warning_margin_s * 1000.0,
        "recommendation": (
            "Increase communication buffer by {:.2f} ms for high-stakes navigation or control commands."
        ).format(warning_margin_s * 1000.0),
    }


def light_ring_stability(mass_solar: float) -> dict:
    """
    Stability analysis of circular photon orbits.
    Returns impact parameters and orbit stability.
    """
    metric  = compute_schwarzschild_metric(mass_solar)
    rs      = metric.rs
    r_ph    = 1.5 * rs
    b_crit  = 1.5 * math.sqrt(3.0) * rs

    return {
        "photon_sphere_radius_m": r_ph,
        "photon_sphere_radius_rs": 1.5,
        "critical_impact_parameter_m": b_crit,
        "critical_impact_parameter_rs": 1.5 * math.sqrt(3.0),
        "photon_orbit_unstable": True,
        "angular_frequency_rad_s": C_LIGHT / r_ph,
    }
