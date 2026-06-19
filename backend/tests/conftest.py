import os
import sys
from pathlib import Path

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT))
os.environ["DATABASE_PATH"] = str(ROOT / "test-boardroom.db")
os.environ["USE_NIM"] = "false"
os.environ["NVIDIA_API_KEY"] = ""
os.environ["FIRECRAWL_API_KEY"] = ""
