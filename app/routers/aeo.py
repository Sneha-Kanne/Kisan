from fastapi import APIRouter, HTTPException
from typing import List, Optional
from app.database import db
from app.models.schemas import AeoReviewRequest, AdvisoryCreate, FarmerQueryCreate
from app.engines.recommender import calculate_crop_recommendations

router = APIRouter(prefix="/api/aeo", tags=["Agricultural Extension Officer (AEO) Portal"])

@router.get("/{aeo_id}/dashboard")
def get_aeo_dashboard(aeo_id: str):
    """Retrieve AEO jurisdiction metrics, assigned villages, active crops, and alert counts."""
    aeo = db.get_aeo(aeo_id)
    if not aeo:
        raise HTTPException(status_code=404, detail="AEO profile not found")

    assigned_villages = [
        db.get_village(vid) for vid in aeo.get("assigned_village_ids", [])
        if db.get_village(vid) is not None
    ]

    # Find farmers in assigned villages
    assigned_vnames = aeo.get("assigned_villages", [])
    farmers_in_jurisdiction = [
        f for f in db.get_all_farmers()
        if f.get("village") in assigned_vnames or f.get("assigned_aeo_id") == aeo_id
    ]

    # Calculate active crops distribution
    crop_counts = {}
    for f in farmers_in_jurisdiction:
        crop = f.get("current_crop", "Unknown")
        crop_counts[crop] = crop_counts.get(crop, 0) + 1

    unresolved_queries = [
        q for q in db.farmer_queries if q.get("status") != "Resolved"
    ]

    advisories = [
        adv for adv in db.advisories if adv.get("aeo_id") == aeo_id
    ]

    return {
        "aeo_profile": aeo,
        "assigned_villages": assigned_villages,
        "total_farmers": len(farmers_in_jurisdiction),
        "farmers_list": farmers_in_jurisdiction,
        "active_crops_distribution": crop_counts,
        "unresolved_queries": unresolved_queries,
        "active_advisories": advisories,
        "village_weather_alerts": [
            {
                "village": "Geesugonda",
                "severity": "High",
                "alert": "Moderate to heavy showers (45-60mm) predicted within 48-72 hours. Drainage clearing required."
            },
            {
                "village": "Duggondi",
                "severity": "Medium",
                "alert": "Groundwater depth depleted to 18m. Farmers encouraged to adopt Drip and alternate furrow irrigation."
            }
        ]
    }

@router.get("/{aeo_id}/recommendations-queue")
def get_recommendations_review_queue(aeo_id: str):
    """
    Returns AI-generated crop recommendations for farmers in the AEO's area,
    allowing the officer to verify, modify, or approve them.
    """
    aeo = db.get_aeo(aeo_id)
    if not aeo:
        raise HTTPException(status_code=404, detail="AEO not found")

    assigned_vnames = aeo.get("assigned_villages", [])
    farmers = [
        f for f in db.get_all_farmers()
        if f.get("village") in assigned_vnames or f.get("assigned_aeo_id") == aeo_id
    ]

    queue = []
    for f in farmers:
        recs = calculate_crop_recommendations(f)
        for r in recs[:3]: # Top 3 recommended crops
            review = db.get_recommendation_review(f["id"], r["crop_id"])
            queue.append({
                "farmer_id": f["id"],
                "farmer_name": f["name"],
                "village": f["village"],
                "soil_type": f["soil_type"],
                "land_area": f["land_area_acres"],
                "crop_id": r["crop_id"],
                "crop_name": r["crop_name"],
                "suitability_score": r["suitability_score"],
                "expected_profit": r["expected_profit_inr"],
                "review_status": review.get("status") if review else "Pending Review",
                "aeo_notes": review.get("aeo_notes") if review else "",
                "reviewed_by": review.get("reviewed_by") if review else None,
                "reviewed_at": review.get("reviewed_at") if review else None
            })

    return {"queue": queue}

@router.post("/review")
def submit_recommendation_review(payload: AeoReviewRequest):
    """AEO reviews and approves, modifies, or rejects an AI recommendation."""
    review = db.save_recommendation_review(
        farmer_id=payload.farmer_id,
        crop_id=payload.crop_id,
        review_data={
            "crop_name": payload.crop_name,
            "status": payload.status,
            "aeo_notes": payload.aeo_notes,
            "reviewed_by": payload.reviewed_by
        }
    )
    return {"message": "Recommendation review recorded successfully", "review": review}

@router.post("/advisories")
def publish_advisory(payload: AdvisoryCreate):
    """AEO publishes an official localized village advisory."""
    adv = db.add_advisory(payload.model_dump())
    return {"message": "Advisory published successfully to village network", "advisory": adv}

@router.get("/advisories")
def get_advisories(village_id: Optional[str] = None):
    """Retrieve official AEO advisories for a village or all villages."""
    return db.get_all_advisories(village_id)

@router.post("/resolve-query")
def resolve_farmer_query(query_id: str, aeo_response: str):
    """AEO marks a farmer query as resolved with advice."""
    updated = db.resolve_farmer_query(query_id, aeo_response)
    if not updated:
        raise HTTPException(status_code=404, detail="Query not found")
    return {"message": "Query resolved and response sent to farmer", "query": updated}
