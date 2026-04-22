"""
DeepFake Detector — FastAPI Backend
Entry point: loads both PyTorch (image CNN) and TensorFlow (video LSTM) models once at startup,
then exposes them via /detect/image and /detect/video endpoints.
"""

import os
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config import settings
from routes.image_routes import router as image_router
from routes.video_routes import router as video_router
from routes.health_routes import router as health_router
from models.model_registry import ModelRegistry

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load models once at startup; release on shutdown."""
    logger.info("=== DeepFake Detector starting up ===")
    registry = ModelRegistry()
    registry.load_all()
    app.state.model_registry = registry
    logger.info("=== All models loaded successfully ===")
    yield
    logger.info("=== DeepFake Detector shutting down ===")
    registry.unload_all()


app = FastAPI(
    title="DeepFake Detector API",
    description="Unified image + video deepfake detection pipeline with Grad-CAM explainability",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Static files (Grad-CAM heatmaps served here) ──────────────────────────────
os.makedirs("static", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(health_router, prefix="/health", tags=["health"])
app.include_router(image_router, prefix="/detect", tags=["image"])
app.include_router(video_router, prefix="/detect", tags=["video"])


@app.get("/")
async def root():
    return {
        "service": "DeepFake Detector API",
        "version": "1.0.0",
        "endpoints": {
            "image": "POST /detect/image",
            "video": "POST /detect/video",
            "health": "GET /health",
            "docs":  "GET /docs",
        },
    }
