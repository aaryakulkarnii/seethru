#!/usr/bin/env bash
# setup.sh — automated local setup for deepfake-detector
# Usage: bash setup.sh

set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
RESET='\033[0m'

log()  { echo -e "${CYAN}[NEXUS]${RESET} $1"; }
ok()   { echo -e "${GREEN}  ✓ $1${RESET}"; }
warn() { echo -e "${YELLOW}  ⚠ $1${RESET}"; }
err()  { echo -e "${RED}  ✗ $1${RESET}"; exit 1; }

echo -e "\n${CYAN}╔══════════════════════════════════════╗"
echo -e "║     NEXUS DEEPFAKE DETECTOR SETUP    ║"
echo -e "╚══════════════════════════════════════╝${RESET}\n"

# ── Check prerequisites ───────────────────────────────────────────────────────
log "Checking prerequisites..."

command -v python3 &>/dev/null || err "python3 not found. Install Python 3.10+"
command -v pip    &>/dev/null || command -v pip3 &>/dev/null || err "pip not found"
command -v node   &>/dev/null || err "node not found. Install Node.js 18+"
command -v npm    &>/dev/null || err "npm not found"

PYTHON_VER=$(python3 -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')")
NODE_VER=$(node -e "process.stdout.write(process.versions.node.split('.')[0])")

ok "Python $PYTHON_VER"
ok "Node $NODE_VER"

# ── Backend ───────────────────────────────────────────────────────────────────
log "Setting up backend..."
cd backend

if [ ! -d "venv" ]; then
  python3 -m venv venv
  ok "Virtual environment created"
fi

# Activate
source venv/bin/activate 2>/dev/null || source venv/Scripts/activate 2>/dev/null || warn "Could not activate venv — run manually"

pip install --upgrade pip -q
pip install -r requirements.txt -q
ok "Backend dependencies installed"

# Create weights directory
mkdir -p weights static
ok "weights/ and static/ directories created"

# Copy .env
if [ ! -f ".env" ]; then
  cp .env.example .env
  ok ".env created from .env.example"
else
  warn ".env already exists — skipping"
fi

cd ..

# ── Frontend ──────────────────────────────────────────────────────────────────
log "Setting up frontend..."
cd frontend

npm install --silent
ok "Frontend dependencies installed"

if [ ! -f ".env" ]; then
  cp .env.example .env
  ok ".env created from .env.example"
else
  warn ".env already exists — skipping"
fi

cd ..

# ── Done ─────────────────────────────────────────────────────────────────────
echo -e "\n${GREEN}╔══════════════════════════════════════════════════════╗"
echo -e "║              SETUP COMPLETE ✓                        ║"
echo -e "╠══════════════════════════════════════════════════════╣"
echo -e "║  Next steps:                                         ║"
echo -e "║                                                      ║"
echo -e "║  1. Add your model weights to backend/weights/       ║"
echo -e "║     • deep_cnn_model_weights.pth  (from ly_proj.py)  ║"
echo -e "║     • my_model.keras  (from untitled14.py)           ║"
echo -e "║                                                      ║"
echo -e "║  2. Start the backend:                               ║"
echo -e "║     cd backend && source venv/bin/activate           ║"
echo -e "║     uvicorn main:app --reload --port 8000            ║"
echo -e "║                                                      ║"
echo -e "║  3. Start the frontend (new terminal):               ║"
echo -e "║     cd frontend && npm run dev                       ║"
echo -e "║                                                      ║"
echo -e "║  4. Open: http://localhost:5173                      ║"
echo -e "║  5. API docs: http://localhost:8000/docs             ║"
echo -e "╚══════════════════════════════════════════════════════╝${RESET}\n"
