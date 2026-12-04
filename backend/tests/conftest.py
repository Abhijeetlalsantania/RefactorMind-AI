import os
import sys
from pathlib import Path
import pytest

# Add project root to sys.path
root_dir = Path(__file__).resolve().parent.parent.parent
if str(root_dir) not in sys.path:
    sys.path.insert(0, str(root_dir))

# Isolate tests onto a dedicated SQLite test database so live refactormind.db stays clean
TEST_DB_PATH = root_dir / "backend" / "storage" / "test_refactormind.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"


@pytest.fixture(scope="session", autouse=True)
def isolated_test_database():
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()
    from backend.app.core.database import init_db, engine
    from backend.app.core.seed import seed_reference_data_only
    init_db()
    seed_reference_data_only()
    yield
    engine.dispose()
    if TEST_DB_PATH.exists():
        try:
            TEST_DB_PATH.unlink()
        except OSError:
            pass
