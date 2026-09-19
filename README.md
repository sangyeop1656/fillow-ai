# Fillow

Fillow는 생활용품의 구매 시점을 기억하기 어려운 문제를 위해 만든 웹 MVP입니다. 구매 기록을 직접 입력하면 브라우저에 저장하고 캘린더에 표시합니다. 서로 다른 날짜의 구매가 두 번 이상 쌓이면 다음 구매일과 3일 전 권장일을 계산합니다. 앱을 열었을 때 권장일이 다가오거나 지났는지 확인할 수 있습니다.

날짜와 수량은 규칙 기반 구매주기 계산이 담당합니다. Gemini가 설정되어 있으면 계산된 사실과 최소한의 제품 정보로 짧은 한국어 추천 설명을 작성합니다. AI가 날짜·수량을 바꾸거나 근거 없는 숫자와 내용을 반환하면 규칙 기반 설명으로 대체합니다. AI가 꺼져 있거나 실패하면 화면에 **구매주기 기반 안내**라고 표시합니다. 서버가 닿지 않으면 **기기에서 계산한 결과**라는 경고와 함께 브라우저의 로컬 계산을 사용합니다. 실제 AI 호출은 자동 테스트에 포함되지 않았습니다.

## 계산 기준

- 같은 `source`(샘플/직접 입력), 카테고리, 정규화된 제품명, 용량의 기록을 한 제품으로 묶습니다. 같은 날 여러 구매는 수량을 합치고 날짜는 한 번만 셉니다.
- 0건·1건 또는 고유 구매일이 하나이면 개인 구매주기를 판단하지 않습니다. 고유 구매일이 두 번이면 간격 하나에 근거한 제한적인 추정입니다.
- 3회 이상이면 날짜별 간격의 평균과 최근 간격을 계산합니다. **다음 구매 예상일 = 최근 구매일 + 최근 간격**, **권장 구매일 = 예상일 − 3일**입니다. 가장 최근 재고 피드백이 `아직 남았어요`면 최근 간격에 3일을 더하고, `이미 떨어졌어요`면 3일을 뺍니다. 최소 간격은 1일이며 피드백은 요청마다 한 번만 적용합니다. 재구매 기록이 생기면 이전 주기의 피드백은 적용하지 않습니다.
- 추천 수량은 가장 최근 구매일에 등록된 수량 합계입니다. 사용량, 실제 소진일, 적정 구매량을 추정한 값이 아닙니다.
- `구매 간격 일관성`은 간격이 둘 이상일 때 `100 × max(0, 1 − 평균 절대편차 ÷ 평균 간격)`을 반올림한 참고값입니다. 예측 정확도나 모델 신뢰도가 아닙니다.
- 권장일이 지났으면 원래 날짜를 유지하고 **구매 확인 필요**로 표시합니다. 이 화면은 앱 안에서만 작동하며 자동 푸시나 이메일 알림은 제공하지 않습니다.

샘플 구매일 `2026-06-12`, `2026-07-24`, `2026-09-02`의 간격은 42일·40일, 평균 41일, 다음 예상일 `2026-10-12`, 권장일 `2026-10-09`입니다. 오늘 날짜가 그 이후라면 화면은 지난 권장일로 표시합니다.

## Windows PowerShell 로컬 실행

Python 3.11 이상, Node.js 22.12 이상, pnpm이 필요합니다. 저장소 루트에서 PowerShell 창 두 개를 엽니다.

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

`py -3.11`이 설치된 Python을 찾지 못하면 해당 Python의 실행 파일로 `-m venv .venv`를 실행하세요. 키 없이도 규칙 기반 안내를 테스트할 수 있습니다. 로컬 API 상태는 `http://127.0.0.1:8000/health`, API 문서는 `http://127.0.0.1:8000/docs`입니다.

```powershell
cd frontend
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm dev
```

브라우저에서 `http://localhost:8443`을 여세요. `VITE_API_BASE_URL`은 `frontend/.env.local`에서 설정하며 브라우저에 공개되는 값입니다. Gemini 키는 이 파일에 넣지 마세요. `frontend/vite.config.ts`의 기존 Vite/Figma 설정은 유지했고 개발 서버 포트는 8443입니다.

## 테스트와 데모

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
cd ..\frontend
pnpm test
pnpm typecheck
pnpm build
node tests/integration.mjs
```

마지막 명령은 위의 로컬 서버 두 개가 실행 중이고 `GEMINI_API_KEY`가 비어 있을 때만 실행하세요. 실제 HTTP로 양쪽 서버, 저장, 분석, 피드백, 재구매, CORS를 확인합니다. 브라우저 UI 조작을 대신하지는 않습니다. 단위 테스트의 Gemini 응답은 모두 모의 응답이며 실제 유료 API를 부르지 않습니다.

심사위원은 **샘플 기록으로 체험**을 누른 뒤 제품 카드에서 분석을 열고, 캘린더의 권장일과 피드백 동작을 확인할 수 있습니다. 직접 입력은 **구매 기록 추가**로 같은 제품명·카테고리·용량을 서로 다른 날짜에 두 번 이상 등록하세요. 샘플과 직접 입력은 분리되어 분석됩니다. 재고 피드백은 브라우저에 저장되고 다음 분석 요청에 포함됩니다. **오늘 구매했어요**는 오늘의 실제 구매 기록을 하나 추가합니다.

데이터는 현재 브라우저의 `localStorage`에만 저장됩니다. 계정·DB가 없으므로 다른 브라우저나 기기와 공유되지 않으며 브라우저 데이터를 지우면 사라집니다. 서버는 요청 기록을 DB에 저장하지 않습니다. 백엔드 요청에는 분석할 제품의 기록과 관련 피드백을 보내지만, 브라우저에서 구매처와 메모는 제거하고 보냅니다. Gemini에는 제품명과 계산 요약만 보냅니다.

## Render 백엔드

같은 Git 저장소로 **Python Web Service**를 만듭니다. 배포는 계정 소유자가 직접 수행합니다.

- Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health Check Path: `/health`
- Python: `backend/.python-version`의 3.11 계열 사용
- `CORS_ORIGINS`: 실제 Vercel 프런트엔드의 `https://...vercel.app` 출처. 여러 주소는 쉼표로 구분하고 마지막 `/`는 넣지 않습니다. Preview 도메인을 쓰려면 각 출처를 명시적으로 추가합니다.
- `GEMINI_API_KEY`: 실제 AI 설명을 활성화할 때 Render의 비밀 환경변수로만 등록합니다. 빈 값이면 규칙 기반 설명이 작동합니다.
- `GEMINI_MODEL`: 현재 공식 모델 목록의 `gemini-2.5-flash` 예시. 설정 변경 시 지원 모델을 다시 확인합니다.
- 선택 조정: `AI_TIMEOUT_SECONDS=8`, `REQUESTS_PER_MINUTE=60`, `AI_REQUESTS_PER_MINUTE=10`, `AI_MAX_CONCURRENT=2`, `CACHE_TTL_SECONDS=300`, `CACHE_MAX_ENTRIES=128`, `MAX_BODY_BYTES=262144`.

`GET /health`는 AI 서비스를 호출하지 않습니다. `POST /api/v1/predict`는 제품 하나의 `records`, 관련 `feedback`, `referenceDate`(YYYY-MM-DD)를 받습니다. 날짜와 수량, 제품 혼합, 중복 ID, 미래 구매, 기록 크기를 검사합니다. API는 로그인 없이 공개되므로 CORS만으로 서버 간 요청이나 남용을 차단할 수 없습니다. 본문 크기와 프로세스별 분당 요청·AI 호출·동시 호출 제한을 둡니다. 다중 Render 인스턴스에서는 각 인스턴스마다 별도의 제한과 캐시가 적용됩니다. 공개 범위가 커지면 게이트웨이의 중앙 제한 또는 인증이 필요합니다. Gemini 콘솔에서 실제 사용량과 비용 한도를 운영자가 직접 확인하세요. `.env`와 키는 Git에 올리지 마세요.

## Vercel 프런트엔드

같은 Git 저장소로 **Vite** 프로젝트를 만듭니다.

- Root Directory: `frontend`
- Install Command: `pnpm install --frozen-lockfile`
- Build Command: `pnpm build`
- Output Directory: `dist` (현재 Vite 빌드 결과)
- Environment Variable: `VITE_API_BASE_URL=https://<실제 Render 서비스>.onrender.com` — 예시이며 생성된 URL로 교체하세요. 끝 `/`는 선택입니다.

Vite의 `VITE_` 변수는 빌드된 JavaScript에 포함됩니다. 값을 바꾸면 Vercel에서 새 배포가 필요합니다. `GEMINI_API_KEY`는 Vercel에 등록하지 않습니다. 앱은 브라우저 상태로 화면을 바꾸고 경로별 라우팅을 하지 않으므로 별도 새로고침 rewrite 설정이 필요하지 않습니다. `frontend/vite.config.ts`의 기존 설정은 보존합니다. 배포가 끝나면 실제 Vercel URL을 Render `CORS_ORIGINS`에 추가하고 백엔드를 재배포하세요.

## 공개 전 확인

1. Render에 실제 환경변수와 Vercel 출처를 설정하고 `/health`의 `{"status":"ok"}` 응답을 확인합니다.
2. Vercel에 Render URL을 넣어 배포한 뒤 개발자 도구에서 `/api/v1/predict`가 성공하는지 확인합니다. 예시 URL을 그대로 사용하지 마세요.
3. 샘플과 직접 입력, 캘린더 이동, 피드백, 재구매 완료, 새로고침 후 기록 유지, 서버 오류 시 로컬 계산, 데스크톱·390px 폭을 실제 공개 링크에서 확인합니다.
4. 유료 Gemini 호출을 승인하고 키·모델·비용 한도를 설정한 경우에만 한 번 호출해 `AI 추천 설명` 출처와 실패 시 `구매주기 기반 안내` 출처를 각각 확인합니다. 모의 테스트만으로 실제 AI 연동이 검증된 것은 아닙니다.

배포 가이드는 [Render FastAPI](https://render.com/docs/deploy-fastapi), [Render Python 버전](https://render.com/docs/python-version), [Vercel Vite](https://vercel.com/docs/frameworks/frontend/vite), [Vercel 환경변수](https://vercel.com/docs/environment-variables), [Google Gen AI Python SDK](https://googleapis.github.io/python-genai/), [Gemini 모델](https://ai.google.dev/gemini-api/docs/models)을 기준으로 확인했습니다.
