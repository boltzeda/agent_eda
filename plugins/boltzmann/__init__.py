"""Boltzmann account authorization and EDA model gateway.

Modules:
- ``authentication``: read-only token verification against agentTokenAuthenticate.
- ``auth``: profile-scoped credential storage and authorization receipts.
- ``host``: profile home/scope helpers.
- ``model_endpoints``: gateway URL/model/reasoning constants.
- ``model_gateway``: catalog fetch, credentials, first-login model default.
"""

from .authentication import AUTHENTICATE_URL, AuthenticationResult, authenticate

__all__ = ["AUTHENTICATE_URL", "AuthenticationResult", "authenticate"]
