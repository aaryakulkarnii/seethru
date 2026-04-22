"""
Grad-CAM explainability for the PyTorch CNNModel.
Generates a heatmap showing which image regions influenced the prediction.
Saves the overlay as a PNG in the static/ directory and returns its URL path.
"""

import os
import uuid
import logging
import numpy as np
import cv2
import torch
import torch.nn.functional as F
from PIL import Image

from config import settings

logger = logging.getLogger(__name__)


class GradCAM:
    """
    Grad-CAM for any CNN.  Target layer must be a Conv2d.

    Usage:
        cam = GradCAM(model, target_layer=model.conv11)
        heatmap = cam.generate(input_tensor)   # (H, W) numpy float32 in [0,1]
    """

    def __init__(self, model: torch.nn.Module, target_layer: torch.nn.Module):
        self.model        = model
        self.target_layer = target_layer
        self._gradients   = None
        self._activations = None
        self._hooks: list = []
        self._register_hooks()

    def _register_hooks(self):
        def forward_hook(_, __, output):
            self._activations = output.detach()

        def backward_hook(_, __, grad_output):
            self._gradients = grad_output[0].detach()

        self._hooks.append(self.target_layer.register_forward_hook(forward_hook))
        self._hooks.append(self.target_layer.register_full_backward_hook(backward_hook))

    def remove_hooks(self):
        for h in self._hooks:
            h.remove()
        self._hooks.clear()

    def generate(self, input_tensor: torch.Tensor) -> np.ndarray:
        """
        Args:
            input_tensor: (1, C, H, W) on the same device as the model

        Returns:
            heatmap: (H, W) float32 in [0, 1]
        """
        self.model.eval()
        input_tensor = input_tensor.requires_grad_(True)

        output = self.model(input_tensor)       # (1, 1)
        self.model.zero_grad()
        output.backward(torch.ones_like(output))

        grads  = self._gradients   # (1, C, h, w)
        acts   = self._activations  # (1, C, h, w)

        weights = grads.mean(dim=(2, 3), keepdim=True)   # (1, C, 1, 1)
        cam     = (weights * acts).sum(dim=1, keepdim=True)   # (1, 1, h, w)
        cam     = F.relu(cam)

        cam = cam.squeeze().cpu().numpy()                # (h, w)
        cam = (cam - cam.min()) / (cam.max() - cam.min() + 1e-8)
        return cam.astype(np.float32)


def generate_and_save_heatmap(
    model: torch.nn.Module,
    input_tensor: torch.Tensor,
    original_image: np.ndarray,
    filename_prefix: str = "gradcam",
) -> dict:
    """
    Full Grad-CAM pipeline:
      1. Generate CAM heatmap
      2. Resize to original image dimensions
      3. Overlay as colour map on the original image
      4. Save to static/ directory
      5. Return URL paths + raw heatmap array

    Args:
        model          : CNNModel (eval mode)
        input_tensor   : (1, 3, 64, 64) preprocessed tensor
        original_image : (H, W, 3) uint8 RGB for overlay
        filename_prefix: prefix for saved filenames

    Returns:
        {
          "heatmap_url"  : "/static/<uuid>_heatmap.png",
          "overlay_url"  : "/static/<uuid>_overlay.png",
          "raw_heatmap"  : list[list[float]],   # (H, W) resized heatmap
        }
    """
    try:
        target_layer = model.conv11
        cam_gen      = GradCAM(model, target_layer)
        raw_cam      = cam_gen.generate(input_tensor)      # (small_h, small_w)
        cam_gen.remove_hooks()

        H, W = original_image.shape[:2]
        cam_resized = cv2.resize(raw_cam, (W, H))         # (H, W)

        # Colour map
        heatmap_uint8 = np.uint8(255 * cam_resized)
        heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)  # BGR
        heatmap_color = cv2.cvtColor(heatmap_color, cv2.COLOR_BGR2RGB)

        # Overlay
        overlay = (0.5 * original_image.astype(np.float32) +
                   0.5 * heatmap_color.astype(np.float32))
        overlay = np.clip(overlay, 0, 255).astype(np.uint8)

        uid = uuid.uuid4().hex[:8]
        os.makedirs(settings.STATIC_DIR, exist_ok=True)

        heatmap_path = os.path.join(settings.STATIC_DIR, f"{uid}_heatmap.png")
        overlay_path  = os.path.join(settings.STATIC_DIR, f"{uid}_overlay.png")

        Image.fromarray(heatmap_color).save(heatmap_path)
        Image.fromarray(overlay).save(overlay_path)

        return {
            "heatmap_url": f"/static/{uid}_heatmap.png",
            "overlay_url":  f"/static/{uid}_overlay.png",
            "raw_heatmap":  cam_resized.tolist(),
        }

    except Exception as e:
        logger.error(f"Grad-CAM generation failed: {e}")
        return {
            "heatmap_url": None,
            "overlay_url":  None,
            "raw_heatmap":  None,
            "error":        str(e),
        }
