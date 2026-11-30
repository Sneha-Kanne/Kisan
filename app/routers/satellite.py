from datetime import datetime, timedelta
import random

from fastapi import APIRouter, HTTPException

from app.database import db

router = APIRouter(prefix="/api/satellite", tags=["Satellite & NDVI Monitoring"])


@router.get("/ndvi/{farmer_id}")
def get_ndvi_history(farmer_id: str):
    """Generate a simulated NDVI timeline for the farmer's current crop."""
    farmer = db.get_farmer(farmer_id)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")

    end_date = datetime.now()
    start_date = end_date - timedelta(days=90)

    ndvi_data = []
    current_date = start_date
    day_count = 0

    while current_date <= end_date:
        if day_count < 20:
            base_ndvi = 0.15 + (day_count * 0.01)
        elif day_count < 60:
            base_ndvi = 0.35 + ((day_count - 20) * 0.01)
        elif day_count < 80:
            base_ndvi = 0.75 - ((day_count - 60) * 0.005)
        else:
            base_ndvi = 0.65 - ((day_count - 80) * 0.02)

        noise = random.uniform(-0.05, 0.05)
        ndvi_value = max(0.0, min(1.0, base_ndvi + noise))

        if random.random() < 0.1:
            ndvi_value = random.uniform(0.0, 0.1)
            is_cloudy = True
        else:
            is_cloudy = False

        ndvi_data.append({
            "date": current_date.strftime("%Y-%m-%d"),
            "ndvi": round(ndvi_value, 3),
            "cloud_cover": is_cloudy
        })

        current_date += timedelta(days=3)
        day_count += 3

    current_ndvi = ndvi_data[-1]["ndvi"]
    return {
        "farmer_id": farmer_id,
        "crop": farmer.get("current_crop", "Unknown"),
        "location": f"{farmer.get('village', 'Unknown')}, {farmer.get('state', 'Unknown')}",
        "ndvi_timeline": ndvi_data,
        "current_ndvi": current_ndvi,
        "health_status": "Healthy" if current_ndvi > 0.4 else "Stressed" if current_ndvi > 0.2 else "Critical",
        "disclaimer": "This NDVI timeline is simulated and is not derived from satellite imagery. Live imagery requires authenticated access to the Copernicus Data Space."
    }
