from fastapi import APIRouter
from app.database import db

router = APIRouter(prefix="/api/analytics", tags=["Financial Analytics & Sales"])

@router.get("/overview/{farmer_id}")
def get_financial_overview(farmer_id: str):
    return db.get_financial_analytics(farmer_id)

@router.get("/buyers")
def find_buyers(commodity: str = "Cotton"):
    return db.get_available_buyers(commodity)
