from fastapi import APIRouter, HTTPException
from sqlalchemy.exc import IntegrityError
from typing import List, Optional
from app.database import db
from app.models.schemas import FarmerCreate, FarmerResponse

router = APIRouter(prefix="/api/farmers", tags=["Farmers"])

@router.get("", response_model=List[FarmerResponse])
def list_farmers():
    """List all registered farmers."""
    return db.get_all_farmers()

@router.get("/{farmer_id}", response_model=FarmerResponse)
def get_farmer_profile(farmer_id: str):
    """Retrieve detailed farmer profile."""
    farmer = db.get_farmer(farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    return farmer

@router.post("", response_model=FarmerResponse)
def onboard_farmer(payload: FarmerCreate):
    """Register and onboard a new farmer with progressive form data."""
    try:
        new_farmer = db.create_farmer(payload.model_dump())
    except IntegrityError as exc:
        raise HTTPException(
            status_code=409,
            detail="A farmer with this mobile number is already registered.",
        ) from exc
    return new_farmer

@router.put("/{farmer_id}", response_model=FarmerResponse)
def update_farmer_profile(farmer_id: str, payload: FarmerCreate):
    """Update farmer land or preferences."""
    updated = db.update_farmer(farmer_id, payload.model_dump())
    if not updated:
        raise HTTPException(status_code=404, detail="Farmer not found")
    return updated
