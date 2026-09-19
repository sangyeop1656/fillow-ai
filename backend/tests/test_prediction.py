from copy import deepcopy

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.schemas import PredictRequest, product_key
from app.services.prediction import predict


def result(payload):
    return predict(PredictRequest.model_validate(payload)).model_dump(mode="json")


def test_sample_and_reverse(payload):
    p = result(payload)["prediction"]
    assert p["intervals"] == [42, 40]
    assert p["average"] == 41 and p["recent"] == 40
    assert p["expectedDate"] == "2026-10-12"
    assert p["recommendedDate"] == "2026-10-09"
    assert p["consistency"] == 98
    payload["records"].reverse()
    assert result(payload)["prediction"] == p


@pytest.mark.parametrize("count,sufficiency", [(0, "insufficient"), (1, "insufficient"), (2, "limited")])
def test_small_histories(payload, count, sufficiency):
    payload["records"] = payload["records"][:count]
    response = result(payload)
    assert response["dataSufficiency"] == sufficiency
    if count < 2:
        assert response["prediction"] is None
    else:
        assert response["prediction"]["consistency"] is None
        assert response["prediction"]["expectedDate"] == "2026-09-04"


def test_same_day_quantities(payload):
    payload["records"].append({**payload["records"][-1], "id": "extra", "quantity": 3})
    p = result(payload)["prediction"]
    assert p["quantity"] == 4 and p["intervals"] == [42, 40]
    payload["records"] = payload["records"][-2:]
    assert result(payload)["prediction"] is None


def test_feedback_is_idempotent_and_new_purchase_resets(payload):
    request = PredictRequest.model_validate(payload)
    f = {"id": "f", "productKey": product_key(request.records[0]), "kind": "left",
         "date": "2026-09-13", "recommendedDate": "2026-10-09"}
    payload["feedback"] = [f]
    expected = result(payload)
    assert expected["prediction"]["expectedDate"] == "2026-10-15"
    for _ in range(3):
        assert result(payload) == expected
    payload["feedback"].append({**f, "id": "f2"})
    assert result(payload) == expected
    payload["feedback"].append({**f, "id": "old", "date": "2026-09-12", "kind": "empty"})
    assert result(payload) == expected
    payload["records"].append({**payload["records"][-1], "id": "new", "date": "2026-09-19"})
    assert result(payload)["prediction"]["correction"] == 0


def test_feedback_clamp_reports_actual_correction(payload):
    payload["records"] = [{**payload["records"][i], "date": d} for i, d in enumerate(["2026-09-01", "2026-09-02"])]
    key = product_key(PredictRequest.model_validate(payload).records[0])
    payload["feedback"] = [{"id": "f", "productKey": key, "kind": "empty", "date": "2026-09-03", "recommendedDate": "2026-09-01"}]
    assert result(payload)["prediction"]["correction"] == 0


def test_past_recommendation_not_moved(payload):
    payload["referenceDate"] = "2026-11-01"
    response = result(payload)
    assert response["prediction"]["status"] == "overdue"
    assert response["prediction"]["recommendedDate"] == "2026-10-09"
    assert any("구매 확인 필요" in s for s in response["notices"])


@pytest.mark.parametrize("field,value", [
    ("quantity", 0), ("quantity", -1), ("quantity", 1.5), ("quantity", True), ("quantity", "1"), ("quantity", 10001),
    ("date", "2026-02-30"), ("date", "2026-9-01"), ("date", "2026-09-20"), ("date", "2026-09-01T00:00:00Z"),
    ("date", "1800-01-01"), ("name", "  "), ("name", "x" * 121), ("memo", "x" * 501), ("capacity", None),
])
def test_bad_purchase_rejected(settings, payload, field, value):
    payload["records"][0][field] = value
    with TestClient(create_app(settings)) as client:
        response = client.post("/api/v1/predict", json=payload)
        assert response.status_code == 422
        assert "private memo" not in response.text


@pytest.mark.parametrize("field,value", [("source", "manual"), ("name", "다른 제품"), ("capacity", "2L"), ("category", "기타")])
def test_mixed_products_rejected(settings, payload, field, value):
    payload["records"][0][field] = value
    with TestClient(create_app(settings)) as client:
        assert client.post("/api/v1/predict", json=payload).status_code == 422


def test_health_cors_limits_and_no_key(settings, payload):
    with TestClient(create_app(settings)) as client:
        assert client.get("/health").json() == {"status": "ok"}
        response = client.post("/api/v1/predict", json=payload, headers={"Origin": "http://localhost:8443"})
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == "http://localhost:8443"
        assert response.json()["explanationSource"] == "rules"
        assert "access-control-allow-origin" not in client.get("/health", headers={"Origin": "https://evil.example"}).headers
        assert client.post("/api/v1/predict", content=b"x" * 262145).status_code == 413
        huge = deepcopy(payload)
        huge["records"] = [{**payload["records"][0], "id": str(i)} for i in range(501)]
        assert client.post("/api/v1/predict", json=huge).status_code == 422
    limited = settings.model_copy(update={"requests_per_minute": 1})
    with TestClient(create_app(limited)) as client:
        assert client.post("/api/v1/predict", json=payload).status_code == 200
        assert client.post("/api/v1/predict", json=payload).status_code == 429
        assert client.get("/health").status_code == 200


def test_duplicate_ids_future_feedback_and_invalid_reference(settings, payload):
    with TestClient(create_app(settings)) as client:
        duplicate = deepcopy(payload)
        duplicate["records"][1]["id"] = duplicate["records"][0]["id"]
        assert client.post("/api/v1/predict", json=duplicate).status_code == 422
        assert client.post("/api/v1/predict", json={**payload, "referenceDate": "invalid"}).status_code == 422
        payload["feedback"] = [{"id": "f", "productKey": "key", "kind": "left", "date": "2026-09-20", "recommendedDate": "2026-10-09"}]
        assert client.post("/api/v1/predict", json=payload).status_code == 422
