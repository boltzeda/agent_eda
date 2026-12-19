"""BoltzPCB provider surface: curated floor, key-gated live listing, per-model reasoning."""

import pytest

from providers import get_provider_profile


GATEWAY_MODELS = ["deepseek-v4.1-flash-1214", "qwen4-35b", "discoveryrsi-q4ks",
                  "inkling", "glm-5.3", "glm-5.3-flash", "glm-5.4"]


def _profile():
    return get_provider_profile("boltzmann_models")


def test_provider_is_registered_with_the_boltzpcb_label():
    from hermes_cli.providers import get_label

    profile = _profile()
    assert profile is not None
    assert profile.display_name == "BoltzPCB"
    assert get_label("boltzmann_models") == "BoltzPCB"


def test_curated_floor_lists_every_gateway_model():
    """The locked/cold picker row still shows the gateway's model family, never an empty one."""
    profile = _profile()
    assert set(GATEWAY_MODELS) <= set(profile.fallback_models)


def test_listing_works_with_only_a_saved_key(monkeypatch):
    """A read-only catalog probe needs the key, not the login receipt — the picker shows the
    live /v1/models list for anyone who has logged in or set the key by hand."""
    from providers.base import ProviderProfile

    monkeypatch.setattr(ProviderProfile, "fetch_models",
                        lambda self, **kw: list(GATEWAY_MODELS))
    from plugins.boltzmann.auth import authorize_saved_key, available, current_key, save_secret
    from plugins.boltzmann.model_gateway import catalog_models

    save_secret("BOLTZMANN_API_KEY", "listing-key")
    monkeypatch.setattr("plugins.boltzmann.authentication.requests.post", lambda *a, **k: (_ for _ in ()).throw(
        AssertionError("listing must not consume a service verification")))
    assert current_key() == "listing-key"
    assert available() is False  # no receipt yet — execution stays locked
    assert catalog_models() == GATEWAY_MODELS


def test_listing_without_any_key_is_empty():
    from plugins.boltzmann.model_gateway import catalog_models

    assert catalog_models() == []


def test_fetch_models_override_guards_the_endpoint_base(monkeypatch):
    from providers.base import ProviderProfile

    monkeypatch.setattr(ProviderProfile, "fetch_models",
                        lambda self, **kw: list(GATEWAY_MODELS))
    from plugins.boltzmann.auth import save_secret

    save_secret("BOLTZMANN_API_KEY", "listing-key")
    profile = _profile()
    assert profile.fetch_models(base_url="https://other.example/v1") == []
    assert profile.fetch_models(base_url="https://boltzeda.boltzmann.co.in/v1") == GATEWAY_MODELS


def test_reasoning_efforts_are_declared_per_model():
    profile = _profile()
    assert profile.supported_reasoning_efforts("qwen4-35b") == ("low", "medium", "high")
    assert profile.supported_reasoning_efforts("deepseek-v4.1-flash-1214") == ()
    assert profile.supported_reasoning_efforts("glm-5.3") == ()


def test_reasoning_effort_reaches_the_wire_only_for_reasoning_models():
    profile = _profile()
    _, extras = profile.build_api_kwargs_extras(
        reasoning_config={"enabled": True, "effort": "high"}, model="qwen4-35b")
    assert extras == {"reasoning_effort": "high"}
    # Other gateway models keep server-managed effort: nothing injected on the wire.
    _, extras = profile.build_api_kwargs_extras(
        reasoning_config={"enabled": True, "effort": "high"}, model="deepseek-v4.1-flash-1214")
    assert extras == {}
