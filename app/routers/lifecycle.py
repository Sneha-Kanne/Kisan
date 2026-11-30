from fastapi import APIRouter, HTTPException
from app.database import db
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/lifecycle", tags=["Crop Lifecycle & Calendar"])

class HarvestRecordRequest(BaseModel):
    farmer_id: str
    crop_name: str
    expected_yield_quintals: float
    actual_yield_quintals: float
    quality_grade: str = "A"
    notes: Optional[str] = ""

@router.get("/calendar/{farmer_id}")
def get_farming_calendar(farmer_id: str):
    farmer = db.get_farmer(farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    # Mock sowing date for demo (60 days ago)
    from datetime import datetime, timedelta
    sowing_date = (datetime.now() - timedelta(days=60)).strftime("%Y-%m-%d")
    return db.get_farming_calendar(farmer.get("current_crop", "Cotton"), sowing_date)

@router.get("/tracker/{farmer_id}")
def get_lifecycle_tracker(farmer_id: str):
    return db.get_crop_lifecycle(farmer_id)

@router.post("/harvest")
def save_harvest_record(payload: HarvestRecordRequest):
    record = db.record_harvest(payload.model_dump())
    return {"message": "Harvest recorded successfully", "record": record}

@router.get("/harvest/{farmer_id}")
def get_harvest_history(farmer_id: str):
    return db.get_harvest_records(farmer_id)