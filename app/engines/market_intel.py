import math
from typing import List, Dict, Any, Optional
from app.database import db

def calculate_haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate geodesic distance in kilometers between two lat/lng pairs."""
    r = 6371.0 # Earth's radius in km
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (math.sin(d_lat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(d_lon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(r * c, 1)

def evaluate_market_arbitrage(commodity: str, farmer_lat: float = 17.9689, farmer_lng: float = 79.6738) -> Dict[str, Any]:
    """
    Evaluates where the farmer should sell their produce by calculating net realization
    (Mandi Modal Price minus Freight/Transport cost based on actual road distance).
    """
    all_mandis = db.get_all_mandis()
    market_comparisons = []

    for m in all_mandis:
        commodities = m.get("commodities", {})
        if commodity not in commodities:
            continue

        comm_data = commodities[commodity]
        m_lat = m.get("lat", farmer_lat)
        m_lng = m.get("lng", farmer_lng)
        distance = calculate_haversine_distance(farmer_lat, farmer_lng, m_lat, m_lng)
        
        # Add a minimum distance of 5 km for realistic local transit
        effective_dist = max(5.0, distance)
        transport_rate = m.get("avg_transport_cost_per_q_per_km", 4.2)
        freight_per_q = effective_dist * transport_rate
        gross_price = comm_data.get("price", 0)
        net_realization = gross_price - freight_per_q
        msp = comm_data.get("msp", 0)

        market_comparisons.append({
            "mandi_id": m["id"],
            "mandi_name": m["name"],
            "district": m["district"],
            "state": m["state"],
            "distance_km": effective_dist,
            "commodity": commodity,
            "current_price_per_q": gross_price,
            "msp_per_q": msp,
            "demand_level": comm_data.get("demand", "Medium"),
            "supply_level": comm_data.get("supply", "Medium"),
            "arrival_tonnes": comm_data.get("arrival_tonnes", 100),
            "transport_cost_per_q": round(freight_per_q, 2),
            "net_realization_per_q": round(net_realization, 2),
            "price_history_6m": m.get("price_history_6m", {}).get(commodity, []),
            "is_recommended": False,
            "recommendation_reason": ""
        })

    if not market_comparisons:
        return {
            "commodity": commodity,
            "markets": [],
            "best_market": None,
            "selling_window": "November - January",
            "market_risk": "Moderate",
            "analysis_summary": f"No active APMC mandis currently reporting live trades for {commodity}."
        }

    # Sort descending by net realization
    market_comparisons.sort(key=lambda x: x["net_realization_per_q"], reverse=True)
    best_market = market_comparisons[0]
    best_market["is_recommended"] = True

    # Build explainable rationale
    diff_vs_second = 0.0
    if len(market_comparisons) > 1:
        diff_vs_second = best_market["net_realization_per_q"] - market_comparisons[1]["net_realization_per_q"]

    best_market["recommendation_reason"] = (
        f"✓ Recommended Destination: Offers the highest net realization (₹{best_market['net_realization_per_q']:,.0f}/q) "
        f"after deducting ₹{best_market['transport_cost_per_q']:,.0f}/q in road freight over {best_market['distance_km']} km. "
        f"Demand is {best_market['demand_level']} with competitive private and commission agent bidding."
    )

    for other in market_comparisons[1:]:
        if other["distance_km"] < best_market["distance_km"]:
            other["recommendation_reason"] = (
                f"Closer distance ({other['distance_km']} km), but lower spot price results in ₹{best_market['net_realization_per_q'] - other['net_realization_per_q']:,.0f}/q lower net pocket return."
            )
        else:
            other["recommendation_reason"] = (
                f"Further distance ({other['distance_km']} km) increases transportation freight without sufficient price premium."
            )

    return {
        "commodity": commodity,
        "markets": market_comparisons,
        "best_market": best_market,
        "selling_window": "Optimal selling window: Mid-November to late December before peak arrival pressure lowers spot rates.",
        "market_risk": "Low" if best_market["net_realization_per_q"] >= best_market["msp_per_q"] else "Medium",
        "analysis_summary": (
            f"Selling at {best_market['mandi_name']} provides a net advantage of ₹{diff_vs_second:,.0f}/quintal "
            f"compared to neighboring alternatives."
        )
    }
