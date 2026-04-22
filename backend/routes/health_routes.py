"""GET /health — liveness + model status."""

from fastapi import APIRouter, Request

router = APIRouter()


@router.get("")
async def health(request: Request):
    registry = getattr(request.app.state, "model_registry", None)
    return {
        "status": "ok",
        "models": {
            "cnn_loaded":   registry.cnn_model   is not None if registry else False,
            "video_loaded": registry.video_model is not None if registry else False,
        },
    }
