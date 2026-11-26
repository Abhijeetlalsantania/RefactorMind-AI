#!/usr/bin/env bash
set -e

echo "========================================================"
echo " Starting RefactorMind AI (Backend + Frontend)"
echo "========================================================"

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

PYTHON_BIN="python3"
if [ -x "$DIR/.venv/bin/python" ]; then
    PYTHON_BIN="$DIR/.venv/bin/python"
fi

echo "[INFO] Launching FastAPI backend on http://127.0.0.1:8000 ..."
"$PYTHON_BIN" -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 &
BACKEND_PID=$!
trap 'kill $BACKEND_PID 2>/dev/null || true' EXIT

cd "$DIR/frontend"
if [ ! -d "node_modules" ]; then
    echo "[INFO] Installing frontend dependencies..."
    npm install
fi

echo "[INFO] Launching Vite dev server on http://localhost:5173 ..."
npm run dev
