"""
═══════════════════════════════════════════════════════════════════
AETHER — FastAPI Physics Endpoints (Milestone 3)
Exposes Schwarzschild & Kerr GR physics via REST API.

Endpoints:
  GET  /api/physics/metrics          — full metric + observables
  POST /api/physics/geodesic         — photon trajectory integration
  GET  /api/physics/disk-temperature — accretion disk T profile
  GET  /api/physics/kerr             — Kerr metric parameters
  POST /api/physics/kerr/ergosphere  — ergosphere shape
  GET  /api/physics/hawking          — Hawking radiation data
═══════════════════════════════════════════════════════════════════
"""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
import math

from app.physics.schwarzschild import (
    compute_schwarzschild_metric,
    compute_observer_metrics,
    integrate_null_geodesic,
    disk_temperature_profile,
    light_ring_stability,
    relativistic_signal_delay,
)
from app.physics.kerr import (
    compute_kerr_metric,
    kerr_metric_at_point,
    ergosphere_profile,
)

router = APIRouter()

# ── Request / Response Models ────────────────────────────────────

class GeodesicRequest(BaseModel):
    mass_solar: float = Field(10.0, ge=0.1, le=1e10, description="Black hole mass in solar masses")
    impact_param_rs: float = Field(5.0, ge=1.0, le=200.0, description="Impact parameter in Schwarzschild radii")
    n_steps: int = Field(1500, ge=100, le=5000)
    dphi: float = Field(0.003, ge=0.0005, le=0.02)

    @field_validator("mass_solar")
    @classmethod
    def mass_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError("mass_solar must be positive")
        return v


class DiskTempRequest(BaseModel):
    mass_solar: float = Field(10.0, ge=0.1, le=1e10)
    r_rs_min: float = Field(3.0, ge=1.01, le=100.0)
    r_rs_max: float = Field(20.0, ge=2.0, le=500.0)
    n_points: int = Field(100, ge=10, le=500)
    accretion_rate_msun_yr: float = Field(0.016, ge=1e-6, le=10.0)


class ErgosphereRequest(BaseModel):
    mass_solar: float = Field(10.0, ge=0.1, le=1e10)
    spin: float = Field(0.5, ge=0.0, le=0.998)
    n_theta: int = Field(64, ge=8, le=256)


class SignalDelayRequest(BaseModel):
    mass_solar: float = Field(10.0, ge=0.1, le=1e10)
    distance_rs: float = Field(50.0, ge=1.01, le=1e5)
    signal_velocity_c: float = Field(0.9999, ge=0.5, le=1.0)


# ── Helper ───────────────────────────────────────────────────────

def _safe_float(v: float) -> float:
    """Replace inf/nan with a large finite number for JSON serialisation."""
    if math.isnan(v) or math.isinf(v):
        return 1e99 if v > 0 else -1e99
    return v


# ── Endpoints ────────────────────────────────────────────────────

@router.get("/metrics", summary="Full Schwarzschild metric + observer observables")
async def get_metrics(
    mass_solar: float = Query(10.0, ge=0.1, le=1e10, description="Mass in solar masses"),
    distance_rs: float = Query(50.0, ge=1.01, le=1e5, description="Observer distance in Schwarzschild radii"),
):
    """
    Returns complete Schwarzschild metric parameters and all relativistic
    observables for an observer at the given distance.
    """
    try:
        metric  = compute_schwarzschild_metric(mass_solar)
        obs     = compute_observer_metrics(mass_solar, distance_rs)
        lrs     = light_ring_stability(mass_solar)

        return {
            "metric": {
                "mass_solar":             metric.mass_solar,
                "mass_kg":                metric.mass_kg,
                "schwarzschild_radius_m": metric.rs,
                "schwarzschild_radius_km":metric.rs_km,
                "photon_sphere_m":        metric.r_photon,
                "photon_sphere_km":       metric.r_photon / 1000.0,
                "isco_m":                 metric.r_isco,
                "isco_km":                metric.r_isco / 1000.0,
                "ibco_m":                 metric.r_ibco,
                "hawking_temperature_K":  _safe_float(metric.hawking_temp_K),
                "hawking_luminosity_W":   _safe_float(metric.hawking_luminosity_W),
            },
            "observer": {
                "distance_rs":            obs.r_rs,
                "distance_m":             obs.r_m,
                "time_dilation":          obs.time_dilation,
                "redshift_z":             _safe_float(obs.redshift_z),
                "escape_velocity_c":      obs.escape_velocity_c,
                "orbital_period_s":       _safe_float(obs.orbital_period_s),
                "circular_velocity_c":    obs.circular_velocity_c,
                "lensing_angle_arcsec":   _safe_float(obs.lensing_angle_arcsec),
            },
            "photon_ring": {
                "radius_m":               lrs["photon_sphere_radius_m"],
                "critical_b_m":           lrs["critical_impact_parameter_m"],
                "critical_b_rs":          lrs["critical_impact_parameter_rs"],
                "angular_freq_rad_s":     _safe_float(lrs["angular_frequency_rad_s"]),
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/geodesic", summary="Integrate null geodesic (photon orbit)")
async def compute_geodesic(req: GeodesicRequest):
    """
    Numerically integrates a photon null geodesic in Schwarzschild spacetime
    using a 4th-order Runge-Kutta scheme in the (u, φ) plane (u = r_s/r).
    Returns trajectory points and lensing deflection angle.
    """
    try:
        traj = integrate_null_geodesic(
            mass_solar=req.mass_solar,
            impact_param_rs=req.impact_param_rs,
            n_steps=req.n_steps,
            dphi=req.dphi,
        )
        metric = compute_schwarzschild_metric(req.mass_solar)

        return {
            "trajectory": {
                "x_rs": [x / metric.rs for x in traj.x_points],
                "y_rs": [y / metric.rs for y in traj.y_points],
                "r_rs": [r / metric.rs for r in traj.r_points],
                "phi_rad": traj.phi_points,
                "n_points": len(traj.r_points),
            },
            "deflection_angle_rad":    traj.deflection_angle_rad,
            "deflection_angle_arcsec": traj.deflection_angle_arcsec,
            "closest_approach_rs":     traj.closest_approach_m / metric.rs,
            "captured":                traj.captured,
            "impact_param_rs":         req.impact_param_rs,
            "b_crit_rs":               1.5 * math.sqrt(3.0),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/disk-temperature", summary="Accretion disk temperature radial profile")
async def get_disk_temperature(req: DiskTempRequest):
    """
    Returns Novikov-Thorne thin-disk temperature profile T(r) across
    the accretion disk for the given mass and accretion rate.
    """
    try:
        M_SUN_KG = 1.989e30
        YEAR_S   = 3.156e7
        mdot_si  = req.accretion_rate_msun_yr * M_SUN_KG / YEAR_S

        r_values = [
            req.r_rs_min + (req.r_rs_max - req.r_rs_min) * i / (req.n_points - 1)
            for i in range(req.n_points)
        ]
        temps = disk_temperature_profile(req.mass_solar, r_values, mdot_si)

        metric   = compute_schwarzschild_metric(req.mass_solar)

        return {
            "r_rs":       r_values,
            "temp_K":     [_safe_float(t) for t in temps],
            "r_isco_rs":  3.0,
            "peak_temp_K":_safe_float(max(temps)),
            "peak_r_rs":  r_values[temps.index(max(temps))] if temps else 0,
            "mass_solar": req.mass_solar,
            "accretion_rate_si": mdot_si,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/kerr", summary="Kerr metric parameters for rotating black hole")
async def get_kerr_metrics(
    mass_solar: float = Query(10.0, ge=0.1, le=1e10),
    spin: float       = Query(0.5,  ge=0.0, le=0.998),
):
    """
    Returns all Kerr metric parameters for a rotating black hole:
    ISCO (prograde + retrograde), photon rings, ergosphere, frame dragging.
    """
    try:
        km = compute_kerr_metric(mass_solar, spin)
        return {
            "mass_solar":               km.mass_solar,
            "spin":                     km.spin,
            "schwarzschild_radius_m":   km.rs,
            "schwarzschild_radius_km":  km.rs / 1000.0,
            "ergosphere_equatorial_m":  km.r_ergosphere_eq,
            "ergosphere_equatorial_rs": km.r_ergosphere_eq / km.rs,
            "isco_prograde_m":          km.r_isco_pro,
            "isco_prograde_rs":         km.r_isco_pro / km.rs,
            "isco_retrograde_m":        km.r_isco_retro,
            "isco_retrograde_rs":       km.r_isco_retro / km.rs,
            "photon_ring_prograde_m":   km.r_photon_pro,
            "photon_ring_prograde_rs":  km.r_photon_pro / km.rs,
            "photon_ring_retrograde_m": km.r_photon_retro,
            "photon_ring_retrograde_rs":km.r_photon_retro / km.rs,
            "frame_drag_eq_rad_s":      _safe_float(km.frame_drag_eq_rad_s),
            "specific_ang_momentum_m":  km.specific_ang_momentum,
            "penrose_max_efficiency":   km.max_penrose_efficiency,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/kerr/ergosphere", summary="Ergosphere radial profile vs polar angle")
async def get_ergosphere(req: ErgosphereRequest):
    """
    Returns the equatorial ergosphere shape θ vs r for the given spin,
    suitable for visualisation in the 3D viewport.
    """
    try:
        profile = ergosphere_profile(req.mass_solar, req.spin, req.n_theta)
        return profile
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/signal-delay", summary="Mission-grade relativistic signal delay planning")
async def get_signal_delay(req: SignalDelayRequest):
    """
    Computes a practical mission-planning delay budget for communications in strong gravity.
    This is useful for spacecraft navigation, relay timing, and emergency command buffering.
    """
    try:
        result = relativistic_signal_delay(
            mass_solar=req.mass_solar,
            distance_rs=req.distance_rs,
            signal_velocity_c=req.signal_velocity_c,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/hawking", summary="Hawking radiation parameters")
async def get_hawking_radiation(
    mass_solar: float = Query(10.0, ge=1e-6, le=1e10),
):
    """
    Returns Hawking radiation temperature, luminosity, and evaporation timescale.
    """
    try:
        metric = compute_schwarzschild_metric(mass_solar)
        # Evaporation time: t_evap ≈ 5120 π G² M³ / (ℏ c⁴)
        HBAR = 1.055e-34
        t_evap_s = (5120.0 * math.pi * (6.674e-11)**2 * metric.mass_kg**3) / (HBAR * (2.998e8)**4)
        t_evap_Gyr = t_evap_s / (3.156e7 * 1e9)

        return {
            "mass_solar":          mass_solar,
            "hawking_temp_K":      _safe_float(metric.hawking_temp_K),
            "hawking_temp_nK":     _safe_float(metric.hawking_temp_K * 1e9),
            "hawking_luminosity_W":_safe_float(metric.hawking_luminosity_W),
            "evaporation_time_s":  _safe_float(t_evap_s),
            "evaporation_time_Gyr":_safe_float(t_evap_Gyr),
            "peak_wavelength_m":   _safe_float(2.898e-3 / max(metric.hawking_temp_K, 1e-30)),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
