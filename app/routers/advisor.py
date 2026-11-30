from fastapi import APIRouter
from app.database import db
from app.engines.gemini_advisor import ask_gemini_advisor
from app.models.schemas import AiAdvisorRequest

router = APIRouter(prefix="/api/advisor", tags=["Kisan AI Advisor"])

@router.post("/chat")
def chat_with_advisor(payload: AiAdvisorRequest):
    """
    Conversational Kisan AI Advisor powered by Google Gemini,
    with automatic fallback to the rule-based engine.
    """
    farmer = db.get_farmer(payload.farmer_id) if payload.farmer_id else None
    if not farmer:
        farmer = {
            "name": "Kisan Bandhu",
            "soil_type": "Red Sandy Loam",
            "soil_ph": 6.8,
            "land_area_acres": 3.5,
            "current_crop": "Cotton",
            "village": "Geesugonda",
            "irrigation_type": "Borewell with Drip",
            "state": "Telangana",
        }

    return ask_gemini_advisor(
        farmer_profile=farmer,
        query=payload.message,
        language=payload.language,
    )