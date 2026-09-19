import type { Feedback, Purchase } from "../types/purchase"
export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
    && value >= "1900-01-01"
}
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
export function interval(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
}
export function formatDate(date: string) {
  const [y, m, d] = date.split("-").map(Number)
  return `${y}년 ${m}월 ${d}일`
}
export function shortDate(date: string) {
  const [, m, d] = date.split("-").map(Number)
  return `${m}월 ${d}일`
}
// Sample and personal histories deliberately use separate product identities.
export function productKey(p: Purchase) {
  return JSON.stringify([
    p.source,
    p.category,
    p.name.trim().toLowerCase().replace(/\s+/g, " "),
    (p.capacity || "").trim().toLowerCase(),
  ])
}
export function predict(records: Purchase[], feedback: Feedback[] = [], referenceDate = today()) {
  if (!isCalendarDate(referenceDate) || referenceDate > "2100-12-31" || records.some((p) => !isCalendarDate(p.date) || p.date > referenceDate
    || !Number.isInteger(p.quantity) || p.quantity < 1 || p.quantity > 10000)
    || new Set(records.map(productKey)).size > 1) return null
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date))
  const last = sorted[sorted.length - 1]
  const dates = [...new Set(sorted.map((p) => p.date))]
  const gaps = dates.slice(1).map((d, i) => interval(dates[i], d))
  if (!last || !gaps.length) return null
  const recent = gaps[gaps.length - 1]
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
  const average = Math.round(mean)
  const matching = feedback.filter(
    (f) => f.productKey === productKey(last) && f.date >= last.date && f.date <= referenceDate,
  ).sort((a, b) => a.date.localeCompare(b.date))
  const latest = matching[matching.length - 1]
  const correction =
    latest?.kind === "left" ? 3 : latest?.kind === "empty" ? -3 : 0
  const adjusted = Math.max(1, recent + correction)
  const expectedDate = addDays(last.date, adjusted)
  const recommendedDate = addDays(expectedDate, -3)
  const consistency = dates.length < 3 ? null : Math.round(100 * Math.max(0,
    1 - gaps.reduce((s, g) => s + Math.abs(g - mean), 0) / gaps.length / mean))
  return {
    average,
    recent,
    expectedDate,
    recommendedDate,
    quantity: sorted.filter((p) => p.date === last.date).reduce((sum, p) => sum + p.quantity, 0),
    consistency,
    provisional: dates.length === 2,
    correction: adjusted - recent,
    intervals: gaps,
    uniqueDates: dates.length,
    quantityBasis: "가장 최근 구매일의 합산 수량을 참고값으로 제안합니다. 실제 필요량·일일 사용량·정확한 소진일은 알 수 없습니다.",
    consistencyBasis: "100 × max(0, 1 − 평균 절대편차 / 평균 간격), 반올림. 예측 정확도가 아닌 기록 간격의 일관성입니다.",
    status: recommendedDate < referenceDate ? "overdue" as const : recommendedDate <= addDays(referenceDate, 3) ? "due_soon" as const : "upcoming" as const,
  }
}
export function groupPurchases(purchases: Purchase[]) {
  const groups = new Map<string, Purchase[]>()
  purchases.forEach((p) =>
    groups.set(productKey(p), [...(groups.get(productKey(p)) || []), p]),
  )
  return [...groups.entries()].map(([key, records]) => ({
    key,
    records: records.sort((a, b) => a.date.localeCompare(b.date)),
  }))
}
