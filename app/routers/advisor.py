from fastapi import APIRouter
from app.database import db
from app.engines.ai_advisor import ask_kisan_ai_advisor
from app.models.schemas import AiAdvisorRequest, AiAdvisorResponse

router = APIRouter(prefix="/api/advisor", tags=["Kisan AI Advisor"])

@router.post("/chat", response_model=AiAdvisorResponse)
def chat_with_advisor(payload: AiAdvisorRequest):
    """
    Conversational Kisan AI Advisor providing localized,
    actionable, profile-grounded guidance in English, Hindi, or Telugu.
    """
    farmer = db.get_farmer(payload.farmer_id) if payload.farmer_id else None
    if not farmer:
        # Fallback demo profile
        farmer = {
            "name": "Kisan Bandhu",
            "soil_type": "Red Sandy Loam",
            "land_area_acres": 3.5,
            "current_crop": "Cotton",
            "village": "Geesugonda",
            "irrigation_type": "Borewell with Drip",
            "state": "Telangana"
        }

    response = ask_kisan_ai_advisor(
        farmer_profile=farmer,
        query=payload.message,
        language=payload.language
    )
    return response
