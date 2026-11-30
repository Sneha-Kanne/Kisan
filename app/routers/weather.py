from fastapi import APIRouter, HTTPException
from app.database import db
from app.engines.weather import get_weather_forecast

router = APIRouter(prefix="/api/weather", tags=["Weather & Alerts"])

@router.get("/current/{farmer_id}")
def get_farmer_weather(farmer_id: str):
    """Get real-time weather and agricultural alerts for a specific farmer's village."""
    farmer = db.get_farmer(farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    
    village_id = farmer.get("village_id")
    village = db.get_village(village_id) if village_id else None
    
    # Fallback to Geesugonda coordinates if village data is missing
    lat = village.get("lat", 17.9689) if village else 17.9689
    lon = village.get("lng", 79.6738) if village else 79.6738
        
    return get_weather_forecast(lat, lon)