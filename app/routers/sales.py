from fastapi import APIRouter
from pydantic import BaseModel
from app.database import db

router = APIRouter(prefix="/api/sales", tags=["Sales & Payments"])

class SaleRecord(BaseModel):
    farmer_id: str
    crop_name: str
    buyer_name: str
    quantity_quintals: float
    price_per_quintal: float
    total_amount: float
    payment_status: str = "Pending"

@router.post("/record")
def log_sale(payload: SaleRecord):
    record = db.record_sale(payload.model_dump())
    return {"message": "Sale recorded", "record": record}

@router.get("/history/{farmer_id}")
def get_sales(farmer_id: str):
    return db.get_sales_history(farmer_id)
