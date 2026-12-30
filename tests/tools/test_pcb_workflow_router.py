"""Regression tests for pcb_workflow router worker stdio and expired deadlines."""

from __future__ import annotations

import importlib.util
import io
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

from tools.tool_environment import python_for

REPO_ROOT = Path(__file__).resolve().parents[2]
ENGINE_DIR = REPO_ROOT / "tools" / "pcb_workflow" / "router_tool" / "engine"
WORKER_PROCESS_PATH = ENGINE_DIR / "worker_process.py"


def _load_worker_process():
    spec = importlib.util.spec_from_file_location("pcb_workflow_worker_process_test", WORKER_PROCESS_PATH)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def _minimal_two_pad_geo() -> dict:
    return {
        "copper": [0, 31],
        "drc": {
            "trace_width": 0.25,
            "clearance": 0.2,
            "via_drill": 0.3,
            "via_annular_ring": 0.15,
            "via_track_width": 0.6,
            "outline_clearance": 0.5,
            "hole_clearance": 0.25,
        },
        "pads": [
            {
                "net": "NET_A",
                "ref": "R1",
                "x": 5.0,
                "y": 5.0,
                "hw": 0.5,
                "hh": 0.5,
                "w": 1.0,
                "h": 1.0,
                "rot": 0.0,
                "through": False,
                "layer": 0,
                "hole": 0.0,
                "poly": None,
                "rmax": 0.71,
                "local_clearance": 0.0,
            },
            {
                "net": "NET_A",
                "ref": "R2",
                "x": 15.0,
                "y": 5.0,
                "hw": 0.5,
                "hh": 0.5,
                "w": 1.0,
                "h": 1.0,
                "rot": 0.0,
                "through": False,
                "layer": 0,
                "hole": 0.0,
                "poly": None,
                "rmax": 0.71,
                "local_clearance": 0.0,
            },
        ],
        "zone_map": {},
        "zone_thermals": [],
        "edges": [],
        "copper_graphics": [],
        "zone_fills": [],
        "edge": [0.0, 0.0, 20.0, 10.0],
    }


def _pcb_workflow_python() -> Path | None:
    candidate = python_for("pcb_workflow")
    if not candidate.is_file():
        return None
    probe = subprocess.run(
        [str(candidate), "-c", "import shapely"],
        capture_output=True,
        text=True,
        check=False,
    )
    return candidate if probe.returncode == 0 else None


def test_worker_subprocess_uses_file_stdio_and_captures_diagnostics(tmp_path, capsys):
    wp = _load_worker_process()
    script = (
        "import sys; "
        "assert sys.stdin.read() == ''; "
        "print('worker stdout — ok'); "
        "print('worker stderr — boom', file=sys.stderr); "
        "sys.exit(1)"
    )
    result = wp.run_worker_subprocess(
        [sys.executable, "-c", script],
        env=dict(os.environ),
        cwd=str(tmp_path),
    )

    assert result.returncode == 1
    assert "worker stdout — ok" in result.stdout
    assert "worker stderr — boom" in result.stderr
    assert "worker stderr — boom" in result.error_detail()

    captured = capsys.readouterr()
    assert "worker stdout — ok" in captured.out
    assert "worker stderr — boom" in captured.err


def test_worker_replay_handles_narrow_encoding_stream():
    wp = _load_worker_process()

    class _AsciiOnlyStream:
        encoding = "ascii"

        def __init__(self):
            self.chunks: list[str] = []

        def write(self, text: str) -> int:
            text.encode("ascii")
            self.chunks.append(text)
            return len(text)

        def flush(self) -> None:
            pass

    stream = _AsciiOnlyStream()
    wp._replay_stream(stream, "  [LE] warning — safe fallback\n")
    assert "safe fallback" in "".join(stream.chunks)


def test_enable_worker_faulthandler_guards_unusable_stderr(monkeypatch):
    wp = _load_worker_process()

    monkeypatch.setattr(sys, "stderr", None)
    assert wp.enable_worker_faulthandler() is False

    monkeypatch.setattr(sys, "stderr", io.StringIO())
    assert wp.enable_worker_faulthandler() is False


def test_route_geometry_and_worker_handle_expired_deadline_without_crashing(tmp_path):
    """Expired deadlines return a clean partial result instead of TypeError at route_planner:589."""
    pcb_python = _pcb_workflow_python()
    if pcb_python is None:
        pytest.skip("pcb_workflow tool environment with shapely is not provisioned")

    geo_path = tmp_path / "board.geo.json"
    routes_path = tmp_path / "board.routes.json"
    geo = _minimal_two_pad_geo()
    geo["pre_items"] = [{"type": "track", "net": "PRE", "layer": 0, "a": [1.0, 1.0], "b": [2.0, 1.0]}]
    geo_path.write_text(json.dumps(geo), encoding="utf-8")

    # 1. Direct route_geometry() call with an already-past deadline.
    code = (
        "import json, sys, time; "
        f"sys.path.insert(0, {str(ENGINE_DIR)!r}); "
        "from route_planner import route_geometry; "
        f"geo = json.loads(open({str(geo_path)!r}).read()); "
        "res = route_geometry(geo, deadline=time.monotonic() - 10.0, verbose=False); "
        "print(json.dumps(res))"
    )
    direct = subprocess.run(
        [str(pcb_python), "-c", code],
        capture_output=True,
        text=True,
        check=False,
    )
    assert direct.returncode == 0, direct.stderr
    direct_res = json.loads(direct.stdout)
    assert direct_res["stats"]["attempts"] == 0
    assert direct_res["stats"]["partial"] is True
    assert direct_res["stats"]["termination_reason"] == "board_time_budget_exhausted"
    assert "NET_A" in direct_res["failures"]
    assert direct_res["items"] == geo["pre_items"]

    # 2. Subprocess --geometry-stage entry with 0.0 remaining budget seconds.
    worker_proc = subprocess.run(
        [
            str(pcb_python),
            "-u",
            str(ENGINE_DIR / "lineexplore.py"),
            "--geometry-stage",
            str(geo_path),
            str(routes_path),
            "2.0",
            "0.0",
        ],
        cwd=str(ENGINE_DIR),
        stdin=subprocess.DEVNULL,
        capture_output=True,
        text=True,
        check=False,
    )
    assert worker_proc.returncode == 2, worker_proc.stderr
    worker_res = json.loads(routes_path.read_text(encoding="utf-8-sig"))
    assert worker_res["stats"]["termination_reason"] == "board_time_budget_exhausted"
    assert worker_res["stats"]["partial"] is True
    assert "NET_A" in worker_res["failures"]


def test_geometry_subprocess_routes_cleanly_and_passes_relative_budget(tmp_path):
    """_run_geometry_subprocess routes via file-backed stdio and passes relative budget seconds."""
    pcb_python = _pcb_workflow_python()
    if pcb_python is None:
        pytest.skip("pcb_workflow tool environment with shapely is not provisioned")

    geo_path = tmp_path / "simple.geo.json"
    routes_path = tmp_path / "simple.routes.json"
    geo_path.write_text(json.dumps(_minimal_two_pad_geo()), encoding="utf-8")

    code = "\n".join([
        "import json, sys, time",
        f"sys.path.insert(0, {str(ENGINE_DIR)!r})",
        "import pipeline",
        "captured_cmds = []",
        "orig = pipeline.run_worker_subprocess",
        "def spy(cmd, **kw):",
        "    captured_cmds.append(list(cmd))",
        "    return orig(cmd, **kw)",
        "pipeline.run_worker_subprocess = spy",
        f"geo = json.loads(open({str(geo_path)!r}, encoding='utf-8-sig').read())",
        f"res = pipeline._run_geometry_subprocess(geo, {str(routes_path)!r}, 2.0, deadline=time.monotonic() + 30.0)",
        "budget_arg = float(captured_cmds[0][-1])",
        "print(json.dumps({'failures': res['failures'], 'items': len(res['items']), 'budget_arg': budget_arg}))",
    ])
    proc = subprocess.run(
        [str(pcb_python), "-c", code],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr
    # The final stdout line is our JSON payload (worker [LE] progress precedes it).
    payload = json.loads(proc.stdout.strip().splitlines()[-1])
    assert payload["failures"] == {}
    assert payload["items"] >= 1
    assert 0.0 < payload["budget_arg"] <= 30.0


def test_geometry_subprocess_failure_includes_worker_stderr(tmp_path):
    """Non-zero worker exits surface captured stderr in RuntimeError instead of failing silently."""
    pcb_python = _pcb_workflow_python()
    if pcb_python is None:
        pytest.skip("pcb_workflow tool environment with shapely is not provisioned")

    bad_worker = tmp_path / "failing_worker.py"
    bad_worker.write_text(
        "import sys\nprint('synthetic worker failure', file=sys.stderr)\nsys.exit(1)\n",
        encoding="utf-8",
    )
    routes_path = tmp_path / "fail.routes.json"
    code = "\n".join([
        "import json, sys, time",
        f"sys.path.insert(0, {str(ENGINE_DIR)!r})",
        "import pipeline",
        f"pipeline.WORKER_SCRIPT = {str(bad_worker)!r}",
        f"geo = {json.dumps(_minimal_two_pad_geo())!r}",
        "try:",
        f"    pipeline._run_geometry_subprocess(json.loads(geo), {str(routes_path)!r}, 2.0, deadline=time.monotonic() + 30.0)",
        "except RuntimeError as exc:",
        "    print(str(exc))",
        "    sys.exit(0)",
        "sys.exit(99)",
    ])
    proc = subprocess.run(
        [str(pcb_python), "-c", code],
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr
    assert "geometry stage exited 1" in proc.stdout
    assert "synthetic worker failure" in proc.stdout
