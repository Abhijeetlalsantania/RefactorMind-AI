"""
ASGI entrypoint shim so `uvicorn main:app` works when executed inside `backend/` (e.g. Render).
"""

from pathlib import Path
import sys

_ROOT_DIR = str(Path(__file__).resolve().parent.parent)
if _ROOT_DIR not in sys.path:
    sys.path.insert(0, _ROOT_DIR)

from backend.app.main import app  # noqa: E402, F401
