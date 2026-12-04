#!/usr/bin/env python3
"""Compile a sketch with Arduino CLI for Arduino Uno."""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

def run(args: list[str]) -> int:
    print("$ " + " ".join(args), flush=True)
    return subprocess.run(args, check=False).returncode

def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--sketch", required=True)
    p.add_argument("--build-dir", required=True)
    p.add_argument("--arduino-cli", default="arduino-cli")
    p.add_argument("--config-file", help="Arduino CLI configuration file")
    p.add_argument("--clock-hz", type=int, help="override board clock, e.g. 20000000 for a 20 MHz ATmega328P")
    p.add_argument("--install-core", action="store_true", help="download/update index and install arduino:avr")
    a = p.parse_args()
    cli = shutil.which(a.arduino_cli)
    if cli is None:
        print("error: arduino-cli not found; install Arduino CLI or pass --arduino-cli PATH.", file=sys.stderr); return 2
    sketch = Path(a.sketch).expanduser().resolve()
    if not sketch.is_dir() or not any(sketch.glob("*.ino")):
        print(f"error: {sketch} must be a sketch directory containing an .ino file.", file=sys.stderr); return 2
    if a.install_core:
        for args in ([cli, "core", "update-index"], [cli, "core", "install", "arduino:avr"]):
            rc = run(list(args))
            if rc: return rc
    build = Path(a.build_dir).expanduser().resolve()
    build.mkdir(parents=True, exist_ok=True)
    cmd = [cli]
    if a.config_file:
        cmd.extend(["--config-file", a.config_file])
    cmd.extend(["compile", "--fqbn", "arduino:avr:uno", "--build-path", str(build)])
    if a.clock_hz is not None:
        if not 1 <= a.clock_hz <= 20_000_000:
            print("error: --clock-hz must be between 1 and 20000000.", file=sys.stderr); return 2
        cmd.extend(["--build-property", f"build.f_cpu={a.clock_hz}L"])
    cmd.append(str(sketch))
    rc = run(cmd)
    if rc:
        print("error: Arduino build failed; see compiler output above.", file=sys.stderr); return rc
    print(f"Build directory: {build}")
    for suffix in (".elf", ".hex"):
        artifacts = sorted(build.glob(f"*{suffix}"))
        for item in artifacts: print(f"{suffix[1:].upper()}: {item}")
    return 0

if __name__ == "__main__": raise SystemExit(main())
