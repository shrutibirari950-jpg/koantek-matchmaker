"""
Skill & Knowledge Matchmaker — backend entry.
Implementation package: backend/app.zip (run: uvicorn main:app).
"""

import sys
from pathlib import Path

_BACKEND = Path(__file__).resolve().parent
_REPO = _BACKEND.parent
import os

os.environ.setdefault("STATIC_FILES_DIR", str(_REPO / "frontend" / "dist"))
sys.path.insert(0, str(_BACKEND / "app.zip"))

from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402

CANARY_TEXT = "A canary in the coal mine is an early warning sign of danger."

Base.metadata.create_all(bind=engine)