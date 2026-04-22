"""
TensorFlow/Keras video model — ResNet50 feature extractor + BiLSTM classifier.
Mirrors the architecture in untitled14.py exactly.
"""

import logging
import numpy as np
from typing import Optional

logger = logging.getLogger(__name__)

# ── Lazy TF import so the backend doesn't crash if TF is not installed ─────────
try:
    import tensorflow as tf
    from tensorflow import keras
    from tensorflow.keras import layers
    TF_AVAILABLE = True
except ImportError:
    TF_AVAILABLE = False
    logger.warning("TensorFlow not found — video model will run in mock mode.")


MAX_SEQ_LENGTH = 30
NUM_FEATURES   = 2048  # ResNet50 output


def build_feature_extractor():
    """ResNet50 pre-trained on ImageNet — returns 2048-dim pooled features."""
    if not TF_AVAILABLE:
        return None

    base_model = keras.applications.ResNet50(
        weights="imagenet",
        include_top=False,
        pooling="avg",
        input_shape=(224, 224, 3),
    )
    inputs  = keras.Input((224, 224, 3))
    x       = keras.applications.resnet50.preprocess_input(inputs)
    outputs = base_model(x, training=False)
    return keras.Model(inputs, outputs, name="resnet50_extractor")


def build_sequence_model() -> Optional[object]:
    """Bidirectional LSTM classifier on top of ResNet50 features."""
    if not TF_AVAILABLE:
        return None

    frame_input = layers.Input((MAX_SEQ_LENGTH, NUM_FEATURES), name="frame_input")
    mask_input  = layers.Input((MAX_SEQ_LENGTH,), dtype="bool", name="mask_input")

    x = layers.Bidirectional(layers.LSTM(128, return_sequences=True))(
        frame_input, mask=mask_input
    )
    x = layers.Bidirectional(layers.LSTM(64))(x)
    x = layers.Dropout(0.6)(x)
    x = layers.Dense(64, activation="relu")(x)
    output = layers.Dense(1, activation="sigmoid", name="prediction")(x)

    model = keras.Model([frame_input, mask_input], output, name="deepfake_video_classifier")
    model.compile(
        loss="binary_crossentropy",
        optimizer="adam",
        metrics=["accuracy"],
    )
    return model


class VideoModelWrapper:
    """
    Wraps both the feature extractor and sequence model for easy inference.

    Usage:
        wrapper = VideoModelWrapper()
        wrapper.load_weights("weights/my_model.keras")
        result = wrapper.predict(frames_array)   # (N_frames, 224, 224, 3)
    """

    def __init__(self):
        self.feature_extractor = None
        self.sequence_model    = None
        self.weights_loaded    = False

    def build(self):
        if not TF_AVAILABLE:
            logger.warning("TF unavailable — VideoModelWrapper running in stub mode.")
            return
        self.feature_extractor = build_feature_extractor()
        self.sequence_model    = build_sequence_model()
        logger.info("Video model architecture built.")

    def load_weights(self, path: str) -> bool:
        """Load saved Keras weights from path. Returns True on success."""
        if not TF_AVAILABLE:
            return False
        try:
            self.sequence_model = keras.models.load_model(path)
            self.weights_loaded = True
            logger.info(f"Video model weights loaded from {path}")
            return True
        except Exception as e:
            logger.warning(f"Could not load video weights from {path}: {e}")
            logger.warning("Video model will use random weights (for demo only).")
            return False

    def extract_frame_features(self, frames: np.ndarray) -> np.ndarray:
        """
        frames: (N, 224, 224, 3) uint8 or float32
        Returns: (N, 2048) feature vectors
        """
        if not TF_AVAILABLE or self.feature_extractor is None:
            return np.random.rand(len(frames), NUM_FEATURES).astype(np.float32)

        features = []
        for frame in frames:
            inp     = np.expand_dims(frame.astype(np.float32), 0)
            feat    = self.feature_extractor.predict(inp, verbose=0)
            features.append(feat[0])
        return np.array(features)

    def predict(self, frames: np.ndarray) -> dict:
        """
        Full inference pipeline for a sequence of frames.

        Returns dict with:
          - probability   : float  (1 = real, 0 = fake)
          - label         : str    ("REAL" | "FAKE")
          - frame_features: ndarray (N, 2048)
        """
        n = min(len(frames), MAX_SEQ_LENGTH)
        frame_features = self.extract_frame_features(frames[:n])

        # Pad to MAX_SEQ_LENGTH
        padded_features = np.zeros((1, MAX_SEQ_LENGTH, NUM_FEATURES), dtype=np.float32)
        padded_features[0, :n] = frame_features

        mask = np.zeros((1, MAX_SEQ_LENGTH), dtype=bool)
        mask[0, :n] = True

        if not TF_AVAILABLE or self.sequence_model is None:
            prob = float(np.random.rand())
        else:
            prob = float(self.sequence_model.predict(
                [padded_features, mask], verbose=0
            )[0][0])

        return {
            "probability":    prob,
            "label":          "REAL" if prob >= 0.5 else "FAKE",
            "frame_features": frame_features,
            "frames_used":    n,
        }
