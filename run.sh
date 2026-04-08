#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════
#  Elite AI — CTO Intelligence Engine
#  Single-command launcher
# ═══════════════════════════════════════════════════════
set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
FRONTEND_DIR="$PROJECT_DIR/frontend"
NODE_BIN="/private/tmp/node-v22.14.0-darwin-arm64/bin"

# ── Colour helpers ──────────────────────────────────────
GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
info()    { echo -e "${CYAN}▸ $*${NC}"; }
success() { echo -e "${GREEN}✓ $*${NC}"; }
warn()    { echo -e "${YELLOW}⚠ $*${NC}"; }
error()   { echo -e "${RED}✗ $*${NC}"; exit 1; }

echo ""
echo -e "${GREEN}╔══════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Elite AI — CTO Intelligence Engine  ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════╝${NC}"
echo ""

MODE="${1:-prod}"  # prod (default) or dev

# ── Ensure Node.js is in PATH ───────────────────────────
if ! command -v node &>/dev/null; then
  if [ -d "$NODE_BIN" ]; then
    export PATH="$NODE_BIN:$PATH"
    info "Using Node.js from $NODE_BIN"
  else
    error "Node.js not found. Install from https://nodejs.org"
  fi
fi

NODE_VER=$(node --version)
NPM_VER=$(npm --version)
success "Node $NODE_VER  /  npm $NPM_VER"

# ── Check Python venv ───────────────────────────────────
if [ ! -d "$BACKEND_DIR/venv" ]; then
  info "Creating Python virtual environment…"
  python3 -m venv "$BACKEND_DIR/venv"
fi

info "Activating Python venv and installing dependencies…"
source "$BACKEND_DIR/venv/bin/activate"
pip install -r "$BACKEND_DIR/requirements.txt" -q
success "Python dependencies ready"

# ── Build frontend (production mode) ───────────────────
if [ "$MODE" = "prod" ]; then
  info "Installing frontend npm packages…"
  cd "$FRONTEND_DIR" && npm install --silent
  info "Building frontend for production…"
  npm run build
  success "Frontend built → frontend/dist/"
  cd "$PROJECT_DIR"

  echo ""
  echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  success "Starting unified server on http://localhost:8000"
  echo -e "${CYAN}  Dashboard:  http://localhost:8000${NC}"
  echo -e "${CYAN}  API Docs:   http://localhost:8000/api/docs${NC}"
  echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
  echo ""
  echo "  Press Ctrl+C to stop"
  echo ""

  cd "$BACKEND_DIR"
  uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# ── Dev mode: run backend + vite concurrently ──────────
else
  info "Starting development mode (separate servers)…"
  echo ""
  echo -e "${CYAN}  Frontend:   http://localhost:5173${NC}"
  echo -e "${CYAN}  Backend:    http://localhost:8000${NC}"
  echo -e "${CYAN}  API Docs:   http://localhost:8000/api/docs${NC}"
  echo ""
  echo "  Press Ctrl+C to stop both servers"
  echo ""

  # Start backend in background
  cd "$BACKEND_DIR"
  uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
  BACKEND_PID=$!

  # Start frontend dev server
  cd "$FRONTEND_DIR"
  export PATH="$NODE_BIN:$PATH"
  npm run dev &
  FRONTEND_PID=$!

  # Kill both on Ctrl+C
  trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM
  wait
fi
