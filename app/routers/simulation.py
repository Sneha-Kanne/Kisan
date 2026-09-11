from fastapi import APIRouter
from app.engines.simulator import simulate_farm_decisions
from app.models.schemas import SimulationRequest, SimulationResponse

router = APIRouter(prefix="/api/simulation", tags=["Farm Decision Simulator"])

@router.post("/simulate", response_model=SimulationResponse)
def run_simulation(payload: SimulationRequest):
    """
    Run the Farm Decision Simulator to compare crops (Crop A vs Crop B vs Crop C)
    and dynamically re-evaluate economics based on farmer-adjusted assumptions.
    """
    results = simulate_farm_decisions(
        crop_ids=payload.crop_ids,
        land_area_acres=payload.land_area_acres,
        price_shock_pct=payload.price_shock_percent,
        yield_shock_pct=payload.yield_shock_percent,
        investment_shock_pct=payload.investment_shock_percent
    )
    return results
