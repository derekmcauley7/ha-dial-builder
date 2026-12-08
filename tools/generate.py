"""Usage: python tools/generate.py <spec.yaml> [--esphome-dir DIR] [--gif FILE]"""

import argparse
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "custom_components" / "dial_builder"))
from generator import generate  # noqa: E402

p = argparse.ArgumentParser()
p.add_argument("spec")
p.add_argument("--esphome-dir")
p.add_argument("--gif")
args = p.parse_args()

spec = yaml.safe_load(Path(args.spec).read_text())
if args.esphome_dir:
    spec["esphome_dir"] = args.esphome_dir
if args.gif:
    spec.setdefault("voice", {})["gif"] = args.gif

result = generate(spec)
for path in result.changed:
    print(f"wrote {path}")
print(f"{len(result.changed)} file(s) changed")
