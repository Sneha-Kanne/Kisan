import requests
from typing import Dict, Any, List
from app.config import settings
from app.database import db

def get_real_mandi_prices(commodity: str, state: str = "Telangana") -> List[Dict[str, Any]]:
    """Fetches real-time mandi prices from data.gov.in AGMARKNET API with seeded fallback."""
    api_key = settings.DATAGOV_API_KEY
    resource_id = settings.MANDI_RESOURCE_ID
    
    if not api_key or not resource_id or api_key == "your_datagov_api_key_here":
        return _get_fallback_mandi_data(commodity)
        
    url = f"https://api.data.gov.in/resource/{resource_id}"
    params = {
        "api-key": api_key,
        "format": "json",
        "limit": 10,
        "filters[commodity]": commodity,
        "filters[state]": state
    }
    
    try:
        response = requests.get(url, params=params, timeout=5)
        response.raise_for_status()
        data = response.json()
        records = data.get("records", [])
        
        if not records:
            return _get_fallback_mandi_data(commodity)
            
        results = []
        for record in records:
            results.append({
                "mandi_name": record.get("market", "Unknown Mandi"),
                "district": record.get("district", "Unknown"),
                "state": record.get("state", state),
                "commodity": record.get("commodity", commodity),
                "variety": record.get("variety", "Local"),
                "grade": record.get("grade", "FAQ"),
                "min_price": float(record.get("min_price", 0)),
                "max_price": float(record.get("max_price", 0)),
                "modal_price": float(record.get("modal_price", 0)),
                "arrival_date": record.get("arrival_date", "N/A")
            })
        return results
    except Exception as e:
        print(f"AGMARKNET API Error: {e}. Falling back to seeded data.")
        return _get_fallback_mandi_data(commodity)

def _get_fallback_mandi_data(commodity: str) -> List[Dict[str, Any]]:
    """Returns seeded mandi data formatted for the frontend when live API fails."""
    all_mandis = db.get_all_mandis()
    results = []
    for m in all_mandis:
        commodities = m.get("commodities", {})
        match_key = next((c for c in commodities.keys() if commodity.lower() in c.lower()), None)
        if match_key:
            comm_data = commodities[match_key]
            results.append({
                "mandi_name": m["name"],
                "district": m.get("district", "Unknown"),
                "state": m.get("state", "Unknown"),
                "commodity": match_key,
                "variety": "Local",
                "grade": "FAQ",
                "modal_price": comm_data.get("price", 0),
                "min_price": int(comm_data.get("price", 0) * 0.95),  # <-- FIXED: 0.95 instead of 095
                "max_price": int(comm_data.get("price", 0) * 1.05),
                "arrival_date": "Seeded Fallback Data"
            })
    return results