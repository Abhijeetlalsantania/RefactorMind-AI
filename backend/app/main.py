"""
RefactorMind AI — Backend Application Entry Point
"""

from contextlib import asynccontextmanager
from pathlib import Path
import sys

# Ensure project root is on sys.path even when launched from inside backend/
_ROOT_DIR = str(Path(__file__).resolve().parent.parent.parent)
if _ROOT_DIR not in sys.path:
    sys.path.insert(0, _ROOT_DIR)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.core.database import init_db
from backend.app.core.seed import seed_demo_projects_if_empty
from backend.app.api.routes import router as api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database schemas and ensure starter SQLite seed data exists
    init_db()
    seed_demo_projects_if_empty()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Scan. Understand. Fix safely. Deterministic legacy-code analysis and safe refactoring.",
    version=settings.VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "database": "sqlite_ready",
    }
