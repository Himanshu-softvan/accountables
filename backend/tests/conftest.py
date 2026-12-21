import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ["ACCOUNTABLE_TEST_DATABASE_URL"] = "sqlite:///test-accountable.db"
os.environ["ACCOUNTABLE_TEST_AUTH"] = "1"
