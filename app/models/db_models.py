from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON, Date
from sqlalchemy.orm import declarative_base
from datetime import datetime, timezone

Base = declarative_base()

class FarmerDB(Base):
    __tablename__ = "farmers"
    
    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    mobile = Column(String, unique=True, nullable=False)
    preferred_language = Column(String, default="English")
    state = Column(String, nullable=False)
    district = Column(String, nullable=False)
    village = Column(String, nullable=False)
    village_id = Column(String, nullable=True)
    land_area_acres = Column(Float, nullable=False)
    land_type = Column(String, nullable=True)
    soil_type = Column(String, nullable=False)
    soil_ph = Column(Float, default=6.8)
    irrigation_type = Column(String, nullable=False)
    water_source = Column(String, nullable=True)
    farming_season = Column(String, default="Kharif")
    previous_crop = Column(String, nullable=True)
    current_crop = Column(String, nullable=True)
    investment_capacity_inr = Column(Float, default=50000.0)
    nearby_mandi_id = Column(String, nullable=True)
    farming_challenges = Column(JSON, nullable=True)
    assigned_aeo_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class CropDB(Base):
    __tablename__ = "crops"
    
    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    water_requirement_mm = Column(Integer, nullable=False)
    ideal_ph_min = Column(Float, nullable=False)
    ideal_ph_max = Column(Float, nullable=False)
    investment_per_acre = Column(Float, nullable=False)
    expected_yield_quintals = Column(Float, nullable=False)
    msp_per_quintal = Column(Float, nullable=False)
    market_price_per_quintal = Column(Float, nullable=False)
    ideal_soil_types = Column(JSON, nullable=False)
    seasons = Column(JSON, nullable=False)
    risk_level = Column(String, default="Medium")
    market_demand = Column(String, default="High")