from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
from app.database import db

router = APIRouter(prefix="/api/admin", tags=["Admin Portal & System Analytics"])

@router.get("/metrics")
def get_system_metrics():
    """Retrieve overarching platform metrics and system statistics."""
    all_farmers = db.get_all_farmers()
    all_aeos = db.get_all_aeos()
    all_villages = db.get_all_villages()
    all_crops = db.get_all_crops()
    all_mandis = db.get_all_mandis()
    all_inputs = db.get_all_inputs()
    all_schemes = db.get_all_schemes()

    total_acreage = sum(f.get("land_area_acres", 0) for f in all_farmers)
    verified_recommendations = len(db.recommendation_reviews)

    return {
        "total_farmers": len(all_farmers),
        "total_aeos": len(all_aeos),
        "total_villages": len(all_villages),
        "total_cultivated_acres": round(total_acreage, 1),
        "total_crops_tracked": len(all_crops),
        "total_mandis_monitored": len(all_mandis),
        "total_inputs_tracked": len(all_inputs),
        "total_government_schemes": len(all_schemes),
        "verified_recommendations_count": verified_recommendations,
        "system_status": "Healthy & Active (SQLite + FastAPI)",
        "active_states": ["Telangana", "Andhra Pradesh", "Maharashtra", "Uttar Pradesh"]
    }

@router.get("/villages")
def get_villages_intelligence():
    """Returns village-level agricultural intelligence data."""
    villages = db.get_all_villages()
    return {
        "villages": villages,
        "historical_trends": db.historical_trends
    }

@router.post("/market-price-update")
def update_mandi_commodity_price(mandi_id: str, commodity: str, new_price: float):
    """Admin updates live spot price for a commodity at an APMC mandi."""
    mandi = db.get_mandi(mandi_id)
    if not mandi:
        raise HTTPException(status_code=404, detail="Mandi not found")
    
    if commodity not in mandi.get("commodities", {}):
        raise HTTPException(status_code=404, detail="Commodity not tracked at this mandi")
    
    mandi["commodities"][commodity]["price"] = new_price
    return {"message": f"Updated {commodity} price at {mandi['name']} to ₹{new_price}/q", "mandi": mandi}
