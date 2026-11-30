from fastapi import APIRouter
from app.database import db

router = APIRouter(prefix="/api/schemes-eligibility", tags=["Scheme Eligibility"])


@router.get("/check/{farmer_id}")
def check_eligibility(farmer_id: str):
    farmer = db.get_farmer(farmer_id)
    if not farmer:
        return {"error": "Farmer not found"}
    return db.check_scheme_eligibility(farmer)
