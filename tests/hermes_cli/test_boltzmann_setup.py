"""Login flow: masked capture, validate-before-save, profile authorization, first-login default."""

import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from plugins.boltzmann import authentication


class Response:
    def __init__(self, code=200, payload=None):
        self.status_code = code
        self._payload = payload if payload is not None else {
            "success": True, "message": "Authentication successful",
            "userId": "u1", "email": "eda@example.test"}
        self._body = json.dumps(self._payload)

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

    def iter_content(self, chunk_size):
        yield self._body.encode()


@pytest.fixture
def gateway(monkeypatch):
    """Success responses from both the auth service and the model catalog."""
    monkeypatch.setattr(authentication.requests, "post", lambda url, **kw: Response())
    from plugins.boltzmann import model_gateway as _mg

    monkeypatch.setattr(_mg.requests, "get",
                        lambda url, **kw: SimpleNamespace(status_code=200))
    monkeypatch.setattr("providers.base.ProviderProfile.fetch_models",
                        lambda self, **kw: ["qwen4-35b"])


def _ok_cli():
    return SimpleNamespace(_agent_running=False)


def test_command_is_registered_and_routes_to_the_mixin():
    from hermes_cli.commands import COMMANDS, resolve_command

    for text in ("/boltz-pcb_login", "/BOLTZ-PCB_LOGIN", "/boltz-pcb_status",
                 "/Boltz-pcb_status", "/boltz-pcb_logout", "/BOLTZ-PCB_LOGOUT"):
        assert resolve_command(text) is not None, text
    assert {"/boltz-pcb_login", "/boltz-pcb_status", "/boltz-pcb_logout"} <= set(COMMANDS)
    from hermes_cli.cli_commands_mixin import CLICommandsMixin

    assert hasattr(CLICommandsMixin, "_handle_boltz_pcb_login_command")
    assert hasattr(CLICommandsMixin, "_handle_boltz_pcb_status_command")
    assert hasattr(CLICommandsMixin, "_handle_boltz_pcb_logout_command")


def test_inline_arguments_are_rejected_without_prompting(monkeypatch):
    from hermes_cli import boltzmann_setup

    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: (_ for _ in ()).throw(AssertionError("must not prompt")))
    message = boltzmann_setup.run(_ok_cli(), "sk-paste-my-key")
    assert "Usage: /boltz-pcb_login" in message
    assert "masked prompt" in message


def test_login_saves_authorizes_and_sets_first_login_default(gateway, monkeypatch):
    from hermes_cli import boltzmann_setup
    from hermes_cli.config import read_user_config_raw
    from hermes_cli.plugins_state import PluginState
    from plugins.boltzmann.auth import fingerprint, current_key

    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: "fixture-key-123")
    cli = _ok_cli()
    message = boltzmann_setup.run(cli, "")
    assert "[boltz-pcb_login] SAVED" in message
    assert "eda@example.test" in message
    assert "✓ Boltzmann account" in message
    # The key is in the profile .env scope and authorized under its fingerprint.
    assert current_key() == "fixture-key-123"
    receipt = PluginState("boltzmann").get("authorization", "")
    assert receipt == fingerprint("fixture-key-123")
    # First login selected the platform default for new conversations.
    raw = read_user_config_raw()
    assert raw["model"].get("provider") in {"boltzmann_models", "boltzmann-models"}
    assert raw["model"].get("base_url") == "https://boltzeda.boltzmann.co.in/v1"
    assert raw["agent"]["reasoning_effort"] == "medium"


def test_relogin_reuses_saved_key_without_prompting(gateway, monkeypatch):
    from hermes_cli import boltzmann_setup
    from plugins.boltzmann.auth import authorize_saved_key, current_key

    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: "fixture-key-123")
    boltzmann_setup.run(_ok_cli(), "")
    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: (_ for _ in ()).throw(AssertionError("must not prompt again")))
    message = boltzmann_setup.run(_ok_cli(), "")
    assert "[boltz-pcb_login] SAVED" in message
    assert current_key() == "fixture-key-123"
    # --replace prompts for a new key even when one is saved.
    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: "replacement-key")
    message = boltzmann_setup.run(_ok_cli(), "--replace")
    assert "[boltz-pcb_login] SAVED" in message
    assert current_key() == "replacement-key"


def test_empty_prompt_entry_cancels_without_granting(gateway, monkeypatch):
    from hermes_cli import boltzmann_setup
    from plugins.boltzmann.auth import available

    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt", lambda *a, **k: "")
    message = boltzmann_setup.run(_ok_cli(), "")
    assert "CANCELLED" in message
    assert available() is False


def test_eof_during_capture_cancels_cleanly(monkeypatch):
    from hermes_cli import boltzmann_setup

    def raise_eof(*a, **k):
        raise EOFError()

    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt", raise_eof)
    message = boltzmann_setup.run(_ok_cli(), "")
    assert "CANCELLED" in message
    assert "No new authorization granted" in message


def test_failed_service_verification_saves_nothing(monkeypatch):
    from hermes_cli import boltzmann_setup
    from plugins.boltzmann.auth import available, current_key

    monkeypatch.setattr(authentication.requests, "post",
                        lambda url, **kw: Response(code=403))
    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: "bad-key")
    message = boltzmann_setup.run(_ok_cli(), "")
    assert "[boltz-pcb_login] FAILED" in message
    assert available() is False
    assert current_key() == ""


def test_profiles_are_isolated(gateway, monkeypatch, tmp_path):
    """A login bound to profile A is invisible from profile B (A→B→A)."""
    from hermes_cli import boltzmann_setup
    from hermes_constants import reset_hermes_home_override, set_hermes_home_override
    from plugins.boltzmann.auth import available, current_key

    home = tmp_path / ".hermes"
    home.mkdir()
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    monkeypatch.setenv("HERMES_HOME", str(home))
    main = Path.home()
    home_a, home_b = main / "profiles" / "a", main / "profiles" / "b"
    for home in (home_a, home_b):
        home.mkdir(parents=True, exist_ok=True)

    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: "profile-a-key")
    token = set_hermes_home_override(home_a)
    try:
        assert "[boltz-pcb_login] SAVED" in boltzmann_setup.run(_ok_cli(), "")
        assert current_key() == "profile-a-key"
        token_b = set_hermes_home_override(home_b)
        try:
            assert current_key() == ""
            assert available() is False
        finally:
            reset_hermes_home_override(token_b)
        assert current_key() == "profile-a-key"
    finally:
        reset_hermes_home_override(token)


def test_logout_rejects_inline_arguments():
    from hermes_cli import boltzmann_setup

    message = boltzmann_setup.logout(_ok_cli(), "extra")
    assert "Usage: /boltz-pcb_logout" in message


def test_logout_when_not_logged_in_reports_nothing_to_remove():
    from hermes_cli import boltzmann_setup

    message = boltzmann_setup.logout(_ok_cli(), "")
    assert "Not logged in" in message


def test_logout_removes_key_and_authorization(gateway, monkeypatch):
    from hermes_cli import boltzmann_setup
    from plugins.boltzmann.auth import available, current_key

    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: "logout-key-123")
    assert "[boltz-pcb_login] SAVED" in boltzmann_setup.run(_ok_cli(), "")
    assert available() is True

    message = boltzmann_setup.logout(_ok_cli(), "")
    assert "[boltz-pcb_logout] SAVED" in message
    assert current_key() == ""
    assert available() is False
    # The default-model note is honest: login set boltzmann as the new-conversation default.
    assert "/model" in message
    # A second logout is a no-op.
    assert "Not logged in" in boltzmann_setup.logout(_ok_cli(), "")


def test_login_refuses_a_key_the_gateway_rejects(monkeypatch):
    """A rotated-out token passes the auth service but fails inference — login must catch it."""
    from hermes_cli import boltzmann_setup
    from plugins.boltzmann.auth import available, current_key

    monkeypatch.setattr(authentication.requests, "post", lambda url, **kw: Response())
    from plugins.boltzmann import model_gateway as _mg

    monkeypatch.setattr(_mg.requests, "get",
                        lambda url, **kw: SimpleNamespace(status_code=401))
    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: "outdated-but-auth-valid-key")
    message = boltzmann_setup.run(_ok_cli(), "")
    assert "FAILED" in message
    assert "gateway rejected" in message
    assert "fresh key" in message
    assert "Nothing was saved" in message
    assert current_key() == ""
    assert available() is False


def test_login_survives_an_unreachable_gateway(monkeypatch):
    """Gateway down at login time is indeterminate, not a wrong key: save and go on."""
    import requests as requests_module

    from hermes_cli import boltzmann_setup
    from plugins.boltzmann.auth import current_key

    monkeypatch.setattr(authentication.requests, "post", lambda url, **kw: Response())
    from plugins.boltzmann import model_gateway as _mg

    def unreachable(url, **kwargs):
        raise requests_module.exceptions.ConnectionError()

    monkeypatch.setattr(_mg.requests, "get", unreachable)
    monkeypatch.setattr("hermes_cli.secret_prompt.masked_secret_prompt",
                        lambda *a, **k: "offline-time-key")
    message = boltzmann_setup.run(_ok_cli(), "")
    assert "[boltz-pcb_login] SAVED" in message
    assert current_key() == "offline-time-key"
