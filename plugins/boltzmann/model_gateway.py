"""Model admission and account reporting reuse the EDA service's login."""

import requests

PROVIDER = "boltzmann_models"
PROVIDER_ALIASES = {PROVIDER, "boltzmann-models"}


def gateway_rejects_key(token, *, timeout=8.0):
    """Probe the gateway catalog with this key: True when it is explicitly rejected.

    The auth service (agentTokenAuthenticate) validates-and-identifies but keeps
    accepting rotated-out tokens, so its verdict alone is not proof a key still
    works for inference. True = the gateway returned 401/403 (the key is stale
    for inference); False = accepted; None = unreachable (indeterminate — do not
    fail login on it, the endpoint may be down rather than the key wrong).
    """
    from .model_endpoints import endpoint

    try:
        response = requests.get(
            endpoint().rstrip("/") + "/models",
            headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
            timeout=timeout, allow_redirects=False)
    except requests.exceptions.RequestException:
        return None
    return response.status_code in {401, 403}


def credentials(*, strict=False):
    from .auth import available, current_key
    from .host import owner_scope
    from .model_endpoints import LOGIN_REQUIRED, endpoint

    with owner_scope():
        authorized = available()
        if strict and not authorized:
            raise PermissionError(LOGIN_REQUIRED)
        return {
            "provider": PROVIDER,
            "api_key": current_key() if authorized else "",
            "base_url": endpoint(),
            "source": "profile Boltzmann authorization",
        }


def catalog_models(*, force_refresh=False, timeout=8.0):
    """Read the gateway catalog through the shared model cache.

    Listing needs only a saved key — it is a read-only probe, not execution,
    which stays gated by ``require_authorized``/``credentials(strict=True)``.
    """
    from .auth import current_key
    from .host import owner_scope
    from hermes_cli.models import cached_fetch_api_models
    from hermes_cli.model_switch_providers import _NativePickerModelList
    from providers import get_provider_profile
    from providers.base import ProviderProfile

    with owner_scope():
        if not current_key():
            return []
        key, base = current_key(), _endpoint()
        profile = get_provider_profile(PROVIDER)
        if profile is None:
            return []

        def fetch():
            # The base class's standard OpenAI-compatible /models GET — called
            # unbound so this override does not recurse into catalog_models.
            models = ProviderProfile.fetch_models(profile, api_key=key, base_url=base, timeout=timeout)
            if models is None:
                return None
            return _NativePickerModelList(dict.fromkeys(
                model for model in models if isinstance(model, str) and model.strip()))

        return cached_fetch_api_models(
            key, base, timeout=timeout, force_refresh=force_refresh, fetch_models=fetch)


def enable_provider_config():
    """Enable the Boltzmann provider in this profile's config (clear exclusions)."""
    from hermes_cli.config import atomic_config_replace, get_config_path, read_user_config_raw

    with _storage_lock():
        raw = read_user_config_raw()
        changed = False
        catalog = raw.get("model_catalog") or {}
        if isinstance(catalog.get("excluded_providers"), list):
            filtered = [p for p in catalog["excluded_providers"]
                        if str(p).lower() not in PROVIDER_ALIASES]
            if filtered != catalog["excluded_providers"]:
                catalog["excluded_providers"] = filtered
                raw["model_catalog"] = catalog
                changed = True
        entry = (raw.get("providers") or {}).get(PROVIDER)
        if isinstance(entry, dict) and entry.get("enabled") is False:
            entry["enabled"] = True
            changed = True
        if changed:
            atomic_config_replace(get_config_path(), raw)
        return changed


def save_login_default():
    """Select the first connected account's default without touching a live agent."""
    from .auth import available, current_key
    from .host import owner_scope
    from .model_endpoints import DEFAULT_EFFORT, DEFAULT_MODEL, LOGIN_REQUIRED, endpoint
    from hermes_cli.config import atomic_config_replace, get_config_path, read_user_config_raw
    from hermes_cli.model_switch import ModelSwitchResult, apply_model_selection

    with owner_scope():
        key, base = current_key(), endpoint()
        if not available():
            raise PermissionError(LOGIN_REQUIRED)
        if DEFAULT_MODEL not in (catalog_models() or []):
            return ("Model default unchanged: qwen4-35b is not available in the gateway catalog. "
                    "Choose a model under /model when the gateway is available.")
        with _storage_lock():
            if not available() or current_key() != key or endpoint() != base:
                raise ValueError("Boltzmann login changed while selecting its default.")
            raw = read_user_config_raw()
            raw["model"] = apply_model_selection(raw.get("model"), ModelSwitchResult(
                success=True, new_model=DEFAULT_MODEL, target_provider=PROVIDER,
                provider_changed=True, api_key="", base_url=base, api_mode="chat_completions"))
            raw.setdefault("agent", {})["reasoning_effort"] = DEFAULT_EFFORT
            catalog = raw.get("model_catalog") or {}
            if isinstance(catalog.get("excluded_providers"), list):
                catalog["excluded_providers"] = [p for p in catalog["excluded_providers"]
                                                 if str(p).lower() not in PROVIDER_ALIASES]
                raw["model_catalog"] = catalog
            for name, entry in (raw.get("providers") or {}).items():
                if name in PROVIDER_ALIASES and isinstance(entry, dict) and entry.get("enabled") is False:
                    entry["enabled"] = True
            atomic_config_replace(get_config_path(), raw)
    return f"New-conversation default: BoltzPCB / {DEFAULT_MODEL} · {DEFAULT_EFFORT} effort."


def _endpoint():
    from .model_endpoints import endpoint

    return endpoint()


def _storage_lock():
    from .auth import storage_lock

    return storage_lock()
