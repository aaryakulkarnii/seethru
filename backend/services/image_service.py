"""
Image detection pipeline:
  UPLOAD → PREPROCESS → FACE DETECT → CNN PREDICT → GRAD-CAM → RESPONSE
"""

import io
import logging
import time
import base64
from typing import Optional

import numpy as np
import torch
import torchvision.transforms as T
from PIL import Image

from config import settings
from models.cnn_model import CNNModel
from services.face_detection import detect_and_crop_face
from services.gradcam import generate_and_save_heatmap

logger = logging.getLogger(__name__)

# ── Preprocessing transform (matches training) ────────────────────────────────
_transform = T.Compose([
    T.ToTensor(),
    T.Resize((settings.IMAGE_SIZE, settings.IMAGE_SIZE), antialias=True),
])


def _pil_to_base64(img: Image.Image, fmt: str = "PNG") -> str:
    buf = io.BytesIO()
    img.save(buf, format=fmt)
    return base64.b64encode(buf.getvalue()).decode()


def run_image_pipeline(
    raw_bytes: bytes,
    model: CNNModel,
    device: torch.device,
) -> dict:
    """
    Full image inference pipeline.

    Returns structured dict with step-by-step outputs.
    """
    steps   = []
    t_start = time.time()

    # ── STEP 1 : decode ───────────────────────────────────────────────────────
    try:
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        np_img  = np.array(pil_img)
        steps.append({
            "step":    1,
            "name":    "File Decoded",
            "status":  "ok",
            "details": {"width": pil_img.width, "height": pil_img.height, "mode": pil_img.mode},
            "preview": _pil_to_base64(pil_img.resize((128, 128))),
        })
    except Exception as e:
        return _error_response(f"Could not decode image: {e}", steps, t_start)

    # ── STEP 2 : face detection ───────────────────────────────────────────────
    face_crop_np, face_info = detect_and_crop_face(np_img)
    face_detected = face_info is not None
    face_pil = Image.fromarray(face_crop_np)

    steps.append({
        "step":    2,
        "name":    "Face Detection",
        "status":  "ok" if face_detected else "warn",
        "details": face_info if face_detected else {"message": "No face detected — using full image"},
        "preview": _pil_to_base64(face_pil.resize((128, 128))),
    })

    # ── STEP 3 : preprocess ───────────────────────────────────────────────────
    try:
        tensor = _transform(face_pil).unsqueeze(0).to(device)   # (1, 3, 64, 64)
        steps.append({
            "step":    3,
            "name":    "Preprocessing",
            "status":  "ok",
            "details": {
                "tensor_shape": list(tensor.shape),
                "resize":       f"{settings.IMAGE_SIZE}×{settings.IMAGE_SIZE}",
                "normalised":   True,
            },
        })
    except Exception as e:
        return _error_response(f"Preprocessing failed: {e}", steps, t_start)

    # ── STEP 4 : CNN inference ────────────────────────────────────────────────
    try:
        model.eval()
        with torch.no_grad():
            prob = float(model(tensor).item())
        label      = "REAL" if prob >= 0.5 else "FAKE"
        confidence = prob if prob >= 0.5 else 1.0 - prob

        steps.append({
            "step":    4,
            "name":    "CNN Prediction",
            "status":  "ok",
            "details": {
                "raw_probability": round(prob, 4),
                "label":           label,
                "confidence":      round(confidence, 4),
            },
        })
    except Exception as e:
        return _error_response(f"Model inference failed: {e}", steps, t_start)

    # ── STEP 5 : Grad-CAM ─────────────────────────────────────────────────────
    try:
        # Re-run with gradients enabled
        grad_tensor = _transform(face_pil).unsqueeze(0).to(device)
        gradcam_result = generate_and_save_heatmap(
            model       = model,
            input_tensor = grad_tensor,
            original_image = face_crop_np,
        )
        steps.append({
            "step":    5,
            "name":    "Grad-CAM Explainability",
            "status":  "ok" if gradcam_result.get("overlay_url") else "warn",
            "details": {
                "heatmap_url": gradcam_result.get("heatmap_url"),
                "overlay_url":  gradcam_result.get("overlay_url"),
            },
        })
    except Exception as e:
        logger.warning(f"Grad-CAM failed (non-fatal): {e}")
        gradcam_result = {}
        steps.append({"step": 5, "name": "Grad-CAM Explainability", "status": "error",
                       "details": {"error": str(e)}})

    elapsed = round(time.time() - t_start, 3)

    return {
        "ok":            True,
        "input_type":    "image",
        "label":         label,
        "probability":   round(prob, 4),
        "confidence":    round(confidence, 4),
        "face_detected": face_detected,
        "face_info":     face_info,
        "gradcam":       gradcam_result,
        "steps":         steps,
        "elapsed_s":     elapsed,
    }


def _error_response(msg: str, steps: list, t_start: float) -> dict:
    return {
        "ok":         False,
        "error":      msg,
        "steps":      steps,
        "elapsed_s":  round(time.time() - t_start, 3),
    }
