import type { Feedback, Purchase } from "../types/purchase"
import {
  formatDate,
  groupPurchases,
  predict,
  today,
} from "../services/prediction"
type Event = {
  id: string
  date: string
  key: string
  product: Purchase
  kind: "purchase" | "ai" | "completed" | "overdue"
}
const labels = {
  purchase: "실제 구매 기록",
  ai: "구매주기 기반 권장일",
  completed: "재구매 완료",
  overdue: "권장 구매일 지남",
}
export default function PurchaseCalendar({
  purchases,
  feedback,
  date,
  onDate,
  onAnalysis,
}: {
  purchases: Purchase[]
  feedback: Feedback[]
  date: string
  onDate: (date: string) => void
  onAnalysis: (key: string) => void
}) {
  const [year, month] = date.split("-").map(Number)
  const events: Event[] = []
  for (const group of groupPurchases(purchases)) {
    group.records.forEach((p) =>
      events.push({
        id: p.id,
        date: p.date,
        key: group.key,
        product: p,
        kind: "purchase",
      }),
    )
    const p = group.records[group.records.length - 1]
    const prediction = predict(group.records, feedback)
    const completions = feedback.filter(
      (f) => f.productKey === group.key && f.kind === "bought",
    )
    completions.forEach((f) =>
      events.push({
        id: f.id,
        date: f.recommendedDate,
        key: group.key,
        product: p,
        kind: "completed",
      }),
    )
    if (
      prediction &&
      !completions.some((f) => f.recommendedDate === prediction.recommendedDate)
    )
      events.push({
        id: `ai-${group.key}`,
        date: prediction.recommendedDate,
        key: group.key,
        product: p,
        kind: prediction.recommendedDate < today() ? "overdue" : "ai",
      })
  }
  const first = new Date(year, month - 1, 1).getDay()
  const count = new Date(year, month, 0).getDate()
  const cells = Array.from(
    { length: Math.ceil((first + count) / 7) * 7 },
    (_, i) => (i >= first && i < first + count ? i - first + 1 : null),
  )
  const shift = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1)
    onDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`)
  }
  const selected = events.filter((e) => e.date === date)
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px] gap-6">
      <section className="card min-w-0 !px-3 sm:!px-6">
        <div className="flex items-center justify-between mb-5">
          <button
            className="btn-secondary"
            onClick={() => shift(-1)}
            aria-label="이전 달"
          >
            ‹
          </button>
          <h3 className="font-bold">
            {year}년 {month}월
          </h3>
          <button
            className="btn-secondary"
            onClick={() => shift(1)}
            aria-label="다음 달"
          >
            ›
          </button>
        </div>
        <button
          className="text-sm text-purple mb-3 min-h-11"
          onClick={() => onDate(today())}
        >
          오늘로 이동
        </button>
        <div className="grid grid-cols-7">
          {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
            <div key={d} className="text-center text-xs text-navy/50 pb-3">
              {d}
            </div>
          ))}
          {cells.map((day, i) => {
            const key = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
            const items = events.filter((e) => e.date === key)
            const kinds = [...new Set(items.map((e) => e.kind))]
            return day ? (
              <button
                key={key}
                onClick={() => onDate(key)}
                aria-label={`${formatDate(key)}${
                  items.length
                    ? `, ${items.length}건, ${kinds.map((k) => labels[k]).join(", ")}`
                    : ""
                }`}
                aria-pressed={date === key}
                aria-current={key === today() ? "date" : undefined}
                className={`calendar-day ${date === key ? "selected" : ""} ${
                  kinds.includes("overdue") ? "late" : ""
                } ${kinds.includes("ai") ? "recommended" : ""}`}
              >
                <span>{day}</span>
                <span className="flex justify-center gap-0.5 h-4 items-center">
                  {kinds.map((k) => (
                    <span aria-hidden="true" key={k} className={`marker ${k}`}>
                      {k === "completed" ? "✓" : "●"}
                    </span>
                  ))}
                </span>
              </button>
            ) : (
              <div key={`empty-${i}`} />
            )
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs mt-5 border-t border-navy/10 pt-4">
          {Object.entries(labels).map(([key, label]) => (
            <span key={key}>
              <span className={`marker ${key}`}>
                {key === "completed" ? "✓" : "●"}
              </span>{" "}
              {label}
            </span>
          ))}
        </div>
      </section>
      <section className="space-y-3 min-w-0" aria-live="polite">
        <h3 className="font-semibold">{formatDate(date)}</h3>
        {selected.length === 0 ? (
          <div className="card text-sm text-navy/60">
            이 날짜에는 구매 기록이나 추천이 없어요.
          </div>
        ) : (
          selected.map((e) => (
            <article
              className={`card ${
                e.kind === "ai"
                  ? "!bg-lavender"
                  : e.kind === "overdue"
                    ? "!bg-red-50"
                    : ""
              }`}
              key={e.id}
            >
              <p className={`text-xs mb-3 marker ${e.kind}`}>
                {e.kind === "completed" ? "✓ " : ""}
                {labels[e.kind]}
              </p>
              <p className="font-semibold break-words">
                {e.product.name} {e.product.capacity}
              </p>
              <p className="text-xs text-purple mt-2">
                {e.product.source === "sample" ? "샘플 데이터" : "직접 입력"}
              </p>
              <div className="text-sm text-navy/60 space-y-2 my-4">
                <p>
                  {e.product.category} · {e.product.quantity}개
                </p>
                {e.kind === "purchase" && (
                  <>
                    <p>구매처: {e.product.store || "미입력"}</p>
                    {e.product.memo && (
                      <p className="break-words">메모: {e.product.memo}</p>
                    )}
                  </>
                )}
                {e.kind === "overdue" && (
                  <p>구매 확인 필요 · 실제 재고와 구매 기록을 확인해 주세요.</p>
                )}
              </div>
              <button
                className="btn-secondary w-full"
                onClick={() => onAnalysis(e.key)}
              >
                구매 주기 분석 보기 →
              </button>
            </article>
          ))
        )}
      </section>
    </div>
  )
}
