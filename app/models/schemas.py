from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class FarmerCreate(BaseModel):
    name: str = Field(..., description="Farmer full name")
    mobile: str = Field(..., description="Contact mobile number")
    preferred_language: str = Field(default="English", description="English, Hindi, or Telugu")
    state: str = Field(..., description="State name")
    district: str = Field(..., description="District name")
    village: str = Field(..., description="Village name")
    village_id: Optional[str] = None
    land_area_acres: float = Field(..., gt=0, description="Total cultivable land in acres")
    land_type: str = Field(..., description="Wetland, Dryland, Garden Land, etc.")
    soil_type: str = Field(..., description="Red Sandy Loam, Black Cotton, Alluvial, etc.")
    soil_ph: Optional[float] = Field(default=6.8, description="Soil pH value")
    irrigation_type: str = Field(..., description="Drip, Canal, Borewell, Rainfed")
    water_source: str = Field(..., description="Borewell, Canal, River, Rainfed")
    farming_season: str = Field(default="Kharif", description="Kharif, Rabi, or Zaid")
    previous_crop: Optional[str] = None
    current_crop: Optional[str] = None
    investment_capacity_inr: float = Field(default=50000, description="Estimated budget in INR")
    nearby_mandi_id: Optional[str] = None
    farming_challenges: List[str] = Field(default_factory=list)

class FarmerResponse(FarmerCreate):
    id: str
    assigned_aeo_id: Optional[str] = None
    created_at: Optional[str] = None

class SuitabilityFactor(BaseModel):
    title: str
    description: str
    positive: bool

class ConfigurableWeights(BaseModel):
    soil_suitability: float = 0.20
    water_suitability: float = 0.15
    climate_suitability: float = 0.15
    season_suitability: float = 0.10
    historical_performance: float = 0.10
    market_demand: float = 0.10
    expected_profitability: float = 0.10
    input_availability: float = 0.05
    crop_risk: float = 0.05

class ProfitRange(BaseModel):
    min_inr: float
    max_inr: float
    formatted: str

class ScoreBreakdown(BaseModel):
    soil_score: float
    water_score: float
    climate_score: float
    season_score: float
    historical_score: float
    market_score: float
    profitability_score: float
    inputs_score: float
    risk_score: float
    total_score: int

class CropRecommendationItem(BaseModel):
    crop_id: str
    crop_name: str
    category: str
    suitability_score: int
    expected_investment_inr: float
    expected_yield_quintals: float
    expected_revenue_inr: float
    expected_profit_inr: float
    estimated_profit_range: ProfitRange
    roi_percent: float
    water_requirement_mm: int
    water_category: str
    risk_level: str
    market_demand: str
    sowing_window: str
    selling_window: str
    top_reasons: List[str] = Field(default_factory=list, description="Top 3 explainable reasons")
    reasons: List[str] = Field(default_factory=list)
    risk_caveats: List[str] = Field(default_factory=list)
    score_breakdown: Optional[ScoreBreakdown] = None
    applied_weights: Optional[Dict[str, float]] = None
    disclaimer: str = "Estimated projection based on historical market trends and typical agronomic conditions. Not a guaranteed outcome."
    aeo_verification: Dict[str, Any]

class RecommendationEvaluationRequest(BaseModel):
    farmer_id: Optional[str] = None
    state: str = "Telangana"
    district: str = "Warangal Rural"
    village: str = "Geesugonda"
    soil_type: str = "Red Sandy Loam"
    soil_ph: float = 6.8
    land_area_acres: float = 3.5
    farming_season: str = "Kharif"
    rainfall_zone: Optional[str] = "Low-Medium (850-950 mm)"
    rainfall_mm: Optional[float] = 900.0
    temperature_c: Optional[float] = 31.0
    water_availability: Optional[str] = "Medium"
    irrigation_type: str = "Borewell with Drip"
    previous_crop: Optional[str] = "Cotton"
    investment_capacity_inr: float = 60000.0
    weights: Optional[ConfigurableWeights] = None

class SimulationRequest(BaseModel):
    crop_ids: List[str]
    land_area_acres: float = 3.5
    price_shock_percent: float = 0.0
    yield_shock_percent: float = 0.0
    investment_shock_percent: float = 0.0

class SimulationOutcome(BaseModel):
    crop_id: str
    crop_name: str
    land_area_acres: float
    investment_inr: float
    yield_quintals: float
    selling_price_per_q: float
    gross_revenue_inr: float
    net_profit_inr: float
    roi_percent: float
    water_requirement_mm: int
    risk_level: str
    market_demand: str

class SimulationResponse(BaseModel):
    baseline_land_acres: float
    price_shock_applied_pct: float
    yield_shock_applied_pct: float
    outcomes: List[SimulationOutcome]
    key_takeaways: List[str]
    disclaimer: str

class MarketArbitrageItem(BaseModel):
    mandi_id: str
    mandi_name: str
    district: str
    distance_km: float
    commodity: str
    current_price_per_q: float
    msp_per_q: float
    demand_level: str
    supply_level: str
    transport_cost_per_q: float
    net_realization_per_q: float
    is_recommended: bool
    recommendation_reason: str

class CropHealthScanRequest(BaseModel):
    farmer_id: Optional[str] = None
    crop_name: Optional[str] = "Paddy (Rice)"
    preset_id: Optional[str] = None
    image_base64: Optional[str] = None

class CropHealthScanResponse(BaseModel):
    crop_name: str
    condition: str
    confidence_score: int
    severity: str
    symptoms: str
    organic_remedies: List[str]
    chemical_remedies: List[str]
    preventive_advice: str
    is_demo_mock: bool = True
    disclaimer: str

class AeoReviewRequest(BaseModel):
    farmer_id: str
    crop_id: str
    crop_name: str
    status: str = Field(..., description="Approved, Modified, or Rejected")
    aeo_notes: str
    reviewed_by: str

class AdvisoryCreate(BaseModel):
    aeo_id: str
    aeo_name: str
    village_id: str
    village_name: str
    crop_focus: str
    headline: str
    content: str
    severity: str = "Medium"

class FarmerQueryCreate(BaseModel):
    farmer_id: str
    farmer_name: str
    village: str
    crop: str
    subject: str

class AiAdvisorRequest(BaseModel):
    farmer_id: Optional[str] = "FARMER-001"
    message: str
    language: str = "English"

class AiAdvisorResponse(BaseModel):
    answer: str
    key_actions: List[str]
    relevant_schemes: List[str]
    disclaimer: str
