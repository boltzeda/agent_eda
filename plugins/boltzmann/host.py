"""Profile home and runtime scope helpers for the Boltzmann login and gateway.

One process may serve many profiles; module globals and import-time values hold
the launch profile's, so every credential/config read in this package runs
inside ``owner_scope()`` which binds the owning profile's home and secret scope
explicitly.
"""

from contextlib import contextmanager
from pathlib import Path


def profile_label(home=None):
    from hermes_constants import get_hermes_home, profile_name_for_home

    name = profile_name_for_home(home or get_hermes_home())
    return "main (default)" if name == "default" else name or "custom HERMES_HOME"


def owner_home():
    from hermes_constants import get_hermes_home

    return get_hermes_home().resolve()


@contextmanager
def owner_scope(expected=None):
    """Bind this package's reads/writes to the owning profile's home + secrets.

    ``expected`` refuses to run against a different profile than the one a
    caller captured earlier (login-change detection).
    """
    from agent.runtime_scope import bind_profile_scope

    home = owner_home()
    if expected is not None and home != Path(expected).resolve():
        from .model_endpoints import LOGIN_REQUIRED

        raise PermissionError(
            "This Boltzmann login belongs to another profile. " + LOGIN_REQUIRED)
    with bind_profile_scope(home):
        yield home
