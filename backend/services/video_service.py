"""
Video detection pipeline:
  UPLOAD → FRAME EXTRACTION → FACE DETECT (per frame) → RESNET50 FEATURES → BiLSTM PREDICT → RESPONSE
"""

import io
import os
import cv2
import time
import uuid
import base64
import logging
import tempfile
from typing import Optional

import numpy as np
from PIL import Image

from config import settings
from models.video_model import VideoModelWrapper
from services.face_detection import detect_and_crop_face

logger = logging.getLogger(__name__)

IMG_SIZE       = settings.VIDEO_FRAME_SIZE
MAX_FRAMES     = settings.MAX_VIDEO_FRAMES


def _frame_to_base64(frame: np.ndarray) -> str:
    """Convert (H, W, 3) uint8 RGB numpy array to base64 PNG string."""
    pil = Image.fromarray(frame).resize((112, 112))
    buf = io.BytesIO()
    pil.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


def extract_frames(video_path: str, max_frames: int = MAX_FRAMES) -> list[np.ndarray]:
    """
    Uniformly sample up to `max_frames` frames from the video.
    Returns list of (H, W, 3) uint8 RGB arrays.
    """
    cap = cv2.VideoCapture(video_path)
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps   = cap.get(cv2.CAP_PROP_FPS) or 25

    indices = np.linspace(0, total - 1, min(max_frames, total), dtype=int)

    frames = []
    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ret, frame = cap.read()
        if not ret:
            continue
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        frames.append(frame_rgb)

    cap.release()
    logger.info(f"Extracted {len(frames)} frames from video (total={total}, fps={fps:.1f})")
    return frames


def run_video_pipeline(
    raw_bytes: bytes,
    filename: str,
    video_model: VideoModelWrapper,
) -> dict:
    """
    Full video inference pipeline.
    """
    steps   = []
    t_start = time.time()

    # ── STEP 1 : save temp file ───────────────────────────────────────────────
    ext = os.path.splitext(filename)[-1] or ".mp4"
    with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
        tmp.write(raw_bytes)
        tmp_path = tmp.name

    try:
        steps.append({
            "step":    1,
            "name":    "File Received",
            "status":  "ok",
            "details": {"filename": filename, "size_mb": round(len(raw_bytes) / 1e6, 2)},
        })

        # ── STEP 2 : frame extraction ─────────────────────────────────────────
        frames_raw = extract_frames(tmp_path)
        if not frames_raw:
            return _error_response("No frames could be extracted from the video.", steps, t_start)

        # Build per-frame preview thumbnails (base64)
        previews = [_frame_to_base64(f) for f in frames_raw[:8]]
        steps.append({
            "step":    2,
            "name":    "Frame Extraction",
            "status":  "ok",
            "details": {"frames_extracted": len(frames_raw), "max_frames": MAX_FRAMES},
            "previews": previews,
        })

        # ── STEP 3 : face detection per frame ────────────────────────────────
        face_results = []
        face_frames  = []
        face_detected_count = 0

        for frame in frames_raw:
            crop, info = detect_and_crop_face(frame)
            # Resize to ResNet50 input size
            resized = cv2.resize(crop, (IMG_SIZE, IMG_SIZE))
            face_frames.append(resized)
            face_results.append({
                "detected": info is not None,
                "confidence": info["confidence"] if info else None,
            })
            if info:
                face_detected_count += 1

        face_previews = [_frame_to_base64(f) for f in face_frames[:8]]
        steps.append({
            "step":    3,
            "name":    "Face Detection",
            "status":  "ok",
            "details": {
                "faces_detected": face_detected_count,
                "total_frames":   len(frames_raw),
                "detection_rate": round(face_detected_count / len(frames_raw), 3),
            },
            "previews": face_previews,
        })

        # ── STEP 4 : ResNet50 feature extraction ──────────────────────────────
        face_array = np.array(face_frames, dtype=np.uint8)   # (N, 224, 224, 3)
        features   = video_model.extract_frame_features(face_array)

        steps.append({
            "step":    4,
            "name":    "ResNet50 Feature Extraction",
            "status":  "ok",
            "details": {
                "frames_processed":  len(face_frames),
                "feature_dim":       features.shape[1] if len(features) else 0,
                "feature_shape":     list(features.shape),
            },
        })

        # ── STEP 5 : BiLSTM inference ─────────────────────────────────────────
        result = video_model.predict(face_array)
        prob   = result["probability"]
        label  = result["label"]
        conf   = prob if prob >= 0.5 else 1.0 - prob

        # Per-frame predictions (using feature norms as a proxy proxy signal)
        frame_norms = np.linalg.norm(features, axis=1)
        norm_min, norm_max = frame_norms.min(), frame_norms.max()
        frame_scores = (
            (frame_norms - norm_min) / (norm_max - norm_min + 1e-8)
        ).tolist()

        steps.append({
            "step":    5,
            "name":    "BiLSTM Sequence Prediction",
            "status":  "ok",
            "details": {
                "probability":   round(prob, 4),
                "label":         label,
                "confidence":    round(conf, 4),
                "frames_used":   result["frames_used"],
                "frame_scores":  [round(s, 4) for s in frame_scores],
            },
        })

    finally:
        os.unlink(tmp_path)

    elapsed = round(time.time() - t_start, 3)

    return {
        "ok":              True,
        "input_type":      "video",
        "label":           label,
        "probability":     round(prob, 4),
        "confidence":      round(conf, 4),
        "frames_analysed": len(frames_raw),
        "face_detection":  {
            "detected_count": face_detected_count,
            "total_frames":   len(frames_raw),
        },
        "frame_scores":    [round(s, 4) for s in frame_scores],
        "frame_previews":  face_previews,
        "steps":           steps,
        "elapsed_s":       elapsed,
    }


def _error_response(msg: str, steps: list, t_start: float) -> dict:
    return {
        "ok":         False,
        "error":      msg,
        "steps":      steps,
        "elapsed_s":  round(time.time() - t_start, 3),
    }
