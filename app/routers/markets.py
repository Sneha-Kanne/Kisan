from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional
from app.database import db
from app.engines.market_intel import evaluate_market_arbitrage

router = APIRouter(prefix="/api/markets", tags=["Market Intelligence"])

@router.get("/mandis")
def list_mandis():
    """List all registered APMC mandis and current modal prices."""
    return db.get_all_mandis()

@router.get("/arbitrage")
def get_selling_recommendation(
    commodity: str = Query("Cotton", description="Crop commodity name"),
    farmer_id: Optional[str] = Query("FARMER-001", description="Farmer ID for distance origin")
):
    """
    Evaluates 'Where should I sell?' by computing net realization
    (Market Price minus distance-decay transport freight) across nearby mandis.
    """
    farmer = db.get_farmer(farmer_id) if farmer_id else None
    
    farmer_lat = 17.9689
    farmer_lng = 79.6738
    if farmer and farmer.get("village_id") in db.villages:
        v = db.villages[farmer["village_id"]]
        farmer_lat = v.get("lat", farmer_lat)
        farmer_lng = v.get("lng", farmer_lng)

    arbitrage_data = evaluate_market_arbitrage(
        commodity=commodity,
        farmer_lat=farmer_lat,
        farmer_lng=farmer_lng
    )
    return arbitrage_data
