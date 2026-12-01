import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "Kisan" in data["app"]

def test_farming_calendar_rejects_invalid_sowing_date():
    from app.database import db

    with pytest.raises(ValueError, match="sowing_date must be in YYYY-MM-DD format"):
        db.get_farming_calendar("Cotton", "not-a-date")

def test_startup_initializes_database(monkeypatch):
    from app import main

    initialized = []
    monkeypatch.setattr(main, "init_db", lambda: initialized.append(True))

    with TestClient(main.app) as startup_client:
        response = startup_client.get("/health")

    assert response.status_code == 200
    assert initialized == [True]

def test_auth_roles():
    response = client.get("/api/auth/roles")
    assert response.status_code == 200
    data = response.json()
    assert "FARMER" in data["roles"]
    assert "AEO" in data["roles"]
    assert "ADMIN" in data["roles"]
    assert len(data["demo_accounts"]["farmers"]) >= 3

def test_farmer_onboarding_and_retrieval(monkeypatch):
    from app.routers import farmers

    new_farmer_payload = {
        "name": "Subba Rao",
        "mobile": "+91 98765 00001",
        "preferred_language": "Telugu",
        "state": "Telangana",
        "district": "Warangal Rural",
        "village": "Geesugonda",
        "village_id": "VIL-001",
        "land_area_acres": 4.5,
        "land_type": "Wetland",
        "soil_type": "Red Sandy Loam",
        "soil_ph": 6.9,
        "irrigation_type": "Borewell with Drip",
        "water_source": "Borewell",
        "farming_season": "Kharif",
        "previous_crop": "Cotton",
        "current_crop": "Red Gram",
        "investment_capacity_inr": 75000,
        "farming_challenges": ["Whitefly attack", "Urea shortage"]
    }
    created_farmer = {"id": "FARMER-TEST", **new_farmer_payload}
    monkeypatch.setattr(farmers.db, "create_farmer", lambda payload: created_farmer)
    monkeypatch.setattr(
        farmers.db,
        "get_farmer",
        lambda farmer_id: created_farmer if farmer_id == created_farmer["id"] else None,
    )

    create_res = client.post("/api/farmers", json=new_farmer_payload)
    assert create_res.status_code == 200
    created = create_res.json()
    assert created["name"] == "Subba Rao"
    assert created["id"].startswith("FARMER-")

    get_res = client.get(f"/api/farmers/{created['id']}")
    assert get_res.status_code == 200
    assert get_res.json()["name"] == "Subba Rao"

    from sqlalchemy.exc import IntegrityError

    def raise_duplicate_error(payload):
        raise IntegrityError("insert", {}, Exception("duplicate mobile"))

    monkeypatch.setattr(farmers.db, "create_farmer", raise_duplicate_error)
    duplicate_res = client.post("/api/farmers", json=new_farmer_payload)
    assert duplicate_res.status_code == 409
    assert duplicate_res.json()["detail"] == "A farmer with this mobile number is already registered."

def test_recommendation_engine_explainability():
    # 1. Base test for FARMER-001 (Kharif, Red Sandy Loam, Borewell with Drip)
    res = client.get("/api/recommendations/FARMER-001")
    assert res.status_code == 200
    recs = res.json()
    assert len(recs) >= 5
    top = recs[0]
    
    # Check all required return fields
    assert "suitability_score" in top
    assert "expected_yield_quintals" in top
    assert "expected_investment_inr" in top
    assert "expected_revenue_inr" in top
    assert "estimated_profit_range" in top
    assert "water_requirement_mm" in top
    assert "market_demand" in top
    assert "risk_level" in top
    assert "sowing_window" in top
    assert "selling_window" in top
    
    # Top 3 reasons & explainability
    assert len(top["top_reasons"]) == 3
    assert len(top["reasons"]) >= 3
    assert len(top["risk_caveats"]) >= 1
    assert "score_breakdown" in top
    
    # Verify 9-factor score breakdown components
    sb = top["score_breakdown"]
    for key in ["soil_score", "water_score", "climate_score", "season_score",
                "historical_score", "market_score", "profitability_score",
                "inputs_score", "risk_score", "total_score"]:
        assert key in sb
    
    # Verify non-guaranteed disclaimer
    assert "not a guaranteed outcome" in top["disclaimer"].lower()
    
    # Verify profit range
    pr = top["estimated_profit_range"]
    assert pr["min_inr"] < pr["max_inr"]
    assert "₹" in pr["formatted"]

    # 2. Sensitivity test: Verify recommendations change when farmer inputs change!
    # Change season to Rabi
    rabi_res = client.get("/api/recommendations/FARMER-001?season=Rabi")
    assert rabi_res.status_code == 200
    rabi_recs = rabi_res.json()
    rabi_top_crops = [r["crop_name"] for r in rabi_recs[:3]]
    # Wheat or Bengal Gram or Rabi crops should be higher in Rabi than Cotton (which is Kharif-only)
    cotton_in_rabi = next(r for r in rabi_recs if r["crop_name"] == "Cotton")
    cotton_in_kharif = next(r for r in recs if r["crop_name"] == "Cotton")
    assert cotton_in_rabi["suitability_score"] < cotton_in_kharif["suitability_score"]

    # Change irrigation to Rainfed: Paddy should drop significantly due to high water demand
    rainfed_res = client.get("/api/recommendations/FARMER-001?irrigation_type=Rainfed&water_availability=Low")
    assert rainfed_res.status_code == 200
    rainfed_recs = rainfed_res.json()
    paddy_rainfed = next(r for r in rainfed_recs if "Paddy" in r["crop_name"])
    paddy_irrigated = next(r for r in recs if "Paddy" in r["crop_name"])
    assert paddy_rainfed["suitability_score"] < paddy_irrigated["suitability_score"]

    # 3. Test POST /api/recommendations/evaluate with custom weights
    weights_res = client.get("/api/recommendations/meta/weights")
    assert weights_res.status_code == 200
    default_w = weights_res.json()
    assert default_w["soil_suitability"] == 0.20
    assert default_w["water_suitability"] == 0.15

    eval_res = client.post("/api/recommendations/evaluate", json={
        "state": "Telangana",
        "village": "Geesugonda",
        "soil_type": "Black Cotton",
        "soil_ph": 7.2,
        "land_area_acres": 4.0,
        "farming_season": "Kharif",
        "irrigation_type": "Borewell with Drip",
        "previous_crop": "Maize",
        "weights": {
            "soil_suitability": 0.35,
            "water_suitability": 0.10,
            "climate_suitability": 0.10,
            "season_suitability": 0.10,
            "historical_performance": 0.10,
            "market_demand": 0.10,
            "expected_profitability": 0.10,
            "input_availability": 0.025,
            "crop_risk": 0.025
        }
    })
    assert eval_res.status_code == 200
    eval_recs = eval_res.json()
    assert len(eval_recs) >= 5

def test_decision_simulator():
    payload = {
        "crop_ids": ["CROP-002", "CROP-003", "CROP-004"],
        "land_area_acres": 3.5,
        "price_shock_percent": 10.0,
        "yield_shock_percent": -5.0,
        "investment_shock_percent": 5.0
    }
    res = client.post("/api/simulation/simulate", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert len(data["outcomes"]) == 3
    assert len(data["key_takeaways"]) >= 2
    for out in data["outcomes"]:
        assert out["investment_inr"] > 0
        assert out["gross_revenue_inr"] > 0

def test_market_arbitrage():
    res = client.get("/api/markets/arbitrage?commodity=Cotton&farmer_id=FARMER-001")
    assert res.status_code == 200
    data = res.json()
    assert data["commodity"] == "Cotton"
    assert data["best_market"] is not None
    assert "net_realization_per_q" in data["best_market"]
    assert data["best_market"]["transport_cost_per_q"] >= 0

def test_inputs_and_shortage_alerts():
    res = client.get("/api/inputs")
    assert res.status_code == 200
    data = res.json()
    assert len(data["inputs"]) > 0
    assert len(data["critical_alerts"]) > 0

def test_crop_health_and_demo_scanner():
    risk_res = client.get("/api/crop-health/risk/FARMER-001")
    assert risk_res.status_code == 200
    risk = risk_res.json()
    assert "overall_risk_score" in risk
    assert risk["risk_level"] in ["Low", "Medium", "High"]

    scan_res = client.post("/api/crop-health/scan", json={"preset_id": "DIS-001"})
    assert scan_res.status_code == 200
    scan = scan_res.json()
    assert "Rice Blast" in scan["condition"]
    assert scan["is_demo_mock"] is True
    assert len(scan["organic_remedies"]) > 0

def test_government_schemes():
    res = client.get("/api/schemes?category=Financial Assistance")
    assert res.status_code == 200
    data = res.json()
    assert data["total_count"] > 0
    assert any("PM-KISAN" in s["name"] for s in data["schemes"])

def test_scheme_eligibility_check(monkeypatch):
    from app.routers import schemes_eligibility

    farmer = {"id": "FARMER-TEST"}
    eligible_schemes = [{"id": "SCHEME-001", "eligibility_status": "Likely Eligible"}]
    monkeypatch.setattr(schemes_eligibility.db, "get_farmer", lambda farmer_id: farmer)
    monkeypatch.setattr(
        schemes_eligibility.db,
        "check_scheme_eligibility",
        lambda farmer_profile: eligible_schemes if farmer_profile is farmer else [],
    )

    response = client.get("/api/schemes-eligibility/check/FARMER-TEST")
    assert response.status_code == 200
    assert response.json() == eligible_schemes

    monkeypatch.setattr(schemes_eligibility.db, "get_farmer", lambda farmer_id: None)
    missing_response = client.get("/api/schemes-eligibility/check/UNKNOWN")
    assert missing_response.status_code == 200
    assert missing_response.json() == {"error": "Farmer not found"}

def test_satellite_ndvi_history(monkeypatch):
    from app.routers import satellite

    monkeypatch.setattr(
        satellite.db,
        "get_farmer",
        lambda farmer_id: {
            "id": farmer_id,
            "current_crop": "Cotton",
            "village": "Geesugonda",
            "state": "Telangana",
        },
    )
    monkeypatch.setattr(satellite.random, "uniform", lambda start, end: 0.0)
    monkeypatch.setattr(satellite.random, "random", lambda: 1.0)

    response = client.get("/api/satellite/ndvi/FARMER-TEST")
    assert response.status_code == 200
    data = response.json()
    assert data["crop"] == "Cotton"
    assert data["location"] == "Geesugonda, Telangana"
    assert len(data["ndvi_timeline"]) == 31
    assert all(0 <= point["ndvi"] <= 1 for point in data["ndvi_timeline"])
    assert all(point["cloud_cover"] is False for point in data["ndvi_timeline"])
    assert data["health_status"] == "Healthy"
    assert "simulated" in data["disclaimer"].lower()

    monkeypatch.setattr(satellite.db, "get_farmer", lambda farmer_id: None)
    missing_response = client.get("/api/satellite/ndvi/UNKNOWN")
    assert missing_response.status_code == 404
    assert missing_response.json()["detail"] == "Farmer not found"

def test_kisan_ai_advisor():
    # English query
    chat_res = client.post("/api/advisor/chat", json={
        "farmer_id": "FARMER-001",
        "message": "What crop should I grow this season?",
        "language": "English"
    })
    assert chat_res.status_code == 200
    chat_data = chat_res.json()
    assert len(chat_data["answer"]) > 20
    assert len(chat_data["key_actions"]) > 0
    assert "disclaimer" in chat_data

    # Hindi query
    chat_hi = client.post("/api/advisor/chat", json={
        "farmer_id": "FARMER-001",
        "message": "is mausam me kaun si fasal ugaye?",
        "language": "Hindi"
    })
    assert chat_hi.status_code == 200
    hi_data = chat_hi.json()
    assert "नमस्ते" in hi_data["answer"] or "फसल" in hi_data["answer"]
    assert len(hi_data["key_actions"]) > 0

    # Telugu query
    chat_te = client.post("/api/advisor/chat", json={
        "farmer_id": "FARMER-001",
        "message": "e season lo em panta pandinchali?",
        "language": "Telugu"
    })
    assert chat_te.status_code == 200
    te_data = chat_te.json()
    assert "నమస్కారం" in te_data["answer"] or "పంట" in te_data["answer"]
    assert len(te_data["key_actions"]) > 0

def test_aeo_portal_and_review():
    dash_res = client.get("/api/aeo/AEO-001/dashboard")
    assert dash_res.status_code == 200
    dash = dash_res.json()
    assert dash["aeo_profile"]["name"] == "K. Surekha"
    assert len(dash["assigned_villages"]) >= 3

    # Submit review
    review_res = client.post("/api/aeo/review", json={
        "farmer_id": "FARMER-001",
        "crop_id": "CROP-003",
        "crop_name": "Red Gram (Tur / Arhar)",
        "status": "Approved",
        "aeo_notes": "Agronomically verified for Geesugonda red sandy loam tract.",
        "reviewed_by": "K. Surekha"
    })
    assert review_res.status_code == 200

    # Publish advisory
    adv_res = client.post("/api/aeo/advisories", json={
        "aeo_id": "AEO-001",
        "aeo_name": "K. Surekha (AEO Warangal)",
        "village_id": "VIL-001",
        "village_name": "Geesugonda",
        "crop_focus": "Cotton",
        "headline": "Emergency Drainage Notice",
        "content": "Clear farm bunds ahead of heavy showers.",
        "severity": "High"
    })
    assert adv_res.status_code == 200

def test_admin_metrics():
    res = client.get("/api/admin/metrics")
    assert res.status_code == 200
    data = res.json()
    assert data["total_farmers"] >= 3
    assert data["total_aeos"] >= 3
    assert data["total_crops_tracked"] >= 10
