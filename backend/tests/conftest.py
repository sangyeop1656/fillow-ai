import pytest

from app.config import Settings


@pytest.fixture
def settings():
    # Explicit empty key and no .env: tests never use a real provider credential.
    return Settings(_env_file=None, gemini_api_key="", requests_per_minute=10000)


@pytest.fixture
def payload():
    return {
        "referenceDate": "2026-09-19", "feedback": [],
        "records": [
            {"id": f"sample-{i}", "name": "테크 세탁세제", "category": "세탁용품",
             "capacity": "3L", "date": day, "quantity": 1, "source": "sample",
             "memo": "private memo", "store": "private store"}
            for i, day in enumerate(["2026-06-12", "2026-07-24", "2026-09-02"])
        ],
    }


@pytest.fixture(autouse=True)
def prohibit_real_ai(monkeypatch):
    from google import genai

    def forbidden(*args, **kwargs):
        raise AssertionError("Real AI calls are forbidden in automated tests")

    monkeypatch.setattr(genai, "Client", forbidden)
