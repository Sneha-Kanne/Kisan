from fastapi import APIRouter, Query
from typing import List, Optional
from app.database import db

router = APIRouter(prefix="/api/inputs", tags=["Input Intelligence"])

@router.get("")
def list_inputs(category: Optional[str] = Query(None, description="Filter by category")):
    """
    List agricultural inputs (Seeds, Fertilizers, Bio-Pesticides, Irrigation),
    nearby suppliers, stock availability, and shortage warnings.
    """
    all_inputs = db.get_all_inputs()
    if category and category != "All":
        all_inputs = [i for i in all_inputs if category.lower() in i.get("category", "").lower()]

    alerts = [
        i for i in all_inputs if i.get("stock_status") in ["Shortage Alert", "Low Stock"]
    ]

    return {
        "inputs": all_inputs,
        "critical_alerts": alerts,
        "total_suppliers": len(set(i["supplier_name"] for i in all_inputs))
    }
