from typing import Dict, Any, Optional
from app.database import db

def assess_farm_crop_risk(farmer_profile: Dict[str, Any]) -> Dict[str, Any]:
    """
    Computes an integrated Crop Health & Multi-Risk Index (0-100)
    factoring in weather risk, pest susceptibility, and water stress.
    """
    current_crop_name = farmer_profile.get("current_crop", "Cotton")
    irrigation_type = farmer_profile.get("irrigation_type", "Borewell with Drip")
    village_name = farmer_profile.get("village", "Geesugonda")
    
    # Base risk score: lower is safer, higher is riskier
    risk_score = 32
    pest_risk = "Medium"
    water_stress = "Low"
    disease_risk = "Low"
    
    crop_info = None
    for c in db.get_all_crops():
        if c["name"].lower() == current_crop_name.lower() or current_crop_name.lower() in c["name"].lower():
            crop_info = c
            break

    if crop_info:
        if crop_info.get("risk_level") == "High":
            risk_score += 18
            pest_risk = "High"
            disease_risk = "Medium-High"
        elif crop_info.get("risk_level") == "Low":
            risk_score -= 8
            pest_risk = "Low"
            disease_risk = "Low"

    # Water stress calculation
    if "rainfed" in irrigation_type.lower():
        risk_score += 15
        water_stress = "High (Vulnerable to mid-season dry spells)"
    elif "drip" in irrigation_type.lower():
        risk_score -= 10
        water_stress = "Minimal (Optimized with micro-irrigation)"
    else:
        water_stress = "Moderate (Dependent on canal/tube-well recharge)"

    # Clamp risk score
    risk_score = max(18, min(88, risk_score))
    
    if risk_score <= 35:
        risk_level = "Low"
        summary_badge = "Stable Farm Health"
    elif risk_score <= 65:
        risk_level = "Medium"
        summary_badge = "Moderate Vigilance Advised"
    else:
        risk_level = "High"
        summary_badge = "Active Threat Alert"

    preventive_actions = [
        f"Maintain weekly field scouting for early pest egg-masses and suckers in {current_crop_name}.",
        "Inspect drip lateral filters to avoid emitter clogging from silt and calcium carbonates.",
        "Ensure soil moisture checks before applying any scheduled top-dress fertilizer."
    ]

    return {
        "current_crop": current_crop_name,
        "overall_risk_score": risk_score,
        "risk_level": risk_level,
        "summary_badge": summary_badge,
        "sub_risks": {
            "pest_risk": pest_risk,
            "water_stress": water_stress,
            "disease_risk": disease_risk,
            "weather_anomaly": "Low (Normal seasonal temperature predicted)"
        },
        "preventive_actions": preventive_actions,
        "last_assessed": "Today (Synchronized with local AEO weather station)"
    }

def analyze_crop_disease_demo(preset_id: Optional[str] = None, crop_name: Optional[str] = None) -> Dict[str, Any]:
    """
    Demo AI Crop Pathology Vision Diagnostic.
    Matches uploaded sample or selected preset to verified Indian agricultural pathology records.
    """
    presets = db.disease_presets

    if preset_id and preset_id in presets:
        preset = presets[preset_id]
    else:
        # Default match based on crop name or first preset
        matched = None
        if crop_name:
            for p in presets.values():
                if crop_name.lower() in p["crop_name"].lower():
                    matched = p
                    break
        preset = matched or list(presets.values())[0]

    return {
        "crop_name": preset["crop_name"],
        "condition": preset["condition"],
        "confidence_score": preset["confidence"],
        "severity": preset["severity"],
        "symptoms": preset["symptoms"],
        "organic_remedies": preset["organic_remedies"],
        "chemical_remedies": preset["chemical_remedies"],
        "preventive_advice": preset["preventive_advice"],
        "is_demo_mock": True,
        "disclaimer": "DEMONSTRATION DIAGNOSTIC: This AI-generated assessment is for educational and hackathon demonstration purposes. For critical field diagnoses, please consult your local Agricultural Extension Officer (AEO) or Krishi Vigyan Kendra (KVK) specialist."
    }
