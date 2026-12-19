"""Gateway URL, model and reasoning-effort constants; endpoint resolution."""

PUBLIC_BASE_URL = "https://boltzeda.boltzmann.co.in/v1"
DEFAULT_MODEL = "qwen4-35b"
DEFAULT_EFFORT = "medium"
REASONING_MODELS = ("qwen4-35b",)
REASONING_EFFORTS = ("low", "medium", "high")

LOGIN_REQUIRED = ("You are not authorized to use Boltzmann models in this profile. "
                  "Run /boltz-pcb_login to connect your account.")


def reasoning_efforts(model):
    """Gateway-confirmed controls; other gateway routes keep server-managed effort."""
    return REASONING_EFFORTS if model in REASONING_MODELS else ()


def endpoint():
    from urllib.parse import urlsplit

    from hermes_cli.config import read_user_config_raw

    config = read_user_config_raw()
    value = config.get("providers", {}).get("boltzmann_models", {}).get("base_url", "")
    model = config.get("model", {})
    if (not value and isinstance(model, dict)
            and model.get("provider") in {"boltzmann_models", "boltzmann-models"}):
        value = model.get("base_url", "")
    value = (value or PUBLIC_BASE_URL).strip().rstrip("/")
    parsed = urlsplit(value)
    if (parsed.scheme not in {"http", "https"}
            or not parsed.hostname
            or parsed.username
            or parsed.password
            or parsed.query
            or parsed.fragment):
        raise ValueError("Boltzmann model base URL must be an HTTP(S) endpoint without credentials, query or fragment.")
    return value
