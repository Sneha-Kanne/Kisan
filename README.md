# Kisan - Agricultural Decision Support & Market Intelligence

Kisan is a multilingual web application for agricultural decision support, farm management, market intelligence, and coordination between farmers, Agricultural Extension Officers (AEOs), and platform administrators. It is implemented as a FastAPI backend with a browser-based single-page frontend.

## 1. What the application provides

- Progressive farmer onboarding and profile retrieval.
- Explainable crop recommendations with a 9-factor score breakdown.
- Side-by-side farm decision simulation under price, yield, investment, and land-area changes.
- Market arbitrage analysis for selecting a mandi based on spot price and transport cost.
- Input availability and shortage alerts.
- Crop health risk scoring and demo disease presets.
- Government scheme directory and basic eligibility checks.
- A Kisan AI advisor with English, Hindi, and Telugu support.
- An AEO portal for recommendation review, advisories, and farmer queries.
- An admin portal with platform metrics and village registry data.
- Weather forecasts and alerts.
- Crop lifecycle, farming calendar, and harvest record tracking.
- Financial analytics, sales history, and buyer listings.
- Satellite NDVI vegetation monitoring using simulated data.
- A workspace portal chooser for Farmer, AEO, and Admin roles, with a switch-workspace control.
- Scheme eligibility checks.

## 2. Technology stack

- Backend: Python, FastAPI, Pydantic v2, Uvicorn, SQLAlchemy, Jinja2, Requests.
- Frontend: HTML5, plain JavaScript, Tailwind CSS (CDN), Chart.js, Web Speech API (speech recognition and synthesis). There is no TypeScript build step.
- Persistence: SQLAlchemy database configured through `DATABASE_URL` for farmer records. The default is a local SQLite database (`sqlite:///./kisan.db`); PostgreSQL can be selected with a PostgreSQL connection URL. In-memory data structures loaded from `data/seed_data.json` provide crops, mandis, inputs, schemes, villages, users, advisories, queries, trends, and other runtime records.
- Testing: Pytest and FastAPI TestClient.

## 3. Data and external services

- `data/seed_data.json` contains 10 crops, 6 mandis, 8 input items, 8 government schemes, 4 disease presets, 6 villages in 6 states, 3 demo farmers, 3 AEOs, and 1 admin.
- Weather forecasts are requested from Open-Meteo without an API key. If the request fails, the weather endpoint returns fallback weather values.
- Mandi prices use the data.gov.in AGMARKNET API when `DATAGOV_API_KEY` and `MANDI_RESOURCE_ID` are configured. Otherwise the application uses seeded mandi data.
- The AI advisor uses Google Gemini when `GEMINI_API_KEY` is configured. Otherwise it uses the built-in rule-based advisor.
- Satellite NDVI values are simulated in the backend and are not derived from satellite imagery.
- Crop health scanning uses predefined demo presets and does not analyze uploaded images.

## 4. Project structure

```text
app/
  config.py
  database.py
  main.py
  engines/
  models/
  routers/
  static/
  templates/
data/
  seed_data.json
tests/
  test_api.py
```

## 5. Environment configuration

The application can start without a `.env` file; settings have defaults. A template is provided as `.env.example` for configuring an external database and optional integrations.

| Variable | Required to start? | Default / behavior |
|---|---|---|
| `DATABASE_URL` | No | `sqlite:///./kisan.db` (local SQLite). Set a PostgreSQL URL to use PostgreSQL. |
| `GEMINI_API_KEY` | No | The AI advisor uses its built-in rule-based fallback when unset. |
| `DATAGOV_API_KEY` | No | Mandi prices use seeded data when this or `MANDI_RESOURCE_ID` is unset. |
| `MANDI_RESOURCE_ID` | No | Used with `DATAGOV_API_KEY` for the data.gov.in AGMARKNET integration. |
| `SUPABASE_URL` | No | Present in settings and `.env.example`, but not used by the current application code. |
| `SUPABASE_ANON_KEY` | No | Present in settings and `.env.example`, but not used by the current application code. |
| `SECRET_KEY` | No | Present in settings and `.env.example`, but not used by the current application code. |
| `ENVIRONMENT` | No | `development` |
| `PORT` | No | `8000` |
| `HOST` | No | `127.0.0.1` when starting with `python run.py`. |

To configure optional integrations or choose a different database, copy the template and set the variables you need:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

## 6. Setup and execution

### Prerequisites

- Python 3.10 or newer. The repository was tested with Python 3.14.
- pip

### Install dependencies

Create and activate a virtual environment:

```bash
python -m venv .venv
```

macOS/Linux:

```bash
. .venv/bin/activate
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the Python dependencies:

```bash
python -m pip install -r requirements.txt
```

### Run the application

```bash
python run.py
```

Then open:

```text
http://127.0.0.1:8000
```

`run.py` reads `HOST` (default `127.0.0.1`) and `PORT` (default `8000`) from the environment and enables Uvicorn reload for development.

### Run with Docker

```bash
docker compose up --build
```

The container serves the application on port `8000`.

### Run tests

```bash
python -m pytest -q
```

`pytest.ini` adds the repository root to the import path, so `pytest -q` also
works when the `pytest` launcher is used directly.

The frontend is plain JavaScript and is served directly; no npm install or
TypeScript compiler (`tsc`) is required. To check JavaScript syntax with Node.js
in Windows PowerShell:

```powershell
Get-ChildItem app\static\js\*.js | ForEach-Object { node --check $_.FullName }
```

**Verification in this workspace:**

- `pytest -q` and `python -m pytest -q`: 16 passed.
- `python -m compileall -q app api run.py`: passed.
- `node --check` on all 5 frontend JavaScript files: passed.
- `python -m pip check`: no broken requirements.
- `data/seed_data.json` parsed successfully.

These checks do not guarantee that every feature works perfectly. External integrations, production databases, deployment providers, and full browser interactions were not validated.

The farming calendar helper expects sowing dates in `YYYY-MM-DD` format and raises a `ValueError` for an invalid date instead of silently substituting the current date.

## 7. API overview

Base URL: `http://127.0.0.1:8000`

| Area | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `GET /api/auth/roles` |
| Farmers | `GET /api/farmers`, `GET /api/farmers/{farmer_id}`, `POST /api/farmers`, `PUT /api/farmers/{farmer_id}` |
| Recommendations | `GET /api/recommendations/meta/weights`, `GET /api/recommendations/{farmer_id}`, `POST /api/recommendations/evaluate` |
| Simulation | `POST /api/simulation/simulate` |
| Markets | `GET /api/markets/live-prices`, `GET /api/markets/arbitrage` |
| Inputs | `GET /api/inputs` |
| Crop health | `GET /api/crop-health/risk/{farmer_id}`, `GET /api/crop-health/presets`, `POST /api/crop-health/scan` |
| Schemes | `GET /api/schemes`, `GET /api/schemes-eligibility/check/{farmer_id}` |
| Advisor | `POST /api/advisor/chat` |
| AEO | `GET /api/aeo/{aeo_id}/dashboard`, `GET /api/aeo/{aeo_id}/recommendations-queue`, `POST /api/aeo/review`, `POST /api/aeo/advisories`, `GET /api/aeo/advisories`, `POST /api/aeo/resolve-query` |
| Admin | `GET /api/admin/metrics`, `GET /api/admin/villages`, `POST /api/admin/market-price-update` |
| Weather | `GET /api/weather/current/{farmer_id}` |
| Lifecycle | `GET /api/lifecycle/calendar/{farmer_id}`, `GET /api/lifecycle/tracker/{farmer_id}`, `POST /api/lifecycle/harvest`, `GET /api/lifecycle/harvest/{farmer_id}` |
| Sales and analytics | `POST /api/sales/record`, `GET /api/sales/history/{farmer_id}`, `GET /api/analytics/overview/{farmer_id}`, `GET /api/analytics/buyers` |
| Satellite | `GET /api/satellite/ndvi/{farmer_id}` |

Interactive API documentation is available at `/docs`.

## 8. Demo profiles

Authentication is not implemented. The frontend includes a role selector for reviewing workflows. Seeded sample records include:

| Role | Identifier | Area |
|---|---|---|
| Farmer | FARMER-001 | Geesugonda, Warangal Rural, Telangana |
| Farmer | FARMER-002 | Tenali Rural, Guntur, Andhra Pradesh |
| Farmer | FARMER-003 | Barshi Rural, Solapur, Maharashtra |
| AEO | AEO-001 | Warangal Rural circle |
| AEO | AEO-002 | Guntur circle |
| AEO | AEO-003 | Solapur circle |
| Admin | ADMIN-001 | Platform administration |

## 9. Persistence and runtime behavior

- Farmer records are stored in the SQLAlchemy database selected by `DATABASE_URL` and persist across restarts. By default this is the local SQLite file `kisan.db`; configure a PostgreSQL URL to use PostgreSQL.
- Demo farmers are seeded into the database automatically when the farmers table is empty.
- Crops, mandis, inputs, schemes, villages, users, advisories, reviews, farmer queries, sales records, buyers, harvest records, and trends are held in memory and are reset when the process restarts.
- Recommendation reviews, AEO advisories, farmer queries, sales, and harvest records are held in memory and are not persisted to the configured database in the current implementation.

## 10. Limitations

- No user authentication or authorization is implemented.
- Satellite NDVI data is simulated.
- Crop health scanning does not perform image analysis.
- Weather and mandi integrations depend on network access and optional API keys.
- The frontend uses Tailwind CSS from a CDN.
- The application is a decision-support tool and does not provide guaranteed agronomic or financial outcomes.
