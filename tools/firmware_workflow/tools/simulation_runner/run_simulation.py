#!/usr/bin/env python3
"""Run a compiled image and scenario through the configured MCU backend."""
import argparse
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "shared"))
from common import WorkflowError, read_json, validate_manifest, write_json


def run_backend(command, request_path, timeout, manifest):
    needs_embedgym_bridge = any(
        isinstance(model, dict) and model.get("type") in {
            "embedgym_bme280", "embedgym_bmp280", "embedgym_mpu6050",
            "embedgym_hcsr04", "embedgym_ds18b20", "embedgym_pa1616s",
        }
        for model in manifest.get("device_models", [])
    )
    if not needs_embedgym_bridge:
        return subprocess.run([*command, str(request_path)], capture_output=True, text=True, check=False, timeout=timeout)

    bridge_script = Path(__file__).resolve().parents[2] / "models/vendor/embedgym_adapter/bridge.py"
    with tempfile.TemporaryDirectory(prefix="firmware-embedgym-bridge-") as bridge_dir:
        bridge = subprocess.Popen([sys.executable, str(bridge_script), bridge_dir],
                                  stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        env = os.environ.copy()
        env["FIRMWARE_WORKFLOW_EMBEDGYM_BRIDGE_DIR"] = bridge_dir
        try:
            deadline = time.monotonic() + min(timeout, 10)
            while not (Path(bridge_dir) / "ready").exists():
                if bridge.poll() is not None:
                    raise WorkflowError("Original EmbedGym bridge exited before startup; check the vendored Python sources.")
                if time.monotonic() >= deadline:
                    raise WorkflowError("Original EmbedGym bridge did not become ready.")
                time.sleep(0.01)
            return subprocess.run([*command, str(request_path)], capture_output=True, text=True,
                                  check=False, timeout=timeout, env=env)
        finally:
            if bridge.poll() is None:
                try:
                    bridge.wait(timeout=1)
                except subprocess.TimeoutExpired:
                    bridge.terminate()
                    try:
                        bridge.wait(timeout=1)
                    except subprocess.TimeoutExpired:
                        bridge.kill()
                        bridge.wait()

def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest", required=True)
    p.add_argument("--scenario", required=True)
    p.add_argument("--firmware", required=True, help="compiled target ELF image")
    p.add_argument("--runner-config", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--timeout", type=float, default=60, help="runner wall-clock timeout in seconds")
    a = p.parse_args()
    try:
        manifest_payload = read_json(a.manifest)
        manifest = manifest_payload.get("manifest", manifest_payload) if isinstance(manifest_payload, dict) else manifest_payload
        validate_manifest(manifest)
        scenario = read_json(a.scenario)
        cfg = read_json(a.runner_config)
        firmware = Path(a.firmware).expanduser().resolve()
        if not firmware.is_file(): raise WorkflowError(f"Firmware ELF does not exist: {firmware}")
        command = cfg.get("command") if isinstance(cfg, dict) else None
        if not isinstance(command, list) or not command or not all(isinstance(x, str) for x in command):
            raise WorkflowError("runner config command must be a non-empty argv array for an installed MCU backend.")
        out = Path(a.out).expanduser().resolve()
        request_path = out.with_suffix(out.suffix + ".request.json")
        request = {"schema_version": 1, "backend": cfg.get("backend", "embedgym"), "target": manifest["target"],
                   "manifest": manifest, "firmware_elf": str(firmware), "scenario": scenario}
        write_json(request_path, request)
        completed = run_backend(command, request_path, a.timeout, manifest)
        if completed.returncode != 0:
            raise WorkflowError(f"Runner exited {completed.returncode}: {completed.stderr.strip() or completed.stdout.strip()}")
        try: report = json.loads(completed.stdout)
        except json.JSONDecodeError as exc: raise WorkflowError("Runner stdout must contain one JSON report object.") from exc
        if not isinstance(report, dict) or report.get("report_type") != "raw_observations" or not isinstance(report.get("observations"), list):
            raise WorkflowError("Backend must return report_type='raw_observations' and an observations array; backends do not decide pass/fail.")
        report.setdefault("logs", [])
        report["request_file"] = str(request_path)
        report["runner_exit_code"] = completed.returncode
        write_json(out, report)
    except (WorkflowError, OSError, subprocess.TimeoutExpired) as exc:
        print(f"error: {exc}", file=sys.stderr); return 2
    print(f"Raw virtual-board observations ({request['backend']}): {out}\nobservations={len(report['observations'])}")
    return 0

if __name__ == "__main__": raise SystemExit(main())
