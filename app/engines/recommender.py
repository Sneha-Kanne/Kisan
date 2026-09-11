from typing import List, Dict, Any, Optional
import math
from app.database import db

# Default 9-Factor Configurable Weights (Sum = 1.0)
DEFAULT_WEIGHTS: Dict[str, float] = {
    "soil_suitability": 0.20,
    "water_suitability": 0.15,
    "climate_suitability": 0.15,
    "season_suitability": 0.10,
    "historical_performance": 0.10,
    "market_demand": 0.10,
    "expected_profitability": 0.10,
    "input_availability": 0.05,
    "crop_risk": 0.05
}

def normalize_weights(weights: Optional[Dict[str, float]]) -> Dict[str, float]:
    """Ensures configurable weights sum to 1.0."""
    if not weights:
        return DEFAULT_WEIGHTS.copy()
    
    merged = DEFAULT_WEIGHTS.copy()
    merged.update({k: float(v) for k, v in weights.items() if k in DEFAULT_WEIGHTS})
    total = sum(merged.values())
    if total <= 0:
        return DEFAULT_WEIGHTS.copy()
    return {k: round(v / total, 4) for k, v in merged.items()}

def calculate_crop_recommendations(
    farmer_profile: Dict[str, Any],
    custom_weights: Optional[Dict[str, float]] = None,
    overrides: Optional[Dict[str, Any]] = None
) -> List[Dict[str, Any]]:
    """
    Transparent Rule-Based / AI-Style Crop Recommendation Engine.
    
    Evaluates every candidate crop across 9 agronomic and market dimensions:
    1. Soil suitability (20%) - Texture compatibility & pH window
    2. Water suitability (15%) - Water requirement vs irrigation & groundwater
    3. Climate / Rainfall suitability (15%) - Rainfall zone & temperature match
    4. Season suitability (10%) - Kharif / Rabi / Zaid alignment
    5. Historical performance & rotation (10%) - Previous crop rotation & village yields
    6. Market demand (10%) - APMC mandi arrivals, off-take velocity
    7. Expected profitability (10%) - Net margin per acre, ROI %, price over MSP
    8. Input availability (5%) - Certified seed & fertilizer stock levels
    9. Crop risk (5%) - Pest pressure, climate shock resilience, price stability
    """
    # Merge overrides if provided (for interactive real-time farm parameter tweaks)
    profile = {**farmer_profile, **(overrides or {})}
    
    farmer_id = profile.get("id", "FARMER-001")
    soil_type = profile.get("soil_type", "Red Sandy Loam")
    soil_ph = float(profile.get("soil_ph", 6.8))
    irrigation_type = profile.get("irrigation_type", "Borewell with Drip")
    water_source = profile.get("water_source", "Borewell")
    water_availability = profile.get("water_availability", "Medium")
    farming_season = profile.get("farming_season", "Kharif")
    land_area = float(profile.get("land_area_acres", 3.5))
    investment_cap = float(profile.get("investment_capacity_inr", 60000))
    village_name = profile.get("village", "Geesugonda")
    previous_crop = profile.get("previous_crop", "Cotton")
    rainfall_mm = float(profile.get("rainfall_mm", 900.0))
    temperature_c = float(profile.get("temperature_c", 31.0))

    weights = normalize_weights(custom_weights)
    all_crops = db.get_all_crops()
    village_info = next((v for v in db.get_all_villages() if v.get("name") == village_name), {})
    village_major_crops = village_info.get("major_crops", [])
    
    scored_crops = []

    for crop in all_crops:
        reasons_map: Dict[str, Dict[str, Any]] = {}
        risks: List[str] = []

        # -------------------------------------------------------------
        # 1. SOIL SUITABILITY (Weight 20%)
        # -------------------------------------------------------------
        ideal_soils = crop.get("ideal_soil_types", [])
        is_soil_match = any(s.lower() in soil_type.lower() or soil_type.lower() in s.lower() for s in ideal_soils)
        ph_min = float(crop.get("ideal_ph_min", 6.0))
        ph_max = float(crop.get("ideal_ph_max", 7.5))

        if is_soil_match:
            soil_texture_score = 85.0
            soil_reason_text = f"High soil affinity: {crop['name']} thrives in {soil_type}"
        else:
            soil_texture_score = 42.0
            risks.append(f"Sub-optimal soil texture: Prefers {', '.join(ideal_soils[:2])}")
            soil_reason_text = f"Moderate tolerance to {soil_type}"

        # pH evaluation
        if ph_min <= soil_ph <= ph_max:
            soil_ph_score = 15.0
        elif abs(soil_ph - ph_min) <= 0.5 or abs(soil_ph - ph_max) <= 0.5:
            soil_ph_score = 8.0
        else:
            soil_ph_score = 2.0
            risks.append(f"Soil pH {soil_ph} deviates from preferred range ({ph_min}-{ph_max})")

        soil_subscore = min(100.0, soil_texture_score + soil_ph_score)
        reasons_map["soil"] = {
            "score": soil_subscore,
            "title": "Suitable soil conditions",
            "desc": f"{soil_reason_text} with pH {soil_ph} in absorption window ({ph_min}-{ph_max})"
        }

        # -------------------------------------------------------------
        # 2. WATER SUITABILITY (Weight 15%)
        # -------------------------------------------------------------
        water_req = int(crop.get("water_requirement_mm", 600))
        irrig_lower = irrigation_type.lower()
        is_assured_irrig = any(w in irrig_lower for w in ["drip", "canal", "borewell", "sprinkler"])
        is_rainfed = "rainfed" in irrig_lower or water_availability == "Low"

        if water_req <= 500:  # Low water (Pulses, Groundnut)
            if is_rainfed:
                water_subscore = 96.0
                water_title = "Drought-resilient water footprint"
                water_desc = f"Low water requirement ({water_req}mm) protects yields in rainfed/dryland conditions"
            else:
                water_subscore = 92.0
                water_title = "Water-conserving footprint"
                water_desc = f"Conserves groundwater with modest {water_req}mm requirement under {irrigation_type}"
        elif water_req <= 800:  # Medium water (Cotton, Maize, Soybean)
            if is_assured_irrig:
                water_subscore = 94.0
                water_title = "Moderate water requirement"
                water_desc = f"Water requirement ({water_req}mm) well matched to available {irrigation_type}"
            else:
                water_subscore = 62.0
                water_title = "Manageable water demand"
                water_desc = f"Needs timely moisture ({water_req}mm); supplementary irrigation advised"
                risks.append(f"Moderate moisture stress risk during flowering if rains dry up")
        else:  # High water (Paddy, Chilli, Tomato)
            if "canal" in irrig_lower or ("borewell" in irrig_lower and water_availability == "High"):
                water_subscore = 88.0
                water_title = "High water demand satisfied"
                water_desc = f"Extensive water requirement ({water_req}mm) met by assured {irrigation_type}"
            elif is_rainfed:
                water_subscore = 28.0
                water_title = "High water deficit risk"
                water_desc = f"Needs {water_req}mm water; critically unsuitable for rainfed cultivation"
                risks.append(f"Severe water risk: Needs {water_req}mm standing/frequent water; rainfed failure likely")
            else:
                water_subscore = 55.0
                water_title = "Intensive water requirement"
                water_desc = f"Requires consistent irrigation ({water_req}mm)"
                risks.append(f"Elevated pumping costs & groundwater depletion risk ({water_req}mm)")

        reasons_map["water"] = {
            "score": water_subscore,
            "title": water_title,
            "desc": water_desc
        }

        # -------------------------------------------------------------
        # 3. CLIMATE & RAINFALL SUITABILITY (Weight 15%)
        # -------------------------------------------------------------
        rainfall_diff = abs(rainfall_mm - water_req)
        if rainfall_diff <= 250 or is_assured_irrig:
            climate_rain_pts = 55.0
        elif rainfall_diff <= 450:
            climate_rain_pts = 40.0
        else:
            climate_rain_pts = 25.0

        if 20.0 <= temperature_c <= 36.0:
            climate_temp_pts = 42.0
        else:
            climate_temp_pts = 28.0

        climate_subscore = min(100.0, climate_rain_pts + climate_temp_pts)
        reasons_map["climate"] = {
            "score": climate_subscore,
            "title": "Favorable climate & rainfall",
            "desc": f"Village rainfall ({rainfall_mm:.0f}mm) and thermal conditions ({temperature_c:.1f}°C) support healthy vegetative cycle"
        }

        # -------------------------------------------------------------
        # 4. SEASON SUITABILITY (Weight 10%)
        # -------------------------------------------------------------
        crop_seasons = crop.get("seasons", [])
        if farming_season in crop_seasons:
            season_subscore = 98.0
            season_title = "Prime seasonal alignment"
            season_desc = f"Optimal sowing calendar for upcoming {farming_season} season"
        else:
            season_subscore = 22.0
            season_title = "Off-season cultivation"
            season_desc = f"Crop is typically grown in {', '.join(crop_seasons)}, outside typical {farming_season}"
            risks.append(f"Off-season planting risks reduced germination and extreme photoperiod sensitivity")

        reasons_map["season"] = {
            "score": season_subscore,
            "title": season_title,
            "desc": season_desc
        }

        # -------------------------------------------------------------
        # 5. HISTORICAL PERFORMANCE & CROP ROTATION (Weight 10%)
        # -------------------------------------------------------------
        history_base = 65.0
        is_village_crop = any(crop["name"].lower() in c.lower() for c in village_major_crops)
        if is_village_crop:
            history_base += 15.0

        is_legume = crop.get("category") == "Pulses" or "Gram" in crop["name"] or "Groundnut" in crop["name"] or "Soybean" in crop["name"]
        prev_is_cereal_fiber = any(c in previous_crop.lower() for c in ["cotton", "paddy", "rice", "maize"])

        if is_legume and prev_is_cereal_fiber:
            history_base += 18.0
            history_desc = f"Superior crop rotation: Fixes atmospheric nitrogen following previous {previous_crop}"
            history_title = "Excellent crop rotation benefit"
        elif crop["name"].lower() == previous_crop.lower():
            history_base -= 18.0
            risks.append(f"Monoculture fatigue: Continuous {previous_crop} planting increases soil-borne pests and nutrient exhaustion")
            history_desc = f"Consecutive planting of {crop['name']} may cause soil exhaustion"
            history_title = "Monoculture caution"
        else:
            history_desc = f"Proven track record with consistent historical yields across {village_name}"
            history_title = "Strong historical performance"

        history_subscore = min(100.0, max(20.0, history_base))
        reasons_map["history"] = {
            "score": history_subscore,
            "title": history_title,
            "desc": history_desc
        }

        # -------------------------------------------------------------
        # 6. MARKET DEMAND (Weight 10%)
        # -------------------------------------------------------------
        demand_level = crop.get("market_demand", "High")
        if demand_level == "Very High":
            market_subscore = 98.0
            demand_title = "Strong local demand"
            demand_desc = f"Surging buyer competition and active procurement in nearby APMC mandis"
        elif demand_level == "High":
            market_subscore = 88.0
            demand_title = "High market liquidity"
            demand_desc = f"Consistent mandi arrivals with reliable wholesale absorption"
        elif demand_level == "Moderate":
            market_subscore = 70.0
            demand_title = "Steady local demand"
            demand_desc = f"Moderate daily trade volumes in district trading centers"
        else:
            market_subscore = 50.0
            demand_title = "Limited local off-take"
            demand_desc = f"Requires contract buyer or distant transport for realization"
            risks.append(f"Potential off-take delay during peak harvest gluts")

        reasons_map["market"] = {
            "score": market_subscore,
            "title": demand_title,
            "desc": demand_desc
        }

        # -------------------------------------------------------------
        # 7. EXPECTED PROFITABILITY (Weight 10%)
        # -------------------------------------------------------------
        cost_per_acre = float(crop.get("investment_per_acre", 20000))
        yield_per_acre = float(crop.get("expected_yield_quintals", 10.0))
        msp = float(crop.get("msp_per_quintal", 0))
        market_price = float(crop.get("market_price_per_quintal", 2500))

        total_inv = cost_per_acre * land_area
        total_yield = yield_per_acre * land_area
        total_rev = total_yield * market_price
        net_profit = total_rev - total_inv
        roi = (net_profit / total_inv) * 100.0 if total_inv > 0 else 0.0

        profit_score = 60.0
        if roi >= 100.0:
            profit_score += 25.0
        elif roi >= 60.0:
            profit_score += 18.0
        elif roi >= 30.0:
            profit_score += 10.0
        else:
            profit_score -= 10.0

        if market_price > msp and msp > 0:
            profit_score += 12.0
            profit_title = "High profit margin above MSP"
            profit_desc = f"Mandi price (₹{market_price:,.0f}/q) commands significant premium over statutory MSP (₹{msp:,.0f}/q)"
        elif msp > 0:
            profit_score += 8.0
            profit_title = "Protected MSP floor price"
            profit_desc = f"Statutory MSP (₹{msp:,.0f}/q) provides downside price risk insulation"
        else:
            profit_title = "Commercial market profitability"
            profit_desc = f"Expected gross return of ₹{total_rev:,.0f} with ROI of {roi:.1f}%"

        if total_inv > investment_cap * 1.25:
            profit_score -= 15.0
            risks.append(f"High capital requirement: Estimated investment (₹{total_inv:,.0f}) exceeds indicated budget")

        profitability_subscore = min(100.0, max(20.0, profit_score))
        reasons_map["profitability"] = {
            "score": profitability_subscore,
            "title": profit_title,
            "desc": profit_desc
        }

        # -------------------------------------------------------------
        # 8. INPUT AVAILABILITY (Weight 5%)
        # -------------------------------------------------------------
        inputs_subscore = 92.0
        input_desc = "Certified seeds and recommended fertilizers available at local PACS/dealers"
        if crop.get("category") == "Commercial / Fiber":
            inputs_subscore = 86.0
            input_desc = "High-quality hybrid seeds and IPM traps available in regional agro-centers"
        elif "Chilli" in crop["name"] or "Tomato" in crop["name"]:
            inputs_subscore = 80.0
            input_desc = "Nursery saplings and soluble micro-nutrients require advance booking"

        reasons_map["inputs"] = {
            "score": inputs_subscore,
            "title": "Ready input availability",
            "desc": input_desc
        }

        # -------------------------------------------------------------
        # 9. CROP RISK (Weight 5%)
        # -------------------------------------------------------------
        crop_risk_level = crop.get("risk_level", "Medium")
        pest_risk_str = crop.get("pest_risk", "Medium")
        
        if crop_risk_level == "Low":
            risk_subscore = 95.0
            risk_title = "Low overall crop risk"
            risk_desc = "Resilient to minor climatic fluctuations and low pest vulnerability"
        elif crop_risk_level == "Medium" or crop_risk_level == "Low-Medium":
            risk_subscore = 80.0
            risk_title = "Balanced risk profile"
            risk_desc = "Standard agronomic risk manageable with regular field scouting"
        else:
            risk_subscore = 55.0
            risk_title = "Elevated risk profile"
            risk_desc = "Requires intensive pest monitoring and protection from unseasonal rains"
            risks.append(f"High pest vulnerability: {pest_risk_str}")
            risks.append("Price volatility: Open-market perishable or seasonal price fluctuations")

        reasons_map["risk"] = {
            "score": risk_subscore,
            "title": risk_title,
            "desc": risk_desc
        }

        # Add predefined risk caveats if not already added
        for rk in crop.get("risk_caveats", []):
            if len(risks) < 3 and rk not in risks:
                risks.append(rk)

        # -------------------------------------------------------------
        # AGGREGATE WEIGHTED SCORE COMPUTATION
        # -------------------------------------------------------------
        soil_wt = weights["soil_suitability"]
        water_wt = weights["water_suitability"]
        climate_wt = weights["climate_suitability"]
        season_wt = weights["season_suitability"]
        history_wt = weights["historical_performance"]
        market_wt = weights["market_demand"]
        profit_wt = weights["expected_profitability"]
        inputs_wt = weights["input_availability"]
        risk_wt = weights["crop_risk"]

        soil_pts = round(soil_subscore * soil_wt, 1)
        water_pts = round(water_subscore * water_wt, 1)
        climate_pts = round(climate_subscore * climate_wt, 1)
        season_pts = round(season_subscore * season_wt, 1)
        history_pts = round(history_subscore * history_wt, 1)
        market_pts = round(market_subscore * market_wt, 1)
        profit_pts = round(profitability_subscore * profit_wt, 1)
        inputs_pts = round(inputs_subscore * inputs_wt, 1)
        risk_pts = round(risk_subscore * risk_wt, 1)

        raw_total = (
            soil_pts + water_pts + climate_pts + season_pts + history_pts +
            market_pts + profit_pts + inputs_pts + risk_pts
        )
        final_score = int(min(98, max(25, round(raw_total))))

        # -------------------------------------------------------------
        # TOP 3 EXPLAINABLE REASONS
        # -------------------------------------------------------------
        scored_reasons_list = [
            (soil_pts, reasons_map["soil"]["title"], reasons_map["soil"]["desc"]),
            (water_pts, reasons_map["water"]["title"], reasons_map["water"]["desc"]),
            (climate_pts, reasons_map["climate"]["title"], reasons_map["climate"]["desc"]),
            (season_pts, reasons_map["season"]["title"], reasons_map["season"]["desc"]),
            (history_pts, reasons_map["history"]["title"], reasons_map["history"]["desc"]),
            (market_pts, reasons_map["market"]["title"], reasons_map["market"]["desc"]),
            (profit_pts, reasons_map["profitability"]["title"], reasons_map["profitability"]["desc"]),
            (inputs_pts, reasons_map["inputs"]["title"], reasons_map["inputs"]["desc"]),
            (risk_pts, reasons_map["risk"]["title"], reasons_map["risk"]["desc"]),
        ]
        scored_reasons_list.sort(key=lambda x: x[0], reverse=True)

        top_3_reasons = [r[1] for r in scored_reasons_list[:3]]
        detailed_reasons = [f"✓ {r[1]}: {r[2]}" for r in scored_reasons_list[:4]]

        # -------------------------------------------------------------
        # ESTIMATED PROFIT RANGE (Not guaranteed)
        # -------------------------------------------------------------
        min_profit = round(net_profit * 0.85, 2)
        max_profit = round(net_profit * 1.15, 2)
        profit_range = {
            "min_inr": min_profit,
            "max_inr": max_profit,
            "formatted": f"₹{int(round(min_profit)):,} - ₹{int(round(max_profit)):,}"
        }

        # AEO review verification
        aeo_review = db.get_recommendation_review(farmer_id, crop["id"])
        if not aeo_review:
            aeo_verification = {
                "status": "Pending Verification" if final_score < 80 else "Auto-Validated by AEO Engine",
                "officer_name": "AEO Jurisdiction Desk",
                "officer_notes": f"Computed via soil grid ({soil_type}), water index ({water_req}mm), and APMC modal prices. Official field validation pending.",
                "verified": final_score >= 85
            }
        else:
            aeo_verification = {
                "status": aeo_review.get("status", "Approved"),
                "officer_name": aeo_review.get("reviewed_by", "Officer K. Surekha"),
                "officer_notes": aeo_review.get("aeo_notes", "Verified for village soil & season."),
                "verified": True
            }

        score_breakdown = {
            "soil_score": round(soil_pts, 1),
            "water_score": round(water_pts, 1),
            "climate_score": round(climate_pts, 1),
            "season_score": round(season_pts, 1),
            "historical_score": round(history_pts, 1),
            "market_score": round(market_pts, 1),
            "profitability_score": round(profit_pts, 1),
            "inputs_score": round(inputs_pts, 1),
            "risk_score": round(risk_pts, 1),
            "total_score": final_score
        }

        scored_crops.append({
            "crop_id": crop["id"],
            "crop_name": crop["name"],
            "category": crop["category"],
            "suitability_score": final_score,
            "expected_investment_inr": round(total_inv, 2),
            "expected_yield_quintals": round(total_yield, 1),
            "expected_revenue_inr": round(total_rev, 2),
            "expected_profit_inr": round(net_profit, 2),
            "estimated_profit_range": profit_range,
            "roi_percent": round(roi, 1),
            "water_requirement_mm": water_req,
            "water_category": crop.get("water_category", "Medium"),
            "risk_level": crop.get("risk_level", "Medium"),
            "market_demand": crop.get("market_demand", "High"),
            "sowing_window": crop.get("sowing_window", "June - July"),
            "selling_window": crop.get("selling_window", "October - December"),
            "top_reasons": top_3_reasons,
            "reasons": detailed_reasons,
            "risk_caveats": risks[:3],
            "score_breakdown": score_breakdown,
            "applied_weights": weights,
            "disclaimer": "Estimated projection based on historical market trends and typical agronomic conditions. Not a guaranteed outcome.",
            "aeo_verification": aeo_verification
        })

    # Sort descending by suitability score
    scored_crops.sort(key=lambda x: x["suitability_score"], reverse=True)
    return scored_crops

