"""
POST /detect/video

Accepts a multipart video file, runs the video pipeline, returns JSON.
"""

import logging
from fastapi import APIRouter, UploadFile, File, HTTPException, Request
from fastapi.responses import JSONResponse

from config import settings
from services.video_service import run_video_pipeline

logger = logging.getLogger(__name__)

router = APIRouter()

ALLOWED_VIDEO_TYPES = {"video/mp4", "video/avi", "video/quicktime", "video/x-matroska",
                       "video/webm", "video/x-msvideo"}
MAX_BYTES = settings.MAX_VIDEO_SIZE_MB * 1_000_000


@router.post("/video")
async def detect_video(request: Request, file: UploadFile = File(...)):
    # ── Validate ──────────────────────────────────────────────────────────────
    content_type = file.content_type or ""
    if content_type not in ALLOWED_VIDEO_TYPES:
        # also accept generic octet-stream with video extension
        if not (content_type == "application/octet-stream" and
                file.filename and file.filename.lower().endswith(
                    (".mp4", ".avi", ".mov", ".mkv", ".webm"))):
            raise HTTPException(
                status_code=415,
                detail=f"Unsupported video type: {content_type}. "
                       f"Accepted: mp4, avi, mov, mkv, webm",
            )

    raw = await file.read()
    if len(raw) > MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Video too large. Max size: {settings.MAX_VIDEO_SIZE_MB} MB.",
        )

    # ── Get models ────────────────────────────────────────────────────────────
    registry    = request.app.state.model_registry
    video_model = registry.video_model

    # ── Run pipeline ──────────────────────────────────────────────────────────
    logger.info(f"Running video pipeline for: {file.filename} ({len(raw)/1e6:.1f} MB)")
    result = run_video_pipeline(raw, file.filename or "upload.mp4", video_model)

    if not result.get("ok"):
        raise HTTPException(status_code=422, detail=result.get("error", "Pipeline failed"))

    return JSONResponse(content=result)
