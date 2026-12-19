"""authenticate() contract: POST {"token"}, capped streamed read, no redirects, no token retention."""

import json

import pytest

from plugins.boltzmann import authentication


class Response:
    def __init__(self, code=200, payload=None, body=None):
        self.status_code = code
        self._body = body if body is not None else json.dumps(
            payload if payload is not None else {"success": True, "email": "eda@example.test"})

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

    def iter_content(self, chunk_size):
        data = self._body.encode()
        for start in range(0, len(data), chunk_size):
            yield data[start:start + chunk_size]


def test_success_maps_fields_and_never_retains_the_token(monkeypatch):
    seen = {}

    def post(url, **kwargs):
        seen.update(url=url, **kwargs)
        return Response(payload={"success": True, "message": "Authentication successful",
                                 "userId": "u1", "email": "eda@example.test"})

    monkeypatch.setattr(authentication.requests, "post", post)
    result = authentication.authenticate("secret-token-value")
    assert result.authenticated is True
    assert result.failure_kind == "none"
    assert result.status_code == 200
    assert result.email == "eda@example.test"
    # The service returns no credit fields yet; they must surface as None, never an error.
    assert result.credits is None and result.frozen_credits is None
    assert seen["url"] == authentication.AUTHENTICATE_URL
    assert seen["json"] == {"token": "secret-token-value"}
    assert seen["allow_redirects"] is False
    assert seen["timeout"] == authentication.TIMEOUT_SECONDS
    # The dataclass fields never carry the raw token.
    assert "secret-token-value" not in json.dumps(result.__dict__)
    assert "✓ Boltzmann account" in result.account_summary()


def test_email_is_redacted_when_the_service_echoes_the_token(monkeypatch):
    def post(url, **kwargs):
        return Response(payload={"success": True,
                                 "email": "user@x.test and secret-token-value leaked"})

    monkeypatch.setattr(authentication.requests, "post", post)
    result = authentication.authenticate("secret-token-value")
    assert "secret-token-value" not in result.email
    assert "[redacted]" in result.email


def test_missing_key_fails_closed_without_any_request(monkeypatch):
    def post(url, **kwargs):  # pragma: no cover - must not run
        raise AssertionError("no HTTP call may be made for an empty key")

    monkeypatch.setattr(authentication.requests, "post", post)
    for value in ("", "   ", None, 123):
        result = authentication.authenticate(value)
        assert result.authenticated is False
        assert result.failure_kind == "missing_key"


@pytest.mark.parametrize("code", [401, 403])
def test_auth_rejections_are_reported_as_rejected(monkeypatch, code):
    monkeypatch.setattr(authentication.requests, "post", lambda url, **kw: Response(code=code))
    result = authentication.authenticate("k")
    assert result.authenticated is False
    assert result.failure_kind == "rejected"
    assert result.status_code == code
    assert "Nothing was saved" in result.message


def test_other_http_status_reports_http_failure_kind(monkeypatch):
    monkeypatch.setattr(authentication.requests, "post", lambda url, **kw: Response(code=504, body="Gateway Timeout"))
    result = authentication.authenticate("k")
    assert result.failure_kind == "http"
    assert result.status_code == 504


def test_timeout_and_network_errors_are_distinct_failure_kinds(monkeypatch):
    import requests as requests_module

    def timeout(url, **kwargs):
        raise requests_module.exceptions.Timeout()

    monkeypatch.setattr(authentication.requests, "post", timeout)
    assert authentication.authenticate("k").failure_kind == "timeout"

    def conn(url, **kwargs):
        raise requests_module.exceptions.ConnectionError()

    monkeypatch.setattr(authentication.requests, "post", conn)
    assert authentication.authenticate("k").failure_kind == "unavailable"


def test_invalid_json_is_unavailable_not_a_crash(monkeypatch):
    monkeypatch.setattr(authentication.requests, "post", lambda url, **kw: Response(body="not json"))
    result = authentication.authenticate("k")
    assert result.authenticated is False
    assert result.failure_kind == "unavailable"


def test_success_false_is_not_confirmed(monkeypatch):
    monkeypatch.setattr(authentication.requests, "post",
                        lambda url, **kw: Response(payload={"success": False}))
    result = authentication.authenticate("k")
    assert result.failure_kind == "not_confirmed"


def test_oversized_response_is_rejected_not_parsed(monkeypatch):
    big = "x" * (authentication.MAX_RESPONSE_BYTES + 1)

    def post(url, **kwargs):
        return Response(body=json.dumps({"success": True}) + big)

    monkeypatch.setattr(authentication.requests, "post", post)
    result = authentication.authenticate("k")
    assert result.failure_kind == "limit"
    assert result.authenticated is False


def test_credit_fields_are_sanitized(monkeypatch):
    def post(url, **kwargs):
        return Response(payload={"success": True, "credits": 12.5, "freezedCredits": -3})

    monkeypatch.setattr(authentication.requests, "post", post)
    result = authentication.authenticate("k")
    assert result.credits == 12.5
    assert result.frozen_credits is None  # negative values are not credits
