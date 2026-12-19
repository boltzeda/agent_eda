"""CLI entry point for /boltz-pcb_login — available even when the runtime plugin is not loaded."""

KEY_NAME = "BOLTZMANN_API_KEY"


def run(cli, raw_args, *, report=None):
    def finish(message):
        if report is not None:
            report(message)
        return message

    words = raw_args.strip().split()
    if any(word != "--replace" for word in words):
        return finish("Usage: /boltz-pcb_login. Enter keys only in the masked prompt.")
    if getattr(cli, "_agent_running", False):
        return finish("[boltz-pcb_login] Finish or cancel the current turn before configuring Boltzmann.")

    from plugins.boltzmann.auth import (KEY_NAME, authorize_saved_key, available,
                                        authenticate_api_key, current_key, fingerprint,
                                        save_secret)
    from plugins.boltzmann.model_gateway import (enable_provider_config,
                                                 gateway_rejects_key, save_login_default)

    was_connected = available()
    verification = None
    verified_fingerprint = None
    reuse = bool(current_key()) and "--replace" not in words

    def validate(value):
        nonlocal verification, verified_fingerprint
        verification = authenticate_api_key(value)
        if not verification.authenticated:
            return False
        # The auth service keeps accepting rotated-out tokens; only the model
        # gateway knows whether this key still works for inference. An explicit
        # rejection fails login here — never saved, caught before the first 401.
        rejected = gateway_rejects_key(value.strip())
        if rejected:
            from plugins.boltzmann.authentication import AuthenticationResult

            verification = AuthenticationResult(
                False, "The auth service accepted the key, but the model gateway rejected it. "
                "The key is outdated for inference — request a fresh key and try again. Nothing was saved.",
                failure_kind="gateway_rejected", status_code=401)
            return False
        verified_fingerprint = fingerprint(value.strip())
        return True

    try:
        if reuse:
            if not validate(current_key()):
                detail = verification.message if verification else "Verification failed."
                return finish("[boltz-pcb_login] FAILED. Existing key and authorization are unchanged. " + detail)
        else:
            from hermes_cli.secret_prompt import masked_secret_prompt

            value = masked_secret_prompt("Enter your Boltzmann API key (hidden, empty Enter to cancel): ")
            if not value.strip():
                return finish("[boltz-pcb_login] CANCELLED. Existing authorization is unchanged.")
            if not validate(value):
                detail = verification.message if verification else "Key not validated."
                return finish("[boltz-pcb_login] FAILED. No new authorization granted. " + detail)
            # Each step takes its own profile lock (enable_provider_config re-enters
            # storage_lock internally, so the group must not be wrapped in one).
            save_secret(KEY_NAME, value.strip())
            enable_provider_config()
    except (KeyboardInterrupt, EOFError):
        return finish("[boltz-pcb_login] CANCELLED during credential capture or verification. No new authorization granted. "
                      "If interrupted while saving, check this profile's credential storage before retrying.")
    except (OSError, ValueError):
        return finish("[boltz-pcb_login] FAILED during credential capture/storage. No new authorization granted. "
                      "Check credential storage permissions.")
    try:
        authorize_saved_key(expected_fingerprint=verified_fingerprint)
    except (KeyboardInterrupt, EOFError):
        return finish("[boltz-pcb_login] CANCELLED while enabling. A key may be retained; settings may be partially updated. "
                      "Activation was not confirmed. Run /boltz-pcb_login to review and retry.")
    except ValueError as exc:
        return finish((verification.account_summary() if verification else "")
                      + f"\n[boltz-pcb_login] FAILED while enabling: {exc} "
                      "If another process changed the key after verification, verify the current key again. "
                      "Check profile write permissions and run /boltz-pcb_login again.")
    summary = verification.account_summary() if verification is not None else "Authenticated with Boltzmann."
    message = summary + "\n[boltz-pcb_login] SAVED. Enabled. Available automatically in your next session."
    if not was_connected:
        import requests

        try:
            message += "\n" + save_login_default()
        except (OSError, ValueError, KeyError, PermissionError,
                requests.exceptions.RequestException):
            message += ("\nBoltzmann is connected, but its model default could not be saved. "
                        "Choose a model with /model.")
    return finish(message)


def logout(cli, raw_args, *, report=None):
    """Remove this profile's saved Boltzmann key and authorization receipt."""
    def finish(message):
        if report is not None:
            report(message)
        return message

    if raw_args.strip():
        return finish("Usage: /boltz-pcb_logout.")

    from hermes_cli.config import read_user_config_raw, remove_env_value
    from hermes_cli.plugins_state import PluginState
    from plugins.boltzmann.auth import KEY_NAME, available, current_key

    had_key = bool(current_key())
    was_authorized = available()
    if not had_key and not was_authorized:
        return finish("[boltz-pcb_logout] Not logged in for this profile. Nothing to remove.")

    if had_key:
        remove_env_value(KEY_NAME)
    PluginState("boltzmann").set("authorization", "")
    if had_key and current_key():
        return finish("[boltz-pcb_logout] FAILED. The key could not be removed from this profile's "
                      "credential storage. The authorization record was cleared; remove "
                      "BOLTZMANN_API_KEY from the profile .env manually and re-run this command.")
    message = "[boltz-pcb_logout] SAVED. The key and this profile's authorization were removed."
    provider = str((read_user_config_raw().get("model") or {}).get("provider") or "").lower()
    if provider in {"boltzmann_models", "boltzmann-models"}:
        message += ("\nThe default model still points at the BoltzPCB provider; choose another "
                    "with /model before starting a new conversation.")
    return finish(message)
