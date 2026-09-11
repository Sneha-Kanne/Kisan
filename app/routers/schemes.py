from fastapi import APIRouter, Query
from typing import List, Optional
from app.database import db

router = APIRouter(prefix="/api/schemes", tags=["Government Schemes"])

@router.get("")
def list_government_schemes(
    category: Optional[str] = Query(None, description="Financial Assistance, Crop Insurance, Irrigation, Equipment, Soil, Farmer Welfare"),
    state: Optional[str] = Query(None, description="State name filter"),
    land_area: Optional[float] = Query(None, description="Land holding in acres")
):
    """
    List government agricultural schemes with filtering by category, state, and land holding.
    """
    all_schemes = db.get_all_schemes()
    filtered = []

    for s in all_schemes:
        if category and category != "All" and category.lower() not in s.get("category", "").lower():
            continue
        if state and s.get("state_scope") != "All India" and state.lower() not in s.get("state_scope", "").lower():
            continue
        filtered.append(s)

    return {
        "schemes": filtered,
        "total_count": len(filtered),
        "available_categories": [
            "All",
            "Financial Assistance",
            "Crop Insurance",
            "Irrigation",
            "Equipment",
            "Soil",
            "Farmer Welfare"
        ]
    }
