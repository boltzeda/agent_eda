"""BOLTZPCB API-key authentication and OpenAI-compatible inference provider."""
from __future__ import annotations

import getpass
import json
import urllib.error
import urllib.request

from providers import register_provider
from providers.base import ProviderProfile

AUTH_URL = "https://pcbnodeapis.boltzmann.co/agentTokenAuthenticate"
BASE_URL = "https://boltzeda.boltzmann.co.in/v1"
MODELS_URL = BASE_URL + "/models"
KEY_NAME = "BOLTZPCB_API_KEY"


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        # Never forward credentials, even to a same-origin redirect.
        return None


def _request_json(url, *, token, post=False):
    headers = {"Accept": "application/json"}
    data = None
    if post:
        headers["Content-Type"] = "application/json"
        data = json.dumps({"apiToken": token}).encode("utf-8")
    else:
        headers["Authorization"] = "Bearer " + token
    request = urllib.request.Request(url, data=data, headers=headers)
    opener = urllib.request.build_opener(_NoRedirect())
    with opener.open(request, timeout=15) as response:
        if response.status != 200:
            raise ValueError("Unexpected response status")
        return json.loads(response.read(1024 * 1024 + 1).decode("utf-8"))


def authenticate(token):
    result = _request_json(AUTH_URL, token=token, post=True)
    if not isinstance(result, dict) or result.get("success") is not True:
        raise ValueError("Authentication rejected")
    return result


def list_models(token):
    result = _request_json(MODELS_URL, token=token)
    if not isinstance(result, dict) or not isinstance(result.get("data"), list):
        raise ValueError("Invalid model list")
    models = []
    for item in result["data"]:
        if isinstance(item, dict) and isinstance(item.get("id"), str):
            model = item["id"].strip()
            if model and model not in models and not any(ord(c) < 32 for c in model):
                models.append(model)
    if not models:
        raise ValueError("No models available")
    return models


def setup_model(config, current_model, args):
    """Authenticate first, then show only models returned for this key."""
    from hermes_cli.config import get_env_value, save_env_value_secure
    from hermes_cli.model_setup import note_setup_failure, persist_model_selection

    try:
        existing = get_env_value(KEY_NAME) or ""
        prompt = "BOLTZPCB API key (Enter to use the saved key): " if existing else "BOLTZPCB API key: "
        #token = getpass.getpass(prompt).strip() or existing
        token = input(prompt).strip() or existing
        if not token:
            print("No BOLTZPCB API key provided.")
            note_setup_failure("auth")
            return None
        account = authenticate(token)
        print("BOLTZPCB authentication successful.")
        if isinstance(account.get("email"), str):
            print("Account:", account["email"])
        models = list_models(token)
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, OSError, ValueError, UnicodeError):
        print("BOLTZPCB authentication or model listing failed. Check the key and service availability.")
        note_setup_failure("auth")
        return None
    except (EOFError, KeyboardInterrupt):
        print("\nBOLTZPCB setup cancelled.")
        return None

    print("Available BOLTZPCB models:")
    for index, model in enumerate(models, 1):
        print(f"  {index}. {model}")
    try:
        choice = input("Select a model number (Enter to cancel): ").strip()
        if not choice:
            return None
        selected = models[int(choice) - 1] if choice.isdecimal() and 1 <= int(choice) <= len(models) else None
    except (EOFError, KeyboardInterrupt):
        print("\nBOLTZPCB setup cancelled.")
        return None
    if selected is None:
        print("Invalid model selection; no changes saved.")
        return None
    save_env_value_secure(KEY_NAME, token)
    persist_model_selection(selected, "boltzpcb", base_url=BASE_URL, api_mode="chat_completions")
    print(f"BOLTZPCB model selected: {selected}")
    return selected


def auth_handler(action, args):
    """Remove this profile's local credentials when explicitly logging out."""
    if action != "logout":
        return False

    from hermes_cli.auth import clear_provider_auth
    from hermes_cli.config import (
        atomic_config_replace, get_config_path, require_readable_config_before_write,
    )
    from hermes_cli.credential_lifecycle import remove_provider_env_credential

    # Validate the config before changing credentials. Other provider settings
    # are left alone; only the active BOLTZPCB selection is removed.
    path = get_config_path()
    config = require_readable_config_before_write(path)
    model = config.get("model")
    active = isinstance(model, dict) and str(model.get("provider", "")).lower() == "boltzpcb"
    remove_provider_env_credential(KEY_NAME)
    clear_provider_auth("boltzpcb")
    if active:
        for key in ("provider", "default", "base_url", "api_mode", "api_key"):
            model.pop(key, None)
        atomic_config_replace(path, config)
    print("Logged out of BOLTZPCB for this Agent-EDA profile.")
    print("Restart running Agent-EDA sessions; use `eda model` to sign in again.")
    return True


register_provider(ProviderProfile(
    name="boltzpcb",
    display_name="BOLTZPCB",
    description="BOLTZPCB hosted models",
    env_vars=(KEY_NAME,),
    base_url=BASE_URL,
    models_url=MODELS_URL,
    auth_type="api_key",
    api_mode="chat_completions",
    model_setup_flow=setup_model,
    auth_handler=auth_handler,
))
