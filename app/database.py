import json
import uuid
from typing import Dict, List, Any, Optional
from datetime import datetime, timezone
from app.config import SEED_DATA_FILE

class AgriDatabase:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(AgriDatabase, cls).__new__(cls)
            cls._instance._init_db()
        return cls._instance

    def _init_db(self):
        with open(SEED_DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)

        self.states: List[Dict[str, Any]] = data.get("states", [])
        self.villages: Dict[str, Dict[str, Any]] = {v["id"]: v for v in data.get("villages", [])}
        self.crops: Dict[str, Dict[str, Any]] = {c["id"]: c for c in data.get("crops", [])}
        self.mandis: Dict[str, Dict[str, Any]] = {m["id"]: m for m in data.get("mandis", [])}
        self.inputs: Dict[str, Dict[str, Any]] = {i["id"]: i for i in data.get("inputs", [])}
        self.schemes: Dict[str, Dict[str, Any]] = {s["id"]: s for s in data.get("government_schemes", [])}
        self.disease_presets: Dict[str, Dict[str, Any]] = {d["id"]: d for d in data.get("disease_presets", [])}
        
        users = data.get("users", {})
        self.farmers: Dict[str, Dict[str, Any]] = {f["id"]: f for f in users.get("farmers", [])}
        self.aeos: Dict[str, Dict[str, Any]] = {a["id"]: a for a in users.get("aeos", [])}
        self.admins: Dict[str, Dict[str, Any]] = {ad["id"]: ad for ad in users.get("admins", [])}
        
        self.advisories: List[Dict[str, Any]] = data.get("aeo_advisories", [])
        self.farmer_queries: List[Dict[str, Any]] = data.get("farmer_queries", [])
        self.historical_trends: List[Dict[str, Any]] = data.get("historical_village_trends", [])

        # Store for AEO reviews of crop recommendations:
        # Key: f"{farmer_id}_{crop_id}" -> {status: 'Approved'|'Modified', aeo_notes: '...', ...}
        self.recommendation_reviews: Dict[str, Dict[str, Any]] = {
            "FARMER-001_CROP-002": {
                "farmer_id": "FARMER-001",
                "crop_id": "CROP-002",
                "crop_name": "Cotton",
                "status": "Approved",
                "aeo_notes": "Agronomically verified for Geesugonda red loam tract. Drip irrigation meets seasonal needs. Ensure early pheromone trap monitoring.",
                "reviewed_by": "K. Surekha",
                "reviewed_at": "2026-09-09T11:00:00Z"
            }
        }

    def get_farmer(self, farmer_id: str) -> Optional[Dict[str, Any]]:
        return self.farmers.get(farmer_id)

    def get_all_farmers(self) -> List[Dict[str, Any]]:
        return list(self.farmers.values())

    def create_farmer(self, data: Dict[str, Any]) -> Dict[str, Any]:
        farmer_id = f"FARMER-{len(self.farmers) + 1:03d}"
        farmer_record = {
            "id": farmer_id,
            **data,
            "created_at": datetime.now(timezone.utc).isoformat() + "Z"
        }
        # Assign to nearest AEO if village has an AEO
        village_id = data.get("village_id")
        if village_id and village_id in self.villages:
            aeo_id = self.villages[village_id].get("aeo_id")
            if aeo_id:
                farmer_record["assigned_aeo_id"] = aeo_id

        self.farmers[farmer_id] = farmer_record
        return farmer_record

    def update_farmer(self, farmer_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if farmer_id not in self.farmers:
            return None
        self.farmers[farmer_id].update(updates)
        return self.farmers[farmer_id]

    def get_aeo(self, aeo_id: str) -> Optional[Dict[str, Any]]:
        return self.aeos.get(aeo_id)

    def get_all_aeos(self) -> List[Dict[str, Any]]:
        return list(self.aeos.values())

    def get_village(self, village_id: str) -> Optional[Dict[str, Any]]:
        return self.villages.get(village_id)

    def get_all_villages(self) -> List[Dict[str, Any]]:
        return list(self.villages.values())

    def get_crop(self, crop_id: str) -> Optional[Dict[str, Any]]:
        return self.crops.get(crop_id)

    def get_all_crops(self) -> List[Dict[str, Any]]:
        return list(self.crops.values())

    def get_mandi(self, mandi_id: str) -> Optional[Dict[str, Any]]:
        return self.mandis.get(mandi_id)

    def get_all_mandis(self) -> List[Dict[str, Any]]:
        return list(self.mandis.values())

    def get_all_inputs(self) -> List[Dict[str, Any]]:
        return list(self.inputs.values())

    def get_all_schemes(self) -> List[Dict[str, Any]]:
        return list(self.schemes.values())

    def get_all_advisories(self, village_id: Optional[str] = None) -> List[Dict[str, Any]]:
        if not village_id:
            return self.advisories
        return [adv for adv in self.advisories if adv.get("village_id") == village_id or adv.get("village_id") == "ALL"]

    def add_advisory(self, advisory_data: Dict[str, Any]) -> Dict[str, Any]:
        adv_id = f"ADV-{len(self.advisories) + 1:03d}"
        record = {
            "id": adv_id,
            **advisory_data,
            "created_at": datetime.now(timezone.utc).isoformat() + "Z"
        }
        self.advisories.insert(0, record)
        return record

    def save_recommendation_review(self, farmer_id: str, crop_id: str, review_data: Dict[str, Any]) -> Dict[str, Any]:
        key = f"{farmer_id}_{crop_id}"
        record = {
            "farmer_id": farmer_id,
            "crop_id": crop_id,
            **review_data,
            "reviewed_at": datetime.now(timezone.utc).isoformat() + "Z"
        }
        self.recommendation_reviews[key] = record
        return record

    def get_recommendation_review(self, farmer_id: str, crop_id: str) -> Optional[Dict[str, Any]]:
        return self.recommendation_reviews.get(f"{farmer_id}_{crop_id}")

    def add_farmer_query(self, query_data: Dict[str, Any]) -> Dict[str, Any]:
        qry_id = f"QRY-{len(self.farmer_queries) + 1:03d}"
        record = {
            "id": qry_id,
            **query_data,
            "status": "Pending Review",
            "submitted_at": datetime.now(timezone.utc).isoformat() + "Z"
        }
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

db = AgriDatabase()
