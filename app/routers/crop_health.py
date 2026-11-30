from fastapi import APIRouter, HTTPException
from typing import Optional
from app.database import db
from app.engines.crop_health import assess_farm_crop_risk, analyze_crop_disease_reference
from app.models.schemas import CropHealthScanRequest, CropHealthScanResponse

router = APIRouter(prefix="/api/crop-health", tags=["Crop Health & Risk System"])

@router.get("/risk/{farmer_id}")
def get_farm_risk_profile(farmer_id: str):
    """
    Get integrated farm risk score (0-100), weather risk, pest index,
    and preventive action recommendations.
    """
    farmer = db.get_farmer(farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")

    return assess_farm_crop_risk(farmer)

@router.get("/presets")
def get_disease_presets():
    """List crop-condition reference cases."""
    return list(db.disease_presets.values())

@router.post("/scan", response_model=CropHealthScanResponse)
def scan_crop_image(payload: CropHealthScanRequest):
    """
    Return reference guidance for the selected crop-condition case.
    """
    result = analyze_crop_disease_reference(
        preset_id=payload.preset_id,
        crop_name=payload.crop_name
    )
    return result
