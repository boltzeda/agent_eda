"""Profile-local authorization granted only by the reviewed /boltz-pcb_login flow."""

import hashlib
import hmac

KEY_NAME = "BOLTZMANN_API_KEY"
AUTH_MESSAGE = "Boltzmann is locked. Run /boltz-pcb_login in this profile and enter a valid API key."


def _profile_context():
    from hermes_constants import display_hermes_home, get_hermes_home

    home = get_hermes_home()
    return (f"Active profile: {profile_label(home)}. Resolved HERMES_HOME: {display_hermes_home(home)}. "
            f"Profile .env location: {home / '.env'}.")


def profile_label(home=None):
    from .host import profile_label as _label

    return _label(home)


def current_key():
    # Read the owning profile, never a different profile's inherited process env.
    # Re-reading also notices local key removal/rotation between calls.
    from agent.secret_scope import build_profile_secret_scope
    from hermes_constants import get_hermes_home

    return (build_profile_secret_scope(get_hermes_home()).get(KEY_NAME) or "").strip()


def fingerprint(key):
    from hermes_constants import hermes_home_key

    return hashlib.sha256(f"{hermes_home_key()}\0{key}".encode()).hexdigest()


def available():
    """Cheap discovery gate; execution independently revalidates with the service."""
    from hermes_cli.plugins_state import PluginState

    key = current_key()
    if not key:
        return False
    try:
        receipt = PluginState("boltzmann").get("authorization", "")
    except RuntimeError:
        return False
    return isinstance(receipt, str) and hmac.compare_digest(receipt, fingerprint(key))


def authorize_saved_key(*, expected_fingerprint=None):
    """Called only after the secure prompt validated and persisted the supplied key."""
    from hermes_cli.plugins_state import PluginState

    key = current_key()
    if not key:
        raise ValueError("No saved Boltzmann credential")
    verified = fingerprint(key)
    if expected_fingerprint is not None and not hmac.compare_digest(verified, expected_fingerprint):
        raise ValueError("Boltzmann key changed after verification. Verify the current key before authorizing it.")
    PluginState("boltzmann").set("authorization", verified)


def storage_lock():
    """Serialize credential/config read-modify-write for the active profile."""
    from contextlib import contextmanager

    @contextmanager
    def _lock():
        from hermes_cli.config import _CONFIG_LOCK, get_config_path
        from hermes_cli.plugins_state import _locked_plugin_state

        with _locked_plugin_state(get_config_path()), _CONFIG_LOCK:
            yield

    return _lock()


def save_secret(key, value):
    """Persist a profile-scoped secret to the profile .env; never logs the value."""
    from hermes_cli.config import save_env_value_secure

    return save_env_value_secure(key, value)


def authenticate_api_key(token=None):
    """Account details from the same verifier used by execution gates."""
    from .authentication import authenticate

    return authenticate(current_key() if token is None else token)


def validate_api_key(token=None) -> bool:
    """Boolean admission check for callers which do not display account details."""
    return authenticate_api_key(token).authenticated


def require_authorized():
    key = current_key()
    context = _profile_context()
    if not key:
        raise PermissionError(
            f"No Boltzmann API key is configured in this profile's credential scope. {context} "
            "Keys from main or other profiles are not used as a fallback. "
            f"{AUTH_MESSAGE} The requested operation was not started."
        )
    if not available():
        raise PermissionError(
            f"A Boltzmann API key is configured, but its profile authorization record is missing, "
            f"unreadable, or does not match. {context} {AUTH_MESSAGE} "
            "The requested operation was not started."
        )
    if not validate_api_key(key):
        raise PermissionError(
            f"A Boltzmann API key is configured and locally authorized. {context} "
            "The service credential check did not succeed; this is NOT a missing-key diagnosis. "
            "The check may have failed due to authorization, connectivity, or a service response error. "
            "The requested operation was not started. "
            "Check service connectivity and credential validity before retrying."
        )
    return key
