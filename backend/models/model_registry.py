"""
ModelRegistry — singleton that loads both models once at FastAPI startup.
Access via  request.app.state.model_registry
"""

import logging
import torch

from config import settings
from models.cnn_model import CNNModel
from models.video_model import VideoModelWrapper

logger = logging.getLogger(__name__)


class ModelRegistry:
    def __init__(self):
        self.cnn_model:   CNNModel          | None = None
        self.video_model: VideoModelWrapper | None = None
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    # ── Load ──────────────────────────────────────────────────────────────────
    def load_all(self):
        self._load_cnn()
        self._load_video()

    def _load_cnn(self):
        logger.info("Loading PyTorch CNN model …")
        self.cnn_model = CNNModel().to(self.device)
        self.cnn_model.eval()

        import os
        weights_path = settings.CNN_WEIGHTS_PATH
        if os.path.exists(weights_path):
            try:
                state = torch.load(weights_path, map_location=self.device)
                self.cnn_model.load_state_dict(state)
                logger.info(f"CNN weights loaded from {weights_path}")
            except Exception as e:
                logger.warning(f"Failed to load CNN weights: {e} — running with random weights.")
        else:
            logger.warning(f"CNN weights not found at {weights_path} — running with random weights.")

    def _load_video(self):
        logger.info("Loading TensorFlow video model …")
        wrapper = VideoModelWrapper()
        wrapper.build()
        wrapper.load_weights(settings.VIDEO_WEIGHTS_PATH)
        self.video_model = wrapper

    # ── Unload ─────────────────────────────────────────────────────────────────
    def unload_all(self):
        self.cnn_model   = None
        self.video_model = None
        logger.info("Models unloaded.")
