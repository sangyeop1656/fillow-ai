import type { Feedback, Purchase } from "../types/purchase"
import { usePrediction } from "../services/usePrediction"
import {
  formatDate,
  interval,
  predict,
  shortDate,
  today,
} from "../services/prediction"
export default function AnalysisScreen({
  records,
  feedback,
  onBack,
  onFeedback,
}: {
  records: Purchase[]
  feedback: Feedback[]
  onBack: () => void
  onFeedback: (kind: Feedback["kind"]) => void
}) {
  const remote = usePrediction(records, feedback)
  const p = records[records.length - 1]
  const local = remote.status === "error" && remote.localAllowed
  const prediction = remote.status === "success" ? remote.result!.prediction : local ? predict(records, feedback) : null
  const dates = [...new Set(records.map((r) => r.date))]
  const gaps = dates.slice(1).map((d, i) => interval(dates[i], d))
  let reason = prediction
    ? `최근 구매 주기를 기준으로 ${shortDate(prediction.expectedDate)}을 다음 구매일로 예상하며, 3일 전인 ${shortDate(prediction.recommendedDate)} 구매를 추천해요.`
    : ""
  if (prediction && gaps.length > 1) {
    const before = gaps[gaps.length - 2]
    const recent = prediction.recent
    reason = `최근 구매 간격이 ${before}일에서 ${recent}일로 ${
      recent < before
        ? "짧아졌어요."
        : recent > before
          ? "길어졌어요."
          : "유지되고 있어요."
    } ${reason}`
  }
  if (remote.status === "success") reason = remote.result!.explanation
  if (!p) return <section className="card">아직 구매 기록이 없어요. 구매 기록을 추가해 주세요.</section>
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button className="btn-secondary" onClick={onBack}>
        ← 구매 캘린더로 돌아가기
      </button>
      <div className="rounded-3xl bg-navy p-6 text-white">
        <p className="text-xs text-white/60 mb-2">
          {p.source === "sample" ? "샘플 데이터" : "직접 입력"} · {p.category}
        </p>
        <h2 className="text-xl font-bold break-words">
          {p.name} {p.capacity}
        </h2>
        <p className="text-sm text-white/70 mt-4">
          최근 구매일 · {formatDate(p.date)}
        </p>
      </div>
      <section className="card">
        <h3 className="font-semibold mb-5">구매 타임라인</h3>
        <ol className="space-y-4 border-l border-purple/30 pl-4">
          {records.map((r, i) => (
            <li key={r.id}>
              <p className="text-sm font-semibold">
                ● {formatDate(r.date)} 구매 · {r.quantity}개
              </p>
              {i > 0 && (
                <p className="text-xs text-navy/60 mt-1">
                  이전 구매로부터 {interval(records[i - 1].date, r.date)}일
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>
      {remote.status === "loading" && (
        <section className="card !bg-lavender" role="status" aria-live="polite">
          {remote.slow ? "서버의 첫 응답을 기다리고 있어요. 서버가 시작되는 데 시간이 걸릴 수 있어요." : "구매 기록을 분석하고 있어요…"}
        </section>
      )}
      {remote.status === "error" && (
        <section className="card !bg-red-50" role="alert">
          <p className="text-sm mb-3">{remote.error}</p>
          {local && <p className="text-sm mb-3">서버 연결 실패로 기기에서 계산한 결과입니다. AI 설명은 포함되지 않아요.</p>}
          <button className="btn-secondary" onClick={remote.retry}>다시 분석하기</button>
        </section>
      )}
      {(remote.status === "success" || local) && !prediction ? (
        <section className="card bg-lavender">
          <p>
            {remote.result?.explanation || (records.length === 1
              ? "첫 구매가 등록됐어요. 다음 구매 기록부터 개인 구매 주기를 분석할 수 있어요."
              : "서로 다른 날짜의 구매 기록이 필요해요. 같은 날 구매는 하나의 구매일로 분석해요.")}
          </p>
        </section>
      ) : prediction ? (
        <>
          <section className="card !bg-lavender">
            <h3 className="text-purple font-bold mb-3">✦ {local ? "기기에서 계산한 구매주기 안내" : remote.result?.explanationSource === "ai" ? "AI 추천 설명" : "구매주기 기반 안내"}</h3>
            {prediction.provisional && (
              <p className="text-sm font-semibold mb-3">
                제한적인 추정 · 하나의 구매 간격만으로 계산했어요.
              </p>
            )}
            <p className="text-sm leading-7 mb-5">{reason}</p>
            {prediction.correction !== 0 && (
              <p className="text-sm mb-4">
                피드백을 반영해 다음 구매 예상일을{" "}
                {Math.abs(prediction.correction)}일{" "}
                {prediction.correction > 0 ? "늦췄어요." : "앞당겼어요."}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ["평균 구매 주기", `${prediction.average}일`],
                ["최근 구매 주기", `${prediction.recent}일`],
                ["다음 구매 예상일", formatDate(prediction.expectedDate)],
                ["권장 구매일", formatDate(prediction.recommendedDate)],
                ["추천 수량", `${prediction.quantity}개`],
                ["구매 간격 일관성", prediction.consistency === null ? "기록 부족" : `${prediction.consistency}%`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white/70 p-4">
                  <p className="text-xs text-navy/60 mb-1">{label}</p>
                  <p className="font-bold text-sm">{value}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-navy/60 mt-4">
              {prediction.consistencyBasis}
            </p>
            <p className="text-xs text-navy/60 mt-3">{prediction.quantityBasis}</p>
            {prediction.status === "overdue" && <p className="text-sm text-coral mt-4 font-semibold">구매 확인 필요 · 권장 구매일이 지났어요. 실제 재고를 확인해 주세요.</p>}
            {prediction.status === "due_soon" && <p className="text-sm text-purple mt-4 font-semibold">구매 시점이 다가왔어요. 재고를 확인해 주세요.</p>}
            {remote.result?.notices.map((notice) => <p key={notice} className="text-xs text-navy/60 mt-3">{notice}</p>)}
            {local && <p className="text-xs text-navy/60 mt-3">안내는 앱 안에서만 표시해요. 자동 푸시는 제공하지 않아요.</p>}
          </section>
          <section className="card">
            <h3 className="font-semibold mb-2">현재 재고 상태는요?</h3>
            <p className="text-sm text-navy/60 mb-5">
              피드백을 반영해 다음 예측을 조정해요.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                className="btn-secondary"
                onClick={() => onFeedback("left")}
              >
                아직 남았어요
              </button>
              <button
                className="btn-secondary !bg-red-50 !text-coral"
                onClick={() => onFeedback("empty")}
              >
                이미 떨어졌어요
              </button>
              <button
                className="btn-primary"
                disabled={records.some((r) => r.date === today()) || prediction.quantity > 10000}
                onClick={() => onFeedback("bought")}
              >
                오늘 구매했어요
              </button>
            </div>
            {records.some((r) => r.date === today()) && (
              <p className="text-xs text-green mt-3">
                오늘 구매 기록이 등록되어 있어요.
              </p>
            )}
            {prediction.quantity > 10000 && <p className="text-xs text-coral mt-3">최근 합산 수량이 한 번에 등록할 수 있는 범위를 넘었어요. 실제 구매 수량으로 구매 기록을 직접 추가해 주세요.</p>}
          </section>
        </>
      ) : null}
    </div>
  )
}
