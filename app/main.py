from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from pathlib import Path
from typing import AsyncIterator
from dotenv import load_dotenv

load_dotenv()

from app.config import APP_TITLE, APP_VERSION
from app.database import init_db
from app.routers import (
    auth, farmers, recommendations, simulation, analytics, sales,
    markets, inputs, crop_health, schemes,
    advisor, aeo, admin, weather, lifecycle, schemes_eligibility, satellite
)

BASE_DIR = Path(__file__).resolve().parent

@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    try:
        init_db()
    except Exception as exc:
        print(f"Database initialization unavailable: {exc}")
    yield

app = FastAPI(
    title=APP_TITLE,
    version=APP_VERSION,
    description="A multilingual platform for agricultural decision support, farm management, and market information.",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))

app.include_router(analytics.router)
app.include_router(sales.router)
app.include_router(auth.router)
app.include_router(farmers.router)
app.include_router(recommendations.router)
app.include_router(simulation.router)
app.include_router(markets.router)
app.include_router(inputs.router)
app.include_router(crop_health.router)
app.include_router(schemes.router)
app.include_router(schemes_eligibility.router)
app.include_router(advisor.router)
app.include_router(aeo.router)
app.include_router(admin.router)
app.include_router(weather.router)  # <-- ADDED this line
app.include_router(lifecycle.router)
app.include_router(satellite.router)

@app.get("/", response_class=HTMLResponse)
async def serve_home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html", context={"title": APP_TITLE})

@app.get("/health")
def health_check():
    return {
        "status": "online",
        "app": APP_TITLE,
        "version": APP_VERSION,
        "mode": "Weather and mandi data services available"
    }