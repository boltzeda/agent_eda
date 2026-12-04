#!/usr/bin/env python3
"""Compare requirement-derived scenario expectations with backend observations."""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "shared"))
from common import WorkflowError, read_json, write_json


def check(scenario, raw):
    if not isinstance(scenario, dict) or not isinstance(scenario.get("stimuli"), list):
        raise WorkflowError("Scenario must contain a stimuli array.")
    if not isinstance(raw, dict) or raw.get("report_type") != "raw_observations":
        raise WorkflowError("Input report is not raw backend observations.")
    if not isinstance(raw.get("observations"), list):
        raise WorkflowError("Raw backend report observations must be an array.")
    by_index = {}
    for item in raw.get("observations", []):
        if isinstance(item, dict) and isinstance(item.get("stimulus_index"), int):
            by_index[item["stimulus_index"]] = item
    results = []
    for index, stimulus in enumerate(scenario["stimuli"]):
        if not isinstance(stimulus, dict):
            raise WorkflowError(f"stimuli[{index}] must be an object.")
        if stimulus.get("action") != "assert":
            continue
        observed = by_index.get(index)
        target = stimulus.get("target")
        if observed is None:
            actual, valid = None, False
            reason = "backend produced no observation for this assertion"
        else:
            actual = observed.get("actual")
            valid = observed.get("valid") is True
            reason = observed.get("reason")
            if observed.get("target") != target or observed.get("time_ms") != stimulus.get("time_ms"):
                valid = False
                reason = "backend observation target or timestamp does not match this assertion"
        prop = str(target).rsplit(".", 1)[-1]
        expected = stimulus.get("equals")
        if prop == "contains":
            passed = valid and isinstance(actual, str) and isinstance(expected, str) and expected in actual
        else:
            same_type = type(actual) is type(expected) or (isinstance(actual, (int, float)) and not isinstance(actual, bool)
                                                            and isinstance(expected, (int, float)) and not isinstance(expected, bool))
            passed = valid and same_type and actual == expected
        result = {"stimulus_index": index, "name": f"{stimulus.get('time_ms')}ms {target}",
                  "target": target, "expected": expected, "actual": actual, "valid": valid,
                  "passed": bool(passed)}
        if reason:
            result["reason"] = reason
        if observed:
            for field in ("driven", "source", "metadata"):
                if field in observed:
                    result[field] = observed[field]
        results.append(result)
    if not results:
        raise WorkflowError("Scenario contains no assertions.")
    return {"report_type": "scenario_check", "scenario": scenario.get("name"),
            "backend_report": raw.get("backend"), "passed": all(x["passed"] for x in results),
            "assertions": results}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scenario", required=True)
    parser.add_argument("--observations", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args()
    try:
        result = check(read_json(args.scenario), read_json(args.observations))
        write_json(args.out, result)
    except (WorkflowError, OSError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    print(f"Scenario check: {args.out}\npassed={str(result['passed']).lower()}")
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
