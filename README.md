# Kisan Credit - AI-Powered Farm Decision & Market Intelligence

> **Tagline**: *"AI-Powered Farm Decision & Market Intelligence"*  
> **Important Notice**: This is **NOT** a banking or credit-score application. The primary mission of "Kisan Credit" is localized agricultural decision support, farm intelligence, and market realization for small and marginal farmers across rural India.

---

## 1. Project Overview

Small and marginal farmers across rural India often make critical decisions—what to grow, when to sow, how much capital to invest, where to purchase inputs, how to manage pest risks, and where to sell produce—using fragmented, incomplete information.

While **Agricultural Extension Officers (AEOs)** possess invaluable localized expertise regarding soil types, water tables, seed varieties, pest dynamics, and mandi rates, they cannot physically visit every smallholder farmer in real-time.

**Kisan Credit** bridges this last-mile gap by creating a connected, localized agricultural decision-support ecosystem that brings AEO-level knowledge directly into the hands of farmers via a multilingual web application, CSC village centers, and an integrated AEO Command Portal.

---

## 2. System Architecture

```mermaid
graph TD
    Client["Multilingual Responsive Web App<br/>(Tailwind CSS + Chart.js + Web Speech API)"]

    subgraph Backend_FastAPI ["FastAPI Backend (Python 3.14)"]
        Router["REST API Routers<br/>(Auth, Farmers, Recommendations, Simulator, Markets, Inputs, Health, Schemes, Advisor, AEO, Admin)"]

        subgraph Core_Engines ["Decision Support Engines"]
            RecEngine["Explainable Crop Recommender<br/>(Soil, Water, Season, MSP, Market Margin, Risk)"]
            SimEngine["Farm Decision Simulator<br/>(Parametric Sensitivity & Dynamic Recalculation)"]
            MarketEngine["Distance-Decay Market Arbitrage<br/>(Net Realization: Spot Price - Road Freight)"]
            HealthEngine["Crop Risk & Demo Pathology Vision Scanner<br/>(Risk Scoring & Biological/Chemical Remedies)"]
            AdvisorEngine["Kisan AI Advisor<br/>(Context-Aware Agro Guidance + Speech Support)"]
        end

        DB["In-Memory & Seeded SQLite Repository<br/>(Realistic Indian Agricultural Records)"]
    end

    Client <--> Router
    Router <--> Core_Engines
    Router <--> DB
    Core_Engines <--> DB
```

---

## 3. Key Features

### 1. Progressive Farmer Onboarding
- Minimal, clean 3-step onboarding wizard collecting:
  - Personal info (Name, Mobile, Preferred Language, State, Village, District)
  - Land & Soil characteristics (Acreage, Soil type [Red Sandy Loam, Black Cotton, etc.], Soil pH, Irrigation system, Water source)
  - Farming history (Current & previous crops, target season, capital capacity, major challenges)
- Instant generation of customized recommendations upon completion.

### 2. Explainable AI Crop Recommendation Engine
- Multi-criteria ranking across 10+ crops (Paddy, Cotton, Red Gram, Maize, Groundnut, Soybean, Chilli, Tomato, Wheat, Bengal Gram).
- Outputs: Suitability Score (%), Estimated Investment (₹), Expected Yield (quintals), Expected Revenue (₹), Expected Net Profit (₹), ROI %, Water footprint (mm), Sowing & Selling calendar.
- **Explainability ("Why this crop?")**:
  - Explicit positive factors (e.g. *"✓ Suitable soil: Red Sandy Loam (pH 6.8)"*, *"✓ High market premium: Mandi price ₹7,850/q exceeds statutory MSP ₹7,521/q"*).
  - Explicit risk caveats (e.g. *"⚠ Pest risk: Pink bollworm vulnerability during flowering"*).
  - AEO Field Validation Seal (*"Verified by AEO K. Surekha"*).

### 3. Farm Decision Simulator (Crop A vs Crop B vs Crop C)
- Side-by-side comparative table and Chart.js bar chart.
- Dynamic assumption sliders:
  - Land Area (0.5 to 15.0 acres)
  - Market Price variation (-30% to +40%)
  - Yield variation (-30% to +30%)
  - Input cost variation (-20% to +30%)
- Live recalculation of Net Profit, Return on Investment, and water conservation takeaways.

### 4. Market Intelligence ("Where Should I Sell?")
- Evaluates nearby APMC Mandis (e.g., Warangal Enumamula, Suryapet, Khammam, Guntur Mirchi Yard, Solapur).
- Distance-decay freight arbitrage:
  $$\text{Net Realization} = \text{Mandi Spot Price} - (\text{Distance in km} \times \text{Road Freight per quintal})$$
- Explicitly recommends the highest net-profit destination with comparative reasoning.
- Interactive 6-month historical price trend curve plotted against the government MSP floor.

### 5. Input Intelligence & Local Inventory
- Real-time stock status (In Stock / Low Stock / Shortage Alert) for Seeds, Fertilizers, Bio-Pesticides, and Drip kits.
- Nearest supplier name, distance, unit price, and recommended dosage.
- Critical local shortage alerts (e.g., *"Neem coated urea shortage at Geesugonda PACS; AEO advises foliar Nano Urea"*).

### 6. Crop Health & Demo Vision Scanner
- Farm Risk Index (0-100) with sub-risk meters (Pest, Water Stress, Weather).
- Demo Plant Pathology Vision Diagnostic:
  - Test presets: Rice Blast (*Magnaporthe oryzae*), Cotton Pink Bollworm & Leaf Curl, Tomato Early Blight (*Alternaria solani*), Healthy Wheat.
  - Generates symptoms, confidence %, organic/biological remedies, chemical interventions, and direct button to forward cases to the local AEO desk.

### 7. Government Schemes Directory
- Indexed Central and State schemes (PM-KISAN, PMFBY Crop Insurance, PMKSY Micro-Irrigation, SMAM Mechanization, Soil Health Card, Rythu Bharosa / Bandhu, Kisan Credit Card KCC, PKVY Organic).
- Filter by category (Financial, Insurance, Irrigation, Equipment, Soil, Welfare).
- Modal with eligibility, direct benefits, required documents, and CSC application procedure.

### 8. Kisan AI Advisor (Voice + Text Chat)
- Grounded in the active farmer's soil, land size, and village data.
- Voice-enabled via Web Speech API (Microphone speech-to-text input in English, Hindi, and Telugu).
- Read-aloud speech synthesizer for accessibility.
- Quick question chips for first-time rural users.
- Official agricultural extension disclaimer.

### 9. Agricultural Extension Officer (AEO) Portal
- Village Command Center (assigned villages, active farmers count, crop distribution, water stress alerts).
- **Recommendation Review Pipeline**: AEOs inspect pending recommendations and click **Approve**, **Modify**, or **Reject** with custom agronomic field notes.
- **Broadcast Advisory Composer**: Publish emergency localized weather and crop advisories.
- **Farmer Query Desk**: Review and resolve incoming farmer pest queries.

### 10. Admin Console & Macro Analytics
- Platform oversight (total farmers, AEOs, villages, cultivated acres, monitored mandis, schemes).
- Village-level agricultural registry and historical seasonal trends.
- Real-time mandi spot price simulator tool.

### 11. Multilingual Support
- Built-in instant switching between **English**, **Hindi (हिंदी)**, and **Telugu (తెలుగు)** across all views and navigation.

---

## 4. Tech Stack

- **Backend**: Python 3.14, FastAPI, Pydantic v2, Uvicorn, Jinja2, Requests, Starlette
- **Data Persistence**: In-Memory & Seeded SQLite Repository (`data/seed_data.json`)
- **Frontend**: HTML5, Tailwind CSS, Chart.js, Lucide Icons, Web Speech API (Speech Recognition & Speech Synthesis)
- **Testing**: Pytest, HTTPX

---

## 5. Demo Roles & Quick Access Credentials

No password barriers required during the hackathon. Use the **Quick Role Switcher** in the top navigation bar to test all perspectives:

| Role | Name / Title | Area / Jurisdiction | Features Demonstrated |
|---|---|---|---|
| **Farmer 1** | Ramesh Patel | Geesugonda, Warangal Rural (TS) | 3.5 ac, Red Sandy Loam, Borewell with Drip, Cotton |
| **Farmer 2** | Venkat Rao | Tenali Rural, Guntur (AP) | 5.0 ac, Alluvial, Canal Irrigated, Chilli |
| **Farmer 3** | Ananya Patil | Barshi Rural, Solapur (MH) | 2.5 ac, Medium Black, Rainfed, Bengal Gram |
| **AEO** | Officer K. Surekha | Warangal Rural Circle | Recommendation Review Queue, Broadcast Advisories, Query Desk |
| **Admin** | Super Admin | National Directorate | Macro Analytics, Village Registry, Live Spot Price Update |

---

## 6. Setup & Execution Instructions

### Prerequisites
- Python 3.10+ (Tested on Python 3.14)
- Pip

### Installation
```bash
# Clone or navigate to the repository
cd kisan_credit

# Install dependencies
pip install -r requirements.txt
```

### Running the Application
```bash
# Start the FastAPI web application
python run.py
```
Open your browser and navigate to:
**`http://127.0.0.1:8000`**

### Running Automated Verification Tests
```bash
pytest tests/test_api.py -v
```

---

## 7. Future Enhancements

1. **Satellite Multispectral Integration**: Incorporate Sentinel-2 NDVI vegetative index feeds for field-level moisture and chlorophyll estimation.
2. **e-NAM Mandi Integration**: Connect directly with Government of India e-NAM API endpoints for automated live auction updates.
3. **WhatsApp & IVR Voice Bot**: Deploy the Kisan AI Advisor over WhatsApp Business API and automated IVR phone lines for feature-phone rural farmers.
4. **FPO Aggregation Layer**: Enable Farmer Producer Organizations to pool smallholder output for bulk freight negotiation.
