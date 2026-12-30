"""Isolated worker subprocess execution with file-backed stdio capture.

On Windows (especially with KiCad's bundled Python after ``pcbnew`` loads in
the parent), inheriting raw stdio handles into child workers can fail silently
with exit code 1. Redirecting worker stdin to DEVNULL and stdout/stderr to
temporary files gives every child valid OS handles, avoids pipe-buffer
deadlocks, and preserves full diagnostics when a stage fails.
"""

from __future__ import annotations

import faulthandler
import io
import os
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from typing import Mapping, Sequence


@dataclass(frozen=True)
class WorkerResult:
    """Captured exit status and text output of a router worker subprocess."""

    returncode: int
    stdout: str
    stderr: str

    def error_detail(self, limit: int = 2000) -> str:
        """Return the tail of stderr (falling back to stdout) for diagnostics."""
        text = (self.stderr or self.stdout or "").strip()
        if not text:
            return ""
        return text[-limit:]


def enable_worker_faulthandler() -> bool:
    """Enable faulthandler only when stderr exposes a usable file descriptor."""
    stream = sys.stderr
    if stream is None:
        return False
    try:
        stream.fileno()
        faulthandler.enable(file=stream)
    except (AttributeError, io.UnsupportedOperation, OSError, ValueError):
        return False
    return True


def _replay_stream(stream, text: str) -> None:
    if not text or stream is None:
        return
    try:
        stream.write(text)
        stream.flush()
    except UnicodeEncodeError:
        encoding = getattr(stream, "encoding", None) or "utf-8"
        safe = text.encode(encoding, errors="replace").decode(encoding, errors="replace")
        stream.write(safe)
        stream.flush()
    except OSError:
        pass


DEFAULT_WORKER_TIMEOUT_SECONDS = 600.0


def run_worker_subprocess(
    cmd: Sequence[str],
    *,
    env: Mapping[str, str],
    cwd: str,
    timeout: float = DEFAULT_WORKER_TIMEOUT_SECONDS,
    replay_stdout: bool = True,
    replay_stderr: bool = True,
) -> WorkerResult:
    """Run a router worker with file-backed stdout/stderr and DEVNULL stdin."""
    worker_env = dict(env)
    worker_env.setdefault("PYTHONUTF8", "1")
    worker_env.setdefault("PYTHONIOENCODING", "utf-8:replace")

    with tempfile.TemporaryDirectory(
        prefix="lineexplore-worker-stdio-",
        ignore_cleanup_errors=True,
    ) as stdio_dir:
        stdout_path = os.path.join(stdio_dir, "stdout.log")
        stderr_path = os.path.join(stdio_dir, "stderr.log")
        with open(stdout_path, "wb") as stdout_file, open(stderr_path, "wb") as stderr_file:
            proc = subprocess.run(
                list(cmd),
                env=worker_env,
                cwd=cwd,
                stdin=subprocess.DEVNULL,
                stdout=stdout_file,
                stderr=stderr_file,
                timeout=timeout,
                check=False,
            )
        with open(stdout_path, "r", encoding="utf-8-sig", errors="replace") as f:
            stdout_text = f.read()
        with open(stderr_path, "r", encoding="utf-8-sig", errors="replace") as f:
            stderr_text = f.read()

    if replay_stdout:
        _replay_stream(sys.stdout, stdout_text)
    if replay_stderr:
        _replay_stream(sys.stderr, stderr_text)

    return WorkerResult(
        returncode=proc.returncode,
        stdout=stdout_text,
        stderr=stderr_text,
    )
