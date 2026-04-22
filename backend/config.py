"""
Central configuration — reads from environment / .env file.
"""

import os
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    # ── Server ────────────────────────────────────────────────────────────────
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    ALLOWED_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    # ── Model weights paths (relative to backend/) ────────────────────────────
    CNN_WEIGHTS_PATH: str = "weights/deep_cnn_model_weights.pth"
    VIDEO_WEIGHTS_PATH: str = "weights/my_model.keras"

    # ── Processing limits ──────────────────────────────────────────────────────
    MAX_IMAGE_SIZE_MB: int = 10
    MAX_VIDEO_SIZE_MB: int = 100
    MAX_VIDEO_FRAMES: int = 30          # frames sampled per video
    IMAGE_SIZE: int = 64                # CNN input size
    VIDEO_FRAME_SIZE: int = 224         # ResNet50 input size
    FEATURE_DIM: int = 2048             # ResNet50 output features

    # ── Grad-CAM ───────────────────────────────────────────────────────────────
    GRADCAM_LAYER: str = "conv11"       # last conv layer in CNNModel
    STATIC_DIR: str = "static"

    # ── Supabase (optional) ────────────────────────────────────────────────────
    SUPABASE_URL: str = ""
    SUPABASE_KEY: str = ""

    class Config:
        env_file = ".env"


settings = Settings()
