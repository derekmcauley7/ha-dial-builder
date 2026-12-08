import sys
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "custom_components" / "dial_builder"))


@pytest.fixture
def kitchen(tmp_path):
    spec = yaml.safe_load((ROOT / "examples" / "kitchen-dial.yaml").read_text())
    spec["esphome_dir"] = str(tmp_path)
    return spec
