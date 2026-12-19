"""Gateway-discovered EDA models with profile-local authorization."""

from plugins.boltzmann.model_endpoints import PUBLIC_BASE_URL
from providers import register_provider
from providers.base import ProviderProfile


class BoltzmannModels(ProviderProfile):
    def fetch_models(self, *, api_key=None, base_url=None, timeout=8.0):
        from plugins.boltzmann.model_gateway import _endpoint, catalog_models
        from plugins.boltzmann.host import owner_scope

        with owner_scope():
            if base_url and str(base_url).rstrip("/") != _endpoint():
                return []
            return catalog_models(timeout=timeout)

    def supported_reasoning_efforts(self, model=None):
        from plugins.boltzmann.model_endpoints import reasoning_efforts

        return reasoning_efforts(model)

    def build_api_kwargs_extras(self, *, reasoning_config=None, model=None, **kwargs):
        from agent.reasoning_effort import clamp_effort, requested_effort

        supported = self.supported_reasoning_efforts(model)
        effort = clamp_effort(requested_effort(reasoning_config), supported) if supported else None
        return {}, {"reasoning_effort": effort} if effort else {}


def classify(error, **context):
    # An explicit platform route must not rotate onto another account/provider.
    status = context.get("status_code")
    if isinstance(error, PermissionError) or status in {401, 403}:
        return {
            "reason": "auth_permanent",
            "retryable": False,
            "should_rotate_credential": False,
            "should_fallback": False,
        }
    if status == 402:
        return {
            "reason": "billing",
            "retryable": False,
            "should_rotate_credential": False,
            "should_fallback": False,
        }
    return None


register_provider(
    BoltzmannModels(
        name="boltzmann_models",
        aliases=("boltzmann-models",),
        display_name="BoltzPCB",
        description="BoltzPCB hosted models — deepseek-v4.1, qwen4-35b, GLM-5.x, inkling and "
                    "more, listed live from the gateway; /boltz-pcb_login in this profile",
        signup_url="https://app.boltzmann.co/home",
        env_vars=("BOLTZMANN_API_KEY",),
        base_url=PUBLIC_BASE_URL,
        api_mode="chat_completions",
        fallback_models=(
            "deepseek-v4.1-flash-1214", "qwen4-35b", "discoveryrsi-q4ks",
            "inkling", "glm-5.3", "glm-5.3-flash", "glm-5.4"),
        supports_health_check=False,
        supports_streaming=False,
        supports_model_listing=True,
        classify_api_error=classify,
    )
)
