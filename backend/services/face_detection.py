"""
Face detection using MTCNN.
Returns cropped face regions for both images and video frames.
"""

import logging
import numpy as np
from typing import Optional

logger = logging.getLogger(__name__)

try:
    from mtcnn import MTCNN
    _detector = MTCNN()
    MTCNN_AVAILABLE = True
    logger.info("MTCNN loaded successfully.")
except Exception as e:
    MTCNN_AVAILABLE = False
    _detector = None
    logger.warning(f"MTCNN not available: {e}. Face detection will return full image.")


def detect_and_crop_face(
    frame: np.ndarray,
    margin: float = 0.2,
) -> tuple[np.ndarray, dict | None]:
    """
    Detect the largest face in `frame` and return the cropped region.

    Args:
        frame   : (H, W, 3) uint8 RGB image
        margin  : fractional padding around detected box

    Returns:
        (cropped_face, face_info)
        cropped_face: (H', W', 3) uint8 — face crop, or original frame if none found
        face_info   : dict with 'box', 'confidence', 'keypoints' or None
    """
    if not MTCNN_AVAILABLE or _detector is None:
        return frame, None

    try:
        results = _detector.detect_faces(frame)
    except Exception as e:
        logger.error(f"MTCNN detection error: {e}")
        return frame, None

    if not results:
        return frame, None

    # Pick the face with highest confidence
    best = max(results, key=lambda r: r["confidence"])
    x, y, w, h = best["box"]
    x, y = max(0, x), max(0, y)

    # Add margin
    H, W = frame.shape[:2]
    mx = int(w * margin)
    my = int(h * margin)
    x1 = max(0, x - mx)
    y1 = max(0, y - my)
    x2 = min(W, x + w + mx)
    y2 = min(H, y + h + my)

    face_crop = frame[y1:y2, x1:x2]

    face_info = {
        "box":        [x1, y1, x2 - x1, y2 - y1],
        "confidence": round(float(best["confidence"]), 4),
        "keypoints":  best.get("keypoints", {}),
    }

    return face_crop, face_info


def detect_faces_in_frames(
    frames: list[np.ndarray],
) -> list[tuple[np.ndarray, dict | None]]:
    """
    Apply face detection to each frame in a video sequence.

    Returns list of (cropped_frame, face_info) pairs.
    Frames where no face is detected retain the full frame.
    """
    results = []
    detected_count = 0

    for frame in frames:
        crop, info = detect_and_crop_face(frame)
        results.append((crop, info))
        if info is not None:
            detected_count += 1

    logger.info(f"Face detection: {detected_count}/{len(frames)} frames had faces detected.")
    return results
