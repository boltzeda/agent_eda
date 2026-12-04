#!/usr/bin/env python3
"""Validate a reviewed normalized hardware manifest."""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "shared"))
from common import WorkflowError, read_json, validate_manifest, write_json

def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest", required=True)
    p.add_argument("--out", required=True)
    a = p.parse_args()
    try:
        data = read_json(a.manifest)
        digest = validate_manifest(data)
        output = write_json(a.out, {"manifest": data, "sha256": digest})
    except WorkflowError as exc:
        print(f"error: {exc}", file=sys.stderr); return 2
    print(f"Validated manifest sha256={digest}\n{output}")
    return 0

if __name__ == "__main__": raise SystemExit(main())
