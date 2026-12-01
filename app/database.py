import json
import os
import uuid
from typing import Dict, List, Any, Optional
from datetime import datetime, timezone
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.config import settings, SEED_DATA_FILE
from app.models.db_models import Base, FarmerDB

# SQLAlchemy setup
database_url = settings.DATABASE_URL
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)
if database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+psycopg2://", 1)

# Vercel filesystem is read-only except /tmp. Use a writable SQLite database
# for serverless deployments when no external DATABASE_URL is configured.
if os.getenv("VERCEL") and database_url.startswith("sqlite"):
    database_url = "sqlite:////tmp/kisan.db"

engine = create_engine(database_url, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def init_db():
    Base.metadata.create_all(bind=engine)

class AgriDatabase:
    _instance = None    
    def get_farming_calendar(self, crop_name: str, sowing_date: str) -> List[Dict[str, Any]]:
        """Generates a personalized farming calendar based on crop and sowing date."""
        from datetime import datetime, timedelta
        try:
            start = datetime.strptime(sowing_date, "%Y-%m-%d")
        except ValueError as exc:
            raise ValueError("sowing_date must be in YYYY-MM-DD format") from exc
            
        calendar = []
        # Generic crop timeline (can be expanded per crop later)
        activities = [
            (0, "Land Preparation", "Ploughing, leveling, and basal fertilizer application."),
            (7, "Sowing/Transplanting", "Seed treatment and sowing at recommended spacing."),
            (20, "First Irrigation & Weeding", "Ensure adequate moisture and remove early weeds."),
            (35, "First Top-Dress Fertilizer", "Apply urea/NPK as per soil health card."),
            (45, "Pest Scouting", "Install pheromone traps and monitor for early infestation."),
            (60, "Second Irrigation & Earthing Up", "Critical stage for root development."),
            (90, "Flowering Stage Management", "Avoid water stress; monitor for pod/fruit borers."),
            (120, "Pre-Harvest Irrigation", "Light irrigation if soil is dry."),
            (150, "Harvesting", "Harvest at physiological maturity. Dry produce to safe moisture levels.")
        ]
        
        for days_offset, title, desc in activities:
            act_date = start + timedelta(days=days_offset)
            calendar.append({
                "date": act_date.strftime("%Y-%m-%d"),
                "days_after_sowing": days_offset,
                "activity": title,
                "description": desc,
                "status": "Upcoming" if act_date > datetime.now() else "Completed"
            })
        return calendar

    def get_crop_lifecycle(self, farmer_id: str) -> Dict[str, Any]:
        """Returns the current lifecycle stage for the farmer's active crop."""
        farmer = self.get_farmer(farmer_id)
        if not farmer:
            return {"stage": "Unknown", "progress": 0}
            
        # Simple logic: assume 150 day cycle, calculate progress based on sowing date (mocked to 60 days ago for demo)
        days_since_sowing = 60 
        total_duration = 150
        progress = min(100, int((days_since_sowing / total_duration) * 100))
        
        if days_since_sowing < 20: stage = "Sowing & Germination"
        elif days_since_sowing < 60: stage = "Vegetative Growth"
        elif days_since_sowing < 100: stage = "Flowering & Fruiting"
        elif days_since_sowing < 140: stage = "Maturation"
        else: stage = "Harvest Ready"
        
        return {
            "crop_name": farmer.get("current_crop", "Cotton"),
            "current_stage": stage,
            "days_since_sowing": days_since_sowing,
            "total_duration_days": total_duration,
            "progress_percent": progress,
            "next_milestone": "First Top-Dress Fertilizer" if days_since_sowing < 35 else "Pest Scouting"
        }

    def record_harvest(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Records a harvest event for a farmer."""
        record = {
            "id": f"HARV-{len(self.harvest_records) + 1:03d}",
            **data,
            "recorded_at": datetime.now().isoformat()
        }
        self.harvest_records.append(record)
        return record

    def get_harvest_records(self, farmer_id: str) -> List[Dict[str, Any]]:
        """Returns all harvest records for a specific farmer."""
        return [h for h in self.harvest_records if h.get("farmer_id") == farmer_id]

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(AgriDatabase, cls).__new__(cls)
            cls._instance._init_memory_db()
        return cls._instance

    def _init_memory_db(self):
        # Load static seed data from JSON (Crops, Mandis, Schemes, etc.)
        with open(SEED_DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        
        self.states = data.get("states", [])
        self.villages = {v["id"]: v for v in data.get("villages", [])}
        self.crops = {c["id"]: c for c in data.get("crops", [])}
        self.mandis = {m["id"]: m for m in data.get("mandis", [])}
        self.inputs = {i["id"]: i for i in data.get("inputs", [])}
        self.schemes = {s["id"]: s for s in data.get("government_schemes", [])}
        self.disease_presets = {d["id"]: d for d in data.get("disease_presets", [])}
        
        users = data.get("users", {})
        self.aeos = {a["id"]: a for a in users.get("aeos", [])}
        self.admins = {ad["id"]: ad for ad in users.get("admins", [])}
        
        self.advisories = data.get("aeo_advisories", [])
        self.farmer_queries = data.get("farmer_queries", [])
        self.historical_trends = data.get("historical_village_trends", [])
        
        self.recommendation_reviews = {
            "FARMER-001_CROP-002": {
                "farmer_id": "FARMER-001", "crop_id": "CROP-002", "crop_name": "Cotton",
                "status": "Approved", "aeo_notes": "Agronomically verified for Geesugonda red loam tract.", 
                "reviewed_by": "K. Surekha", "reviewed_at": "2026-09-09T11:00:00Z"
            }
        }
        # Phase 4: Lifecycle, Calendar, Harvest Storage
        self.crop_cycles = {}  # Key: farmer_id -> List of cycle dicts
        self.harvest_records = []  # List of harvest record dicts

        # Phase 5 & 6: Sales Tracking & Buyers
        self.sales_records = []
        self.buyers = [
            {"id": "BUY-001", "name": "Warangal Cotton Corp", "commodity": "Cotton", "min_qty_quintals": 50, "price_per_q": 7800, "location": "Warangal"},
            {"id": "BUY-002", "name": "Guntur Chilli Exporters", "commodity": "Chilli", "min_qty_quintals": 20, "price_per_q": 16500, "location": "Guntur"}
        ]

    def _get_db(self):
        return SessionLocal()

    # ==========================================
    # FARMER METHODS (Backed by Supabase PostgreSQL)
    # ==========================================
    def get_farmer(self, farmer_id: str) -> Optional[Dict[str, Any]]:
        db = self._get_db()
        try:
            f = db.query(FarmerDB).filter(FarmerDB.id == farmer_id).first()
            if not f: return None
            return self._farmer_to_dict(f)
        finally:
            db.close()

    def get_all_farmers(self) -> List[Dict[str, Any]]:
        db = self._get_db()
        try:
            farmers = db.query(FarmerDB).all()
            if not farmers:
                # Seed demo farmers if table is empty
                self._seed_demo_farmers(db)
                farmers = db.query(FarmerDB).all()
            return [self._farmer_to_dict(f) for f in farmers]
        finally:
            db.close()

    def create_farmer(self, data: Dict[str, Any]) -> Dict[str, Any]:
        db = self._get_db()
        try:
            farmer_id = f"FARMER-{uuid.uuid4().hex[:12].upper()}"
            
            # Clean data to match DB schema
            clean_data = {k: v for k, v in data.items() if hasattr(FarmerDB, k)}
            
            new_farmer = FarmerDB(id=farmer_id, **clean_data)
            db.add(new_farmer)
            db.commit()
            db.refresh(new_farmer)
            return self._farmer_to_dict(new_farmer)
        finally:
            db.close()

    def update_farmer(self, farmer_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        db = self._get_db()
        try:
            f = db.query(FarmerDB).filter(FarmerDB.id == farmer_id).first()
            if not f: return None
            for k, v in updates.items():
                if hasattr(f, k):
                    setattr(f, k, v)
            db.commit()
            db.refresh(f)
            return self._farmer_to_dict(f)
        finally:
            db.close()

    def _farmer_to_dict(self, f: FarmerDB) -> Dict[str, Any]:
        return {
            "id": f.id, "name": f.name, "mobile": f.mobile, "preferred_language": f.preferred_language,
            "state": f.state, "district": f.district, "village": f.village, "village_id": f.village_id,
            "land_area_acres": f.land_area_acres, "land_type": f.land_type, "soil_type": f.soil_type,
            "soil_ph": f.soil_ph, "irrigation_type": f.irrigation_type, "water_source": f.water_source,
            "farming_season": f.farming_season, "previous_crop": f.previous_crop, "current_crop": f.current_crop,
            "investment_capacity_inr": f.investment_capacity_inr, "nearby_mandi_id": f.nearby_mandi_id,
            "farming_challenges": f.farming_challenges or [], "assigned_aeo_id": f.assigned_aeo_id,
            "created_at": f.created_at.isoformat() + "Z" if f.created_at else None
        }

    def _seed_demo_farmers(self, db):
        with open(SEED_DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        demo_farmers = data.get("users", {}).get("farmers", [])
        for fd in demo_farmers:
            fid = fd.pop("id")
            if not db.query(FarmerDB).filter(FarmerDB.id == fid).first():
                clean_data = {k: v for k, v in fd.items() if hasattr(FarmerDB, k)}
                db.add(FarmerDB(id=fid, **clean_data))
        db.commit()

    # ==========================================
    # ALL OTHER METHODS (In-Memory from JSON for now)
    # ==========================================
    def get_aeo(self, aeo_id: str) -> Optional[Dict[str, Any]]: return self.aeos.get(aeo_id)
    def get_all_aeos(self) -> List[Dict[str, Any]]: return list(self.aeos.values())
    def get_village(self, village_id: str) -> Optional[Dict[str, Any]]: return self.villages.get(village_id)
    def get_all_villages(self) -> List[Dict[str, Any]]: return list(self.villages.values())
    def get_crop(self, crop_id: str) -> Optional[Dict[str, Any]]: return self.crops.get(crop_id)
    def get_all_crops(self) -> List[Dict[str, Any]]: return list(self.crops.values())
    def get_mandi(self, mandi_id: str) -> Optional[Dict[str, Any]]: return self.mandis.get(mandi_id)
    def get_all_mandis(self) -> List[Dict[str, Any]]: return list(self.mandis.values())
    def get_all_inputs(self) -> List[Dict[str, Any]]: return list(self.inputs.values())
    def get_all_schemes(self) -> List[Dict[str, Any]]: return list(self.schemes.values())
    
    def get_all_advisories(self, village_id: Optional[str] = None) -> List[Dict[str, Any]]:
        if not village_id: return self.advisories
        return [adv for adv in self.advisories if adv.get("village_id") == village_id or adv.get("village_id") == "ALL"]
        
    def add_advisory(self, advisory_data: Dict[str, Any]) -> Dict[str, Any]:
        adv_id = f"ADV-{len(self.advisories) + 1:03d}"
        record = {"id": adv_id, **advisory_data, "created_at": datetime.now(timezone.utc).isoformat() + "Z"}
        self.advisories.insert(0, record)
        return record

    def save_recommendation_review(self, farmer_id: str, crop_id: str, review_data: Dict[str, Any]) -> Dict[str, Any]:
        key = f"{farmer_id}_{crop_id}"
        record = {"farmer_id": farmer_id, "crop_id": crop_id, **review_data, "reviewed_at": datetime.now(timezone.utc).isoformat() + "Z"}
        self.recommendation_reviews[key] = record
        return record

    def get_recommendation_review(self, farmer_id: str, crop_id: str) -> Optional[Dict[str, Any]]:
        return self.recommendation_reviews.get(f"{farmer_id}_{crop_id}")

    def add_farmer_query(self, query_data: Dict[str, Any]) -> Dict[str, Any]:
        qry_id = f"QRY-{len(self.farmer_queries) + 1:03d}"
        record = {"id": qry_id, **query_data, "status": "Pending Review", "submitted_at": datetime.now(timezone.utc).isoformat() + "Z"}
        self.farmer_queries.insert(0, record)
        return record

    def resolve_farmer_query(self, query_id: str, aeo_response: str) -> Optional[Dict[str, Any]]:
        for qry in self.farmer_queries:
            if qry["id"] == query_id:
                qry["status"] = "Resolved"
                qry["aeo_response"] = aeo_response
                qry["resolved_at"] = datetime.now(timezone.utc).isoformat() + "Z"
                return qry
        return None

    # ==========================================
    # PHASE 5 & 6: SALES, FINANCIALS, ELIGIBILITY
    # ==========================================
    def record_sale(self, data: Dict[str, Any]) -> Dict[str, Any]:
        record = {
            "id": f"SALE-{len(self.sales_records) + 1:03d}",
            **data,
            "recorded_at": datetime.now().isoformat(),
            "payment_status": data.get("payment_status", "Pending")
        }
        self.sales_records.append(record)
        return record

    def get_sales_history(self, farmer_id: str) -> List[Dict[str, Any]]:
        return [s for s in self.sales_records if s.get("farmer_id") == farmer_id]

    def get_financial_analytics(self, farmer_id: str) -> Dict[str, Any]:
        sales = self.get_sales_history(farmer_id)
        total_revenue = sum(s.get("total_amount", 0) for s in sales)
        pending_payments = sum(s.get("total_amount", 0) for s in sales if s.get("payment_status") == "Pending")
        return {
            "total_sales_count": len(sales),
            "total_revenue_inr": total_revenue,
            "pending_payments_inr": pending_payments,
            "recent_sales": sales[-5:]
        }

    def get_available_buyers(self, commodity: str) -> List[Dict[str, Any]]:
        return [b for b in self.buyers if b["commodity"].lower() == commodity.lower()]

    def check_scheme_eligibility(self, farmer_profile: Dict[str, Any]) -> List[Dict[str, Any]]:
        all_schemes = self.get_all_schemes()
        eligible = []
        land_area = farmer_profile.get("land_area_acres", 0)
        state = farmer_profile.get("state", "")

        for s in all_schemes:
            is_eligible = True
            reason = ""

            # Basic logic for demo
            if "Small" in s.get("eligible_land_holding", "") and land_area > 5:
                is_eligible = False
                reason = "Land holding exceeds small farmer limit."
            elif s.get("state_scope") != "All India" and state not in s.get("state_scope", ""):
                is_eligible = False
                reason = f"Scheme not available in {state}."

            if is_eligible:
                s_copy = s.copy()
                s_copy["eligibility_status"] = "Likely Eligible"
                eligible.append(s_copy)
            else:
                s_copy = s.copy()
                s_copy["eligibility_status"] = "Not Eligible"
                s_copy["rejection_reason"] = reason
                eligible.append(s_copy)
        return eligible

db = AgriDatabase()
