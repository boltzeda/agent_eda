#!/usr/bin/env python3
"""Summarize a structured virtual-board test report."""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "shared"))
from common import WorkflowError, read_json

def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--report", required=True)
    a = p.parse_args()
    try:
        report = read_json(a.report)
        if not isinstance(report, dict) or report.get("report_type") != "scenario_check" or not isinstance(report.get("passed"), bool):
            raise WorkflowError("Input must be the shared check_scenario.py report, not raw emulator observations.")
        assertions = report.get("assertions", [])
        if not isinstance(assertions, list) or not assertions: raise WorkflowError("Report assertions must be a non-empty array.")
        if any(not isinstance(item, dict) or not isinstance(item.get("passed"), bool) for item in assertions):
            raise WorkflowError("Every assertion needs a boolean passed field.")
        failed = [item for item in assertions if isinstance(item, dict) and item.get("passed") is False]
    except WorkflowError as exc:
        print(f"error: {exc}", file=sys.stderr); return 2
    print(f"Virtual-board result: {'PASS' if report['passed'] else 'FAIL'}")
    print(f"Assertions reported: {len(assertions)}; failed assertions: {len(failed)}")
    for item in failed: print(f"- {item.get('name', item.get('message', item))}")
    return 0 if report["passed"] and not failed else 1

if __name__ == "__main__": raise SystemExit(main())
