from datetime import timedelta
from math import floor

from app.schemas import PredictRequest, Prediction, PredictionResponse, product_key

CONSISTENCY_BASIS = "100 × max(0, 1 − 평균 절대편차 / 평균 간격), 반올림. 예측 정확도가 아닌 기록 간격의 일관성입니다."
QUANTITY_BASIS = "가장 최근 구매일의 합산 수량을 참고값으로 제안합니다. 실제 필요량·일일 사용량·정확한 소진일은 알 수 없습니다."


def predict(request: PredictRequest) -> PredictionResponse:
    daily: dict = {}
    for purchase in sorted(request.records, key=lambda p: p.date):
        daily[purchase.date] = daily.get(purchase.date, 0) + purchase.quantity
    dates = list(daily)
    if len(dates) < 2:
        return PredictionResponse(
            prediction=None, dataSufficiency="insufficient", explanationSource="rules",
            explanation="서로 다른 날짜의 구매 기록이 두 번 이상 필요해요. 아직 개인 구매주기를 알 수 없어요.",
            notices=["같은 날의 구매는 수량을 합쳐 하나의 구매일로 계산해요."],
        )
    gaps = [(b - a).days for a, b in zip(dates, dates[1:])]
    mean = sum(gaps) / len(gaps)
    key = product_key(request.records[0])
    # Stable date sorting: the last entry on a tied date wins, as in localStorage.
    matching = sorted(
        [f for f in request.feedback if f.productKey == key and f.date >= dates[-1]],
        key=lambda f: f.date,
    )
    latest = matching[-1] if matching else None
    correction = {"left": 3, "empty": -3, "bought": 0}.get(latest.kind if latest else "", 0)
    adjusted = max(1, gaps[-1] + correction)
    expected = dates[-1] + timedelta(days=adjusted)
    recommended = expected - timedelta(days=3)
    consistency = None if len(gaps) == 1 else floor(
        100 * max(0, 1 - sum(abs(g - mean) for g in gaps) / len(gaps) / mean) + 0.5
    )
    prediction = Prediction(
        average=floor(mean + 0.5), recent=gaps[-1], expectedDate=expected,
        recommendedDate=recommended, quantity=daily[dates[-1]], consistency=consistency,
        provisional=len(gaps) == 1, correction=adjusted - gaps[-1], intervals=gaps,
        uniqueDates=len(dates), quantityBasis=QUANTITY_BASIS, consistencyBasis=CONSISTENCY_BASIS,
        status="overdue" if recommended < request.referenceDate else
               "due_soon" if recommended <= request.referenceDate + timedelta(days=3) else "upcoming",
    )
    notices = ["실제 재고를 확인해 주세요. 구매 시점 안내는 앱 안에서만 표시되며 자동 푸시는 제공하지 않아요."]
    if prediction.provisional:
        notices.append("하나의 구매 간격만으로 계산한 제한적인 추정이에요. 기록을 더 쌓아 주세요.")
    if prediction.status == "overdue":
        notices.append("구매 확인 필요: 권장 구매일이 지났어요. 날짜를 미루지 않고 원래 계산 결과를 표시해요.")
    reason = (f"최근 구매 간격 {prediction.recent}일을 기준으로 다음 구매 예상일은 "
              f"{expected.isoformat()}, 3일 전 권장 구매일은 {recommended.isoformat()}이에요.")
    if prediction.correction:
        reason += f" 최근 재고 피드백을 반영해 기준 주기에 {prediction.correction:+d}일을 한 번 적용했어요."
    return PredictionResponse(
        prediction=prediction, dataSufficiency="limited" if prediction.provisional else "available",
        explanation=reason, explanationSource="rules", notices=notices,
    )
