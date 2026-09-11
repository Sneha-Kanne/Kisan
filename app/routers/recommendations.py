from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional, Dict
from app.database import db
from app.engines.recommender import calculate_crop_recommendations, DEFAULT_WEIGHTS
from app.models.schemas import CropRecommendationItem, RecommendationEvaluationRequest

router = APIRouter(prefix="/api/recommendations", tags=["Crop Recommendations"])

@router.get("/meta/weights", response_model=Dict[str, float])
def get_recommendation_weights():
    """Returns the active 9-factor weighting configuration."""
    return DEFAULT_WEIGHTS

@router.get("/{farmer_id}", response_model=List[CropRecommendationItem])
def get_personalized_recommendations(
    farmer_id: str,
    season: Optional[str] = Query(None, description="Override farming season (Kharif, Rabi, Zaid)"),
    soil_type: Optional[str] = Query(None, description="Override soil type"),
    irrigation_type: Optional[str] = Query(None, description="Override irrigation system"),
    water_availability: Optional[str] = Query(None, description="Override water availability (High, Medium, Low)"),
    land_area: Optional[float] = Query(None, description="Override land acreage"),
    soil_ph: Optional[float] = Query(None, description="Override soil pH"),
    rainfall_mm: Optional[float] = Query(None, description="Override rainfall mm")
):
    """
    Get explainable AI crop recommendations personalized to the farmer's profile,
    with optional real-time parameter overrides to test sensitivity.
    """
    farmer = db.get_farmer(farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    
    overrides = {}
    if season:
        overrides["farming_season"] = season
    if soil_type:
        overrides["soil_type"] = soil_type
    if irrigation_type:
        overrides["irrigation_type"] = irrigation_type
    if water_availability:
        overrides["water_availability"] = water_availability
    if land_area is not None:
        overrides["land_area_acres"] = land_area
    if soil_ph is not None:
        overrides["soil_ph"] = soil_ph
    if rainfall_mm is not None:
        overrides["rainfall_mm"] = rainfall_mm

    recommendations = calculate_crop_recommendations(farmer, overrides=overrides)
    return recommendations

@router.post("/evaluate", response_model=List[CropRecommendationItem])
def evaluate_custom_scenario(req: RecommendationEvaluationRequest):
    """
    Evaluate crop recommendations on arbitrary inputs and custom weights.
    Used for transparent simulation, CSC kiosks, and AEO scenario testing.
    """
    farmer_data = req.model_dump(exclude_unset=True)
    custom_weights = req.weights.model_dump() if req.weights else None
    
    recommendations = calculate_crop_recommendations(
        farmer_profile=farmer_data,
        custom_weights=custom_weights
    )
    return recommendations
