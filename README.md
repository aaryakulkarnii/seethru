# NEXUS — DeepFake Detector

A full-stack AI system for detecting deepfakes in **images** and **videos**, combining a custom PyTorch CNN with a ResNet50 + Bidirectional LSTM pipeline, Grad-CAM explainability, and a cyberpunk React UI.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                            │
│   Drag-and-drop upload → Animated pipeline steps → Results dash     │
│   Cyberpunk UI · Framer Motion · Recharts · Tailwind CSS            │
└───────────────────────────┬─────────────────────────────────────────┘
                            │  HTTP multipart/form-data
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       BACKEND (FastAPI)                             │
│                                                                     │
│  POST /detect/image          POST /detect/video                     │
│  ┌─────────────────┐         ┌─────────────────────────────────┐   │
│  │ Image Pipeline  │         │ Video Pipeline                  │   │
│  │                 │         │                                 │   │
│  │ 1. Decode file  │         │ 1. Save temp file               │   │
│  │ 2. MTCNN detect │         │ 2. Extract frames (uniform)     │   │
│  │ 3. Resize 64x64 │         │ 3. MTCNN per-frame detection    │   │
│  │ 4. CNN forward  │         │ 4. ResNet50 feature extraction  │   │
│  │ 5. Grad-CAM     │         │ 5. BiLSTM sequence prediction   │   │
│  └─────────────────┘         └─────────────────────────────────┘   │
│                                                                     │
│  ModelRegistry (loaded once at startup)                             │
│  ├── CNNModel (PyTorch)      ← image detection                      │
│  └── VideoModelWrapper (TF)  ← ResNet50 extractor + BiLSTM          │
└─────────────────────────────────────────────────────────────────────┘
                            │  Optional
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  Supabase (free tier)                               │
│   detection_results table — stores label, confidence, timestamp     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
deepfake-detector/
├── backend/
│   ├── main.py                  # FastAPI app, lifespan model loader
│   ├── config.py                # All settings (env-driven)
│   ├── requirements.txt
│   ├── .env.example
│   ├── weights/                 # ← put your .pth and .keras files here
│   ├── static/                  # Grad-CAM PNGs served here (auto-created)
│   ├── models/
│   │   ├── cnn_model.py         # PyTorch CNNModel (matches notebook exactly)
│   │   ├── video_model.py       # TF VideoModelWrapper (ResNet50 + BiLSTM)
│   │   └── model_registry.py    # Loads both models at startup
│   ├── routes/
│   │   ├── image_routes.py      # POST /detect/image
│   │   ├── video_routes.py      # POST /detect/video
│   │   └── health_routes.py     # GET  /health
│   └── services/
│       ├── face_detection.py    # MTCNN wrapper (image + video frames)
│       ├── gradcam.py           # Grad-CAM heatmap generator
│       ├── image_service.py     # Full image pipeline orchestrator
│       └── video_service.py     # Full video pipeline orchestrator
│
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── main.jsx
│       ├── App.jsx              # Root component, state machine
│       ├── index.css            # Cyberpunk theme, glassmorphism
│       ├── components/
│       │   ├── UploadZone.jsx   # Drag-and-drop with react-dropzone
│       │   ├── ProcessingSteps.jsx  # Animated step-by-step log
│       │   ├── VerdictCard.jsx  # Large REAL/FAKE result display
│       │   ├── HeatmapDisplay.jsx   # Grad-CAM overlay viewer
│       │   ├── FrameAnalysis.jsx    # Video frame chart + thumbnails
│       │   ├── ResultsDashboard.jsx # Assembles all result panels
│       │   ├── HistoryPanel.jsx # Supabase history (optional)
│       │   └── StatusBar.jsx    # Backend health indicator
│       ├── hooks/
│       │   └── useDetection.js  # Upload → API → result state machine
│       └── services/
│           ├── api.js           # Axios calls to FastAPI
│           └── supabase.js      # Optional Supabase client
│
├── supabase_schema.sql          # Run once in Supabase SQL editor
├── setup.sh                     # One-command local setup
└── README.md
```

---

## Quick Start

### Prerequisites

- Python 3.10+ and pip
- Node.js 18+ and npm
- Git

### 1 — Clone and enter the project

```bash
git clone <your-repo-url>
cd deepfake-detector
```

Or if you downloaded the zip, just unzip and enter the folder.

### 2 — Backend setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy and configure environment
cp .env.example .env
# Edit .env if needed (defaults work for local development)
```

#### Add your model weights (optional but recommended)

Place your trained weight files into the `backend/weights/` folder:

```
backend/weights/
├── deep_cnn_model_weights.pth    # from ly_proj.py:  torch.save(model.state_dict(), ...)
└── my_model.keras                # from untitled14.py: model.save('my_model.keras')
```

If no weights are found, both models will load with **random weights** and still run the full pipeline — useful for testing the UI and API without GPU training.

#### Start the backend

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

You should see:
```
=== DeepFake Detector starting up ===
Loading PyTorch CNN model …
Loading TensorFlow video model …
=== All models loaded successfully ===
```

API docs available at: http://localhost:8000/docs

### 3 — Frontend setup

Open a **new terminal**:

```bash
cd frontend

# Install dependencies
npm install

# Copy and configure environment
cp .env.example .env
# Leave VITE_API_URL blank for local development (Vite proxy handles it)

# Start dev server
npm run dev
```

Open: http://localhost:5173

### 4 — Usage

1. Open http://localhost:5173
2. Drag and drop an image (JPG/PNG/WEBP) or video (MP4/MOV/AVI/MKV)
3. Click **INITIATE DEEP SCAN**
4. Watch the animated pipeline stages execute
5. View the verdict, confidence score, Grad-CAM heatmap (images), and frame-by-frame chart (videos)

---

## API Reference

### POST /detect/image

Upload an image for CNN-based deepfake detection.

**Request:** `multipart/form-data` with field `file`

**Response:**
```json
{
  "ok": true,
  "input_type": "image",
  "label": "FAKE",
  "probability": 0.2341,
  "confidence": 0.7659,
  "face_detected": true,
  "face_info": {
    "box": [45, 32, 180, 180],
    "confidence": 0.9987,
    "keypoints": { "left_eye": [90, 95], "right_eye": [150, 95], ... }
  },
  "gradcam": {
    "heatmap_url": "/static/a1b2c3d4_heatmap.png",
    "overlay_url": "/static/a1b2c3d4_overlay.png",
    "raw_heatmap": [[...], ...]
  },
  "steps": [
    { "step": 1, "name": "File Decoded",           "status": "ok", "details": {...} },
    { "step": 2, "name": "Face Detection",          "status": "ok", "details": {...}, "preview": "<base64>" },
    { "step": 3, "name": "Preprocessing",           "status": "ok", "details": {...} },
    { "step": 4, "name": "CNN Prediction",          "status": "ok", "details": {...} },
    { "step": 5, "name": "Grad-CAM Explainability", "status": "ok", "details": {...} }
  ],
  "elapsed_s": 1.243
}
```

### POST /detect/video

Upload a video for ResNet50 + BiLSTM detection.

**Request:** `multipart/form-data` with field `file`

**Response:**
```json
{
  "ok": true,
  "input_type": "video",
  "label": "REAL",
  "probability": 0.8812,
  "confidence": 0.8812,
  "frames_analysed": 30,
  "face_detection": { "detected_count": 27, "total_frames": 30 },
  "frame_scores": [0.72, 0.85, 0.91, ...],
  "frame_previews": ["<base64>", ...],
  "steps": [...],
  "elapsed_s": 8.451
}
```

### GET /health

```json
{
  "status": "ok",
  "models": {
    "cnn_loaded": true,
    "video_loaded": true
  }
}
```

---

## How the Backend Works Internally

### Request Flow — Image

```
Client uploads image
        │
        ▼
FastAPI route (routes/image_routes.py)
  └── validates file type and size
        │
        ▼
services/image_service.py  →  run_image_pipeline()
  ├── STEP 1: PIL.Image.open() — decode bytes to RGB numpy array
  │
  ├── STEP 2: services/face_detection.py — MTCNN.detect_faces()
  │     • picks highest-confidence face box
  │     • adds 20% margin padding
  │     • returns cropped face region (or full image if no face)
  │
  ├── STEP 3: torchvision transforms — ToTensor + Resize(64,64)
  │     • normalises pixel values to [0,1]
  │     • adds batch dimension → (1,3,64,64)
  │
  ├── STEP 4: model(tensor) — CNNModel.forward()
  │     • 6 conv blocks with batch norm + leaky ReLU
  │     • 3 FC layers + dropout
  │     • sigmoid output → scalar in [0,1]
  │     • ≥0.5 = REAL, <0.5 = FAKE
  │
  └── STEP 5: services/gradcam.py — GradCAM.generate()
        • registers forward hook on conv11 (last conv layer)
        • registers backward hook for gradients
        • runs backward pass from output
        • weights = mean(gradients over spatial dims)
        • CAM = ReLU(sum(weights * activations))
        • resizes CAM to original image size
        • applies COLORMAP_JET, blends 50/50 with original
        • saves heatmap.png and overlay.png to static/
        • returns URL paths
```

### Request Flow — Video

```
Client uploads video
        │
        ▼
FastAPI route (routes/video_routes.py)
  └── validates file type and size
        │
        ▼
services/video_service.py  →  run_video_pipeline()
  ├── STEP 1: write bytes to tempfile (preserves container format)
  │
  ├── STEP 2: cv2.VideoCapture — extract up to 30 frames
  │     • np.linspace(0, total_frames-1, 30) — uniform sampling
  │     • BGR→RGB conversion
  │
  ├── STEP 3: MTCNN per frame
  │     • detect_and_crop_face() on each frame
  │     • resize each crop to 224×224 for ResNet50
  │     • records detection rate
  │
  ├── STEP 4: VideoModelWrapper.extract_frame_features()
  │     • loops frames through ResNet50 (imagenet weights, no top)
  │     • average pooling → 2048-dim feature vector per frame
  │     • output shape: (N_frames, 2048)
  │
  └── STEP 5: VideoModelWrapper.predict()
        • pads features to (1, 30, 2048)
        • creates boolean mask for real frames
        • BiLSTM(128) → BiLSTM(64) → Dropout → Dense(64) → Dense(1, sigmoid)
        • final probability: ≥0.5 = REAL, <0.5 = FAKE
        • frame_scores derived from L2-norm of feature vectors
        • temp file deleted after processing
```

### Model Loading (startup)

Both models are loaded once in `lifespan()` and attached to `app.state.model_registry`. Each request handler retrieves them via `request.app.state.model_registry` — no re-loading per request.

- **CNNModel** (PyTorch): `model.eval()` + `torch.no_grad()` for inference
- **VideoModelWrapper** (TensorFlow): lazy import so backend doesn't crash if TF is not installed

---

## Supabase Setup (Optional)

1. Create a free account at https://supabase.com
2. Create a new project
3. Go to **SQL Editor** → **New Query**
4. Paste the contents of `supabase_schema.sql` and run it
5. Go to **Project Settings → API** and copy your URL and anon key
6. Add to `frontend/.env`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_KEY=your-anon-key
   ```

The History panel will appear automatically once Supabase is configured.

---

## Production Deployment

### Backend (Railway / Render / Fly.io)

```bash
# Install gunicorn
pip install gunicorn

# Run with multiple workers
gunicorn main:app -w 2 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:$PORT
```

Dockerfile is provided for containerised deployments.

### Frontend (Vercel / Netlify)

```bash
npm run build
# Deploy the dist/ folder
```

Set `VITE_API_URL=https://your-backend.railway.app` in your deployment environment variables.

---

## GPU Acceleration

The backend auto-detects CUDA. With a GPU:
- Image inference: ~50ms per image
- Video inference: ~3–8s per video (30 frames)

Without GPU (CPU only):
- Image inference: ~200–500ms
- Video inference: ~30–90s per video

---

## Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `HOST` | `0.0.0.0` | Server bind address |
| `PORT` | `8000` | Server port |
| `ALLOWED_ORIGINS` | `http://localhost:5173,...` | CORS origins |
| `CNN_WEIGHTS_PATH` | `weights/deep_cnn_model_weights.pth` | PyTorch weights |
| `VIDEO_WEIGHTS_PATH` | `weights/my_model.keras` | Keras weights |
| `MAX_IMAGE_SIZE_MB` | `10` | Max upload size for images |
| `MAX_VIDEO_SIZE_MB` | `100` | Max upload size for videos |
| `MAX_VIDEO_FRAMES` | `30` | Frames sampled per video |
| `SUPABASE_URL` | _(empty)_ | Optional Supabase URL |
| `SUPABASE_KEY` | _(empty)_ | Optional Supabase anon key |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | _(empty — uses Vite proxy)_ | Backend URL for production |
| `VITE_SUPABASE_URL` | _(empty)_ | Supabase project URL |
| `VITE_SUPABASE_KEY` | _(empty)_ | Supabase anon key |

---

## Troubleshooting

**Backend won't start — TensorFlow import error**
```bash
pip install tensorflow==2.16.1 --upgrade
```

**MTCNN not found**
```bash
pip install mtcnn==0.1.1 lz4==4.3.2 joblib==1.3.2
```

**CORS errors in browser**
Check that `ALLOWED_ORIGINS` in `backend/.env` includes your frontend URL.

**Grad-CAM returns null**
This happens when the model uses `torch.no_grad()` before backward. The image service re-runs the tensor with gradients enabled specifically for Grad-CAM.

**Video processing very slow**
Reduce `MAX_VIDEO_FRAMES` in `.env` (e.g., `10`). The ResNet50 feature extractor is the bottleneck on CPU.

**"No face detected" warning**
The pipeline falls back to the full image/frame when no face is found. This is expected for some content and does not prevent prediction.
