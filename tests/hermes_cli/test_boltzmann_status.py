"""Status reads owning-profile credentials without changing login or session state."""

import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from plugins.boltzmann import authentication


class Response:
    def __init__(self, code=200, payload=None):
        self.status_code = code
        self._body = json.dumps(payload if payload is not None else {
            "success": True, "message": "Authentication successful",
            "userId": "u1", "email": "eda@example.test"})

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

    def iter_content(self, chunk_size):
        yield self._body.encode()


def _render(output):
    """Render the rich objects the CLI printed into plain text for assertions."""
    from io import StringIO
    from rich.console import Console

    console = Console(file=StringIO(), width=120, highlight=False, color_system=None)
    for part in output:
        console.print(part)
    return console.file.getvalue()


@pytest.fixture
def profile_env(tmp_path, monkeypatch):
    home = tmp_path / ".hermes"
    home.mkdir()
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    monkeypatch.setenv("HERMES_HOME", str(home))
    return home


def test_status_is_read_only_and_profile_scoped(tmp_path, monkeypatch, profile_env):
    from hermes_cli import boltzmann_status
    from hermes_cli.boltzmann_setup import run as login_run
    from hermes_cli.skin_engine import init_skin_from_config
    from hermes_constants import reset_hermes_home_override, set_hermes_home_override
    from plugins.boltzmann.auth import available

    monkeypatch.setattr(authentication.requests, "post", lambda url, **kw: Response())
    main = Path.home()
    home_a, home_b = main / "profiles" / "a", main / "profiles" / "b"
    for home in (main, home_a, home_b):
        home.mkdir(parents=True, exist_ok=True)
        (home / "config.yaml").write_text("model: {}\n")
    token_a = set_hermes_home_override(home_a)
    try:
        init_skin_from_config({})
        monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                            lambda *a, **k: "profile-a-key")
        assert "[boltz-pcb_login] SAVED" in login_run(SimpleNamespace(_agent_running=False), "")
        # Pre-create B's state lock before the read-only snapshot.
        token_b = set_hermes_home_override(home_b)
        try:
            init_skin_from_config({})
            available()
        finally:
            reset_hermes_home_override(token_b)

        calls = []

        def post(url, **kwargs):
            calls.append(kwargs["json"]["token"])
            assert url == authentication.AUTHENTICATE_URL
            assert kwargs["allow_redirects"] is False
            assert kwargs["timeout"] == authentication.TIMEOUT_SECONDS
            return Response()

        monkeypatch.setattr(authentication.requests, "post", post)
        output: list = []
        cli = SimpleNamespace(_console_print=output.append, _agent_running=False)
        before_files = {p: p.read_bytes() for p in main.rglob("*") if p.is_file()}
        for home in (home_a, home_b, home_a):
            token = set_hermes_home_override(home)
            try:
                boltzmann_status.run(cli, "/boltz-pcb_status")
            finally:
                reset_hermes_home_override(token)
        # Exactly one service verification per logged-in profile render.
        assert calls == ["profile-a-key", "profile-a-key"]
        # Read-only: no file under the home changed and nothing was printed into a session.
        assert {p: p.read_bytes() for p in main.rglob("*") if p.is_file()} == before_files
    finally:
        reset_hermes_home_override(token_a)


def test_inline_arguments_are_rejected():
    from hermes_cli import boltzmann_status

    output: list = []
    cli = SimpleNamespace(_console_print=output.append)
    boltzmann_status.run(cli, "/boltz-pcb_status extra")
    assert "Usage: /boltz-pcb_status" in output[0]


def test_unconfigured_profile_reports_not_logged_in(monkeypatch):
    from hermes_cli import boltzmann_status
    from hermes_cli.skin_engine import init_skin_from_config
    from plugins.boltzmann.auth import authorize_saved_key

    init_skin_from_config({})
    monkeypatch.setattr(authentication.requests, "post",
                        lambda url, **kw: (_ for _ in ()).throw(AssertionError("no key: no service call")))
    output: list = []
    cli = SimpleNamespace(_console_print=output.append)
    boltzmann_status.run(cli, "/boltz-pcb_status")
    rendered = _render(output)
    assert "Not logged in" in rendered
    assert "/boltz-pcb_login" in rendered


def test_key_changed_during_verification_is_reported(monkeypatch):
    """A rotation between the key read and the verdict must never show a stale account."""
    from hermes_cli import boltzmann_status
    from hermes_cli.skin_engine import init_skin_from_config
    from plugins.boltzmann import auth
    from plugins.boltzmann.auth import authorize_saved_key

    init_skin_from_config({})
    monkeypatch.setattr(auth, "current_key", lambda: "captured-key")
    authorize_saved_key()

    state = {"rotated": False}
    real_current_key = auth.current_key

    def rotating_key():
        return "rotated-key" if state["rotated"] else real_current_key()

    def rotating_post(url, **kwargs):
        # The key rotates while the verification request is in flight.
        state["rotated"] = True
        return Response()

    monkeypatch.setattr(authentication.requests, "post", rotating_post)
    monkeypatch.setattr(auth, "current_key", rotating_key)
    output: list = []
    cli = SimpleNamespace(_console_print=output.append)
    boltzmann_status.run(cli, "/boltz-pcb_status")
    rendered = _render(output)
    assert "Login changed during verification" in rendered
