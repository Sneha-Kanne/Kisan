from typing import List, Dict, Any
from app.database import db

def simulate_farm_decisions(
    crop_ids: List[str],
    land_area_acres: float = 3.5,
    price_shock_pct: float = 0.0,
    yield_shock_pct: float = 0.0,
    investment_shock_pct: float = 0.0
) -> Dict[str, Any]:
    """
    Parametric Farm Decision Simulator.
    Simulates economic and resource outcomes across selected crops
    under adjustable farm conditions and market shocks.
    """
    outcomes = []
    
    for cid in crop_ids:
        crop = db.get_crop(cid)
        if not crop:
            continue

        base_inv_per_acre = crop.get("investment_per_acre", 20000)
        base_yield_per_acre = crop.get("expected_yield_quintals", 10.0)
        base_price_per_q = crop.get("market_price_per_quintal", 2500)

        # Apply percentage modifications
        adj_inv_per_acre = base_inv_per_acre * (1.0 + (investment_shock_pct / 100.0))
        adj_yield_per_acre = base_yield_per_acre * (1.0 + (yield_shock_pct / 100.0))
        adj_price_per_q = base_price_per_q * (1.0 + (price_shock_pct / 100.0))

        total_inv = adj_inv_per_acre * land_area_acres
        total_yield = adj_yield_per_acre * land_area_acres
        gross_rev = total_yield * adj_price_per_q
        net_profit = gross_rev - total_inv
        roi = (net_profit / total_inv * 100.0) if total_inv > 0 else 0.0

        outcomes.append({
            "crop_id": crop["id"],
            "crop_name": crop["name"],
            "category": crop.get("category", "Field Crop"),
            "land_area_acres": round(land_area_acres, 1),
            "investment_inr": round(total_inv, 2),
            "yield_quintals": round(total_yield, 1),
            "selling_price_per_q": round(adj_price_per_q, 2),
            "gross_revenue_inr": round(gross_rev, 2),
            "net_profit_inr": round(net_profit, 2),
            "roi_percent": round(roi, 1),
            "water_requirement_mm": crop.get("water_requirement_mm", 500),
            "risk_level": crop.get("risk_level", "Medium"),
            "market_demand": crop.get("market_demand", "High"),
            "msp_per_quintal": crop.get("msp_per_quintal", 0)
        })

    # Generate comparative takeaways
    takeaways = []
    if len(outcomes) > 1:
        highest_profit = max(outcomes, key=lambda x: x["net_profit_inr"])
        highest_roi = max(outcomes, key=lambda x: x["roi_percent"])
        lowest_water = min(outcomes, key=lambda x: x["water_requirement_mm"])
        lowest_inv = min(outcomes, key=lambda x: x["investment_inr"])

        takeaways.append(
            f"Highest Net Profit: {highest_profit['crop_name']} yields an estimated ₹{highest_profit['net_profit_inr']:,.0f} across {land_area_acres} acres."
        )
        if highest_roi['crop_id'] != highest_profit['crop_id']:
            takeaways.append(
                f"Capital Efficiency: {highest_roi['crop_name']} delivers the best Return on Investment at {highest_roi['roi_percent']}%, needing ₹{highest_roi['investment_inr']:,.0f} total outlay."
            )
        takeaways.append(
            f"Water Resource Conservation: {lowest_water['crop_name']} requires only {lowest_water['water_requirement_mm']}mm, making it ideal if tube-well water is constrained."
        )
        if lowest_inv['crop_id'] != lowest_water['crop_id']:
            takeaways.append(
                f"Lowest Upfront Capital: {lowest_inv['crop_name']} has the lowest initial investment (₹{lowest_inv['investment_inr']:,.0f})."
            )

    return {
        "baseline_land_acres": land_area_acres,
        "price_shock_applied_pct": price_shock_pct,
        "yield_shock_applied_pct": yield_shock_pct,
        "investment_shock_applied_pct": investment_shock_pct,
        "outcomes": outcomes,
        "key_takeaways": takeaways,
        "disclaimer": "PROJECTION NOTICE: All figures are computational estimates based on historical mandis and agronomical benchmarks. Actual farm yields vary with weather, pest outbreaks, and spot market realizations."
    }
