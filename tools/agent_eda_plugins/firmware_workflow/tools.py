"""Run the bundled firmware utilities with explicit, independently callable actions."""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from tools.tool_environment import TOOLS_ROOT, isolated_tool_env
from hermes_constants import find_node_executable, with_hermes_node_path
from tools.setup_firmware_environment import arduino_env, cli_path, config_path, setup_arduino, setup_emulator

ROOT = TOOLS_ROOT / "firmware_workflow"
ACTIONS = {
    "parse": ("tools/schematic_parser/kicad_parser/parse_kicad.py", {"schematic": "--schematic", "out": "--out"}),
    "validate": ("tools/design_validator/validate_design.py", {"manifest": "--manifest", "out": "--out"}),
    "compile": ("tools/firmware_compiler/compile_firmware.py", {"sketch": "--sketch", "build_dir": "--build-dir"}),
    "simulate": ("tools/simulation_runner/run_simulation.py", {"manifest": "--manifest", "scenario": "--scenario", "firmware": "--firmware", "out": "--out"}),
    "check": ("tools/scenario_checker/check_scenario.py", {"scenario": "--scenario", "observations": "--observations", "out": "--out"}),
    "evaluate": ("tools/results_evaluator/evaluate_results.py", {"report": "--report"}),
}
SCHEMA = {"name": "firmware_tool", "description": "Parse, validate, compile, emulate, or check firmware artifacts independently.",
          "parameters": {"type": "object", "properties": {
              "action": {"type": "string", "enum": ["setup_emulator", "setup_toolchain", *ACTIONS]},
              **{key: {"type": "string", "description": "Absolute path on the Agent-EDA host."} for key in
                 ("schematic", "manifest", "scenario", "firmware", "observations", "report", "sketch", "build_dir", "out")},
              "clock_hz": {"type": "integer", "minimum": 1000000, "maximum": 20000000}},
              "required": ["action"], "additionalProperties": False}}

def handle(args, **_kwargs):
    action = args.get("action")
    try:
        env = with_hermes_node_path(isolated_tool_env())
        if action in {"setup_emulator", "setup_toolchain"}:
            if action == "setup_toolchain":
                setup_arduino()
            setup_emulator()
            return json.dumps({"success": True, "message": "Requested firmware dependencies are ready."})
        elif action in ACTIONS:
            script, fields = ACTIONS[action]
            command = [sys.executable, "-E", "-s", str(ROOT / script)]
            for key, flag in fields.items():
                value = args.get(key)
                if not isinstance(value, str) or not value.strip():
                    raise ValueError(f"{key} is required for {action}.")
                path = Path(value).expanduser()
                if not path.is_absolute():
                    raise ValueError(f"{key} must be an absolute path on the Agent-EDA host.")
                command.extend([flag, str(path)])
            if action == "compile" and args.get("clock_hz") is not None:
                command.extend(["--clock-hz", str(args["clock_hz"])])
            if action == "compile":
                if not cli_path().is_file() or not config_path().is_file():
                    raise ValueError("Managed Arduino toolchain is unavailable; run firmware_tool with action setup_toolchain.")
                command.extend(["--arduino-cli", str(cli_path()), "--config-file", str(config_path())])
                env = arduino_env(env)
            if action == "simulate":
                if not find_node_executable("node"):
                    raise ValueError("Node is unavailable; run Agent-EDA setup first.")
                if not (ROOT / "emulator/node_modules/avr8js/package.json").is_file():
                    raise ValueError("avr8js is not installed; run firmware_tool with action setup_emulator.")
                command.extend(["--runner-config", str(ROOT / "config/avr8js_runner.json")])
            cwd = ROOT
        else:
            raise ValueError("Unknown firmware action.")
        result = subprocess.run(command, cwd=cwd, env=env, capture_output=True, text=True, timeout=600, check=False)
        return json.dumps({"success": result.returncode == 0, "exit_code": result.returncode,
                           "stdout": result.stdout[-24000:], "stderr": result.stderr[-12000:]})
    except (ValueError, RuntimeError, OSError, subprocess.TimeoutExpired) as exc:
        return json.dumps({"success": False, "error": str(exc)})
