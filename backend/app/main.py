import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import Settings
from app.schemas import PredictRequest, PredictionResponse
from app.services.ai_explanation import ExplanationService, WindowLimit
from app.services.prediction import predict


class RequestLimits:
    """Bound the body before JSON parsing, including chunked requests, and limit this process."""
    def __init__(self, app, settings: Settings):
        self.app = app
        self.settings = settings
        self.limit = WindowLimit(settings.requests_per_minute)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] != "POST" or scope["path"] != "/api/v1/predict":
            return await self.app(scope, receive, send)
        if not self.limit.allow():
            return await JSONResponse({"detail": "요청이 많아요. 잠시 후 다시 시도해 주세요."}, 429, headers={"Retry-After": "60"})(scope, receive, send)
        body = bytearray()
        try:
            async with asyncio.timeout(10):
                while True:
                    message = await receive()
                    if message["type"] == "http.disconnect":
                        return
                    chunk = message.get("body", b"")
                    if len(body) + len(chunk) > self.settings.max_body_bytes:
                        return await JSONResponse({"detail": "요청 크기가 너무 커요."}, 413)(scope, receive, send)
                    body.extend(chunk)
                    if not message.get("more_body", False):
                        break
        except TimeoutError:
            return await JSONResponse({"detail": "요청 전송 시간이 초과됐어요."}, 408)(scope, receive, send)

        delivered = False

        async def replay():
            nonlocal delivered
            if not delivered:
                delivered = True
                return {"type": "http.request", "body": bytes(body), "more_body": False}
            return await receive()

        await self.app(scope, replay, send)


def create_app(settings: Settings | None = None, explanation_service: ExplanationService | None = None) -> FastAPI:
    settings = settings or Settings()
    service = explanation_service or ExplanationService(settings)

    @asynccontextmanager
    async def lifespan(app):
        yield
        await service.close()

    app = FastAPI(title="Fillow API", version="1.0.0", lifespan=lifespan)
    app.add_middleware(RequestLimits, settings=settings)
    app.add_middleware(CORSMiddleware, allow_origins=settings.allowed_origins,
                       allow_methods=["GET", "POST"], allow_headers=["Content-Type"], allow_credentials=False)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request, exc):
        # Do not echo user data (including malformed JSON) in error responses.
        return JSONResponse({"detail": "제품명, 수량, 날짜, 기록 개수와 같은 제품의 기록인지 확인해 주세요."}, 422)

    @app.get("/health")
    async def health():
        return {"status": "ok"}

    @app.post("/api/v1/predict", response_model=PredictionResponse)
    async def prediction(request: PredictRequest):
        return await service.explain(request, predict(request))

    return app


app = create_app()
