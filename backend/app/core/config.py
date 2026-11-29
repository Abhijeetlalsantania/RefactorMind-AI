"""
Core application configuration for RefactorMind AI.
"""

from pathlib import Path
import os
from pydantic import BaseModel
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
WORKSPACE_ROOT = BASE_DIR.parent
load_dotenv(WORKSPACE_ROOT / ".env")
load_dotenv()
STORAGE_DIR = BASE_DIR / "storage"
UPLOAD_DIR = STORAGE_DIR / "uploads"
TEMP_WORKSPACE_DIR = STORAGE_DIR / "workspaces"

STORAGE_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
TEMP_WORKSPACE_DIR.mkdir(parents=True, exist_ok=True)


class Settings(BaseModel):
    PROJECT_NAME: str = "RefactorMind AI"
    VERSION: str = "0.2.0"
    API_V1_STR: str = "/api"
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'refactormind.db'}")
    
    # Storage & Limits
    MAX_UPLOAD_SIZE_BYTES: int = 50 * 1024 * 1024  # 50 MB
    MAX_REPO_FILES: int = 500
    MAX_FILE_SIZE_BYTES: int = 2 * 1024 * 1024  # 2 MB per file
    
    # Detector Defaults
    LONG_METHOD_LOC_THRESHOLD: int = 50
    DEEP_NESTING_THRESHOLD: int = 3
    DUPLICATE_CODE_MIN_LINES: int = 6
    GOD_CLASS_LOC_THRESHOLD: int = 300
    GOD_CLASS_METHODS_THRESHOLD: int = 15
    COMPLEX_CONDITIONAL_TERMS_THRESHOLD: int = 3
    MAGIC_NUMBER_ALLOWED: set[int | float] = {0, 1, 2, -1, 100}
    EXCESSIVE_COUPLING_THRESHOLD: int = 10
    LONG_PARAM_LIST_THRESHOLD: int = 5


settings = Settings()

