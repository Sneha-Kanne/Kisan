from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from pathlib import Path

from app.config import APP_TITLE, APP_VERSION
from app.routers import (
    auth, farmers, recommendations, simulation,
    markets, inputs, crop_health, schemes,
    advisor, aeo, admin
)

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title=APP_TITLE,
    version=APP_VERSION,
    description="AI-Powered localized agricultural decision-support ecosystem connecting Farmers, AEOs, Mandis, and Government Schemes."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static and templates
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

# Include API routers
app.include_router(auth.router)
app.include_router(farmers.router)
app.include_router(recommendations.router)
app.include_router(simulation.router)
app.include_router(markets.router)
app.include_router(inputs.router)
app.include_router(crop_health.router)
app.include_router(schemes.router)
app.include_router(advisor.router)
app.include_router(aeo.router)
app.include_router(admin.router)

@app.get("/", response_class=HTMLResponse)
async def serve_home(request: Request):
    """Serves the primary Kisan Credit single-page web portal."""
    return templates.TemplateResponse(request=request, name="index.html", context={"title": APP_TITLE})

@app.get("/health")
def health_check():
    return {
        "status": "online",
        "app": APP_TITLE,
        "version": APP_VERSION,
        "mode": "Demonstration Prototype (Hackathon Ready)"
    }
