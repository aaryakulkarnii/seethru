"""
POST /detect/image

Accepts a multipart image file, runs the image pipeline, returns JSON.
"""

import logging
from fastapi import APIRouter, UploadFile, File, HTTPException, Request
from fastapi.responses import JSONResponse

from config import settings
from services.image_service import run_image_pipeline

logger = logging.getLogger(__name__)

router = APIRouter()

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/bmp"}
MAX_BYTES = settings.MAX_IMAGE_SIZE_MB * 1_000_000


@router.post("/image")
async def detect_image(request: Request, file: UploadFile = File(...)):
    # ── Validate ──────────────────────────────────────────────────────────────
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported image type: {file.content_type}. "
                   f"Accepted: {', '.join(ALLOWED_IMAGE_TYPES)}",
        )

    raw = await file.read()
    if len(raw) > MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Image too large. Max size: {settings.MAX_IMAGE_SIZE_MB} MB.",
        )

    # ── Get models from app state ─────────────────────────────────────────────
    registry = request.app.state.model_registry
    model    = registry.cnn_model
    device   = registry.device

    # ── Run pipeline ──────────────────────────────────────────────────────────
    logger.info(f"Running image pipeline for: {file.filename} ({len(raw)} bytes)")
    result = run_image_pipeline(raw, model, device)

    if not result.get("ok"):
        raise HTTPException(status_code=422, detail=result.get("error", "Pipeline failed"))

    return JSONResponse(content=result)
