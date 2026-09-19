import asyncio
import json

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.main import create_app
from app.schemas import PredictRequest
from app.services.ai_explanation import ExplanationService, gemini_generate
from app.services.prediction import predict


def answer(payload, **updates):
    return json.dumps({"reason": "최근 구매 간격이 조금 짧아졌어요. 남은 재고를 확인하며 구매를 준비해 보세요.",
                       **{k: payload[k] for k in ("expectedDate", "recommendedDate", "quantity")}, **updates}, ensure_ascii=False)


def enabled(settings, **updates):
    return settings.model_copy(update={"gemini_api_key": SecretStr("mock-key-only"), **updates})


def test_mock_ai_success_and_private_data_excluded(settings, payload):
    seen = []

    async def generate(data, config):
        seen.append(data)
        return answer(data)

    config = enabled(settings)
    with TestClient(create_app(config, ExplanationService(config, generate))) as client:
        response = client.post("/api/v1/predict", json=payload)
        assert response.status_code == 200
        body = response.json()
        assert body["explanationSource"] == "ai"
        assert body["prediction"]["expectedDate"] == "2026-10-12"
        assert "mock-key" not in response.text
        assert client.post("/api/v1/predict", json=payload).json() == body
    assert len(seen) == 1
    assert "private" not in json.dumps(seen)
    assert "records" not in seen[0] and "feedback" not in seen[0]


@pytest.mark.parametrize("mode", ["timeout", "error", "malformed", "wrong_date", "wrong_quantity", "claim", "oversized", "english"])
def test_ai_failure_returns_rules(settings, payload, mode):
    async def generate(data, config):
        if mode == "timeout":
            await asyncio.sleep(1)
        if mode == "error":
            raise RuntimeError("sensitive-provider-secret")
        if mode == "malformed":
            return "not json"
        if mode == "wrong_date":
            return answer(data, expectedDate="2026-10-13")
        if mode == "wrong_quantity":
            return answer(data, quantity=10)
        if mode == "claim":
            return answer(data, reason="예측 정확도는 99%입니다.")
        if mode == "oversized":
            return "x" * 4001
        return answer(data, reason="Buy this product immediately.")

    config = enabled(settings, ai_timeout_seconds=0.02)
    with TestClient(create_app(config, ExplanationService(config, generate))) as client:
        response = client.post("/api/v1/predict", json=payload)
        assert response.status_code == 200
        assert response.json()["explanationSource"] == "rules"
        assert "sensitive" not in response.text


def test_no_key_and_insufficient_history_never_call_provider(settings, payload):
    async def forbidden(*args):
        pytest.fail("Provider should not be called")

    with TestClient(create_app(settings, ExplanationService(settings, forbidden))) as client:
        assert client.post("/api/v1/predict", json=payload).json()["explanationSource"] == "rules"
    config = enabled(settings)
    payload["records"] = payload["records"][:1]
    with TestClient(create_app(config, ExplanationService(config, forbidden))) as client:
        assert client.post("/api/v1/predict", json=payload).json()["prediction"] is None


def test_single_flight_bounded_cache_and_ai_rate_limit(settings, payload):
    async def run():
        calls = []
        async def generate(data, config):
            calls.append(data)
            await asyncio.sleep(0.01)
            return answer(data)
        config = enabled(settings, ai_requests_per_minute=2, cache_max_entries=1)
        service = ExplanationService(config, generate)
        request = PredictRequest.model_validate(payload)
        a, b = await asyncio.gather(service.explain(request, predict(request)), service.explain(request, predict(request)))
        assert a == b and len(calls) == 1
        service.cache[next(iter(service.cache))] = (0, a)
        assert (await service.explain(request, predict(request))).explanationSource == "ai"
        payload["records"][0]["name"] = "다른 제품"
        for p in payload["records"]:
            p["name"] = "다른 제품"
        other = PredictRequest.model_validate(payload)
        assert (await service.explain(other, predict(other))).explanationSource == "rules"
        assert len(calls) == 2 and len(service.cache) <= 1
        await service.close()
    asyncio.run(run())


def test_sdk_request_shape_without_network(monkeypatch, settings):
    from google import genai
    captured = {}
    class Models:
        async def generate_content(self, **kwargs):
            captured.update(kwargs)
            return type("Response", (), {"text": "mock"})()
    class Client:
        def __init__(self, **kwargs):
            captured["client_options"] = kwargs
            self.aio = self
            self.models = Models()
        async def __aenter__(self):
            return self
        async def __aexit__(self, *args):
            pass
    monkeypatch.setattr(genai, "Client", Client)
    assert asyncio.run(gemini_generate({"productName": "데이터"}, enabled(settings))) == "mock"
    assert captured["model"] == "gemini-2.5-flash"
    assert captured["config"].response_mime_type == "application/json"
    assert captured["client_options"]["http_options"].retry_options.attempts == 1
