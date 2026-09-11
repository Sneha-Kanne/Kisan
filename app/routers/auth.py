from fastapi import APIRouter
from app.database import db

router = APIRouter(prefix="/api/auth", tags=["Authentication & Roles"])

@router.get("/roles")
def get_roles_and_test_accounts():
    """Returns available user roles and quick-switch demo accounts."""
    return {
        "roles": ["FARMER", "AEO", "ADMIN"],
        "demo_accounts": {
            "farmers": [
                {
                    "id": f["id"],
                    "name": f["name"],
                    "village": f["village"],
                    "state": f["state"],
                    "crop": f["current_crop"],
                    "land_area": f["land_area_acres"]
                }
                for f in db.get_all_farmers()
            ],
            "aeos": [
                {
                    "id": a["id"],
                    "name": a["name"],
                    "jurisdiction": a["jurisdiction"],
                    "villages": a["assigned_villages"]
                }
                for a in db.get_all_aeos()
            ],
            "admin": {
                "id": "ADMIN-001",
                "name": "National Agriculture Directorate",
                "role": "Super Admin"
            }
        }
    }
