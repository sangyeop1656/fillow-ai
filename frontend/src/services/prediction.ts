import type { Feedback, Purchase } from "../types/purchase"
export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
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
    p.name.trim().toLocaleLowerCase().replace(/\s+/g, " "),
    (p.capacity || "").trim().toLocaleLowerCase(),
  ])
}
export function predict(records: Purchase[], feedback: Feedback[] = []) {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date))
  const last = sorted[sorted.length - 1]
  const dates = [...new Set(sorted.map((p) => p.date))]
  const gaps = dates.slice(1).map((d, i) => interval(dates[i], d))
  if (!last || !gaps.length) return null
  const recent = gaps[gaps.length - 1]
  const average = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length)
  const matching = feedback.filter(
    (f) => f.productKey === productKey(last) && f.date >= last.date,
  )
  const latest = matching[matching.length - 1]
  const correction =
    latest?.kind === "left" ? 3 : latest?.kind === "empty" ? -3 : 0
  const expectedDate = addDays(last.date, Math.max(1, recent + correction))
  const recommendedDate = addDays(expectedDate, -3)
  const confidence = Math.max(
    35,
    Math.min(
      95,
      88 -
        Math.round(
          (gaps.reduce((s, g) => s + Math.abs(g - average), 0) / gaps.length) *
            2,
        ),
    ),
  )
  return {
    average,
    recent,
    expectedDate,
    recommendedDate,
    quantity: last.quantity,
    confidence: dates.length === 2 ? 55 : confidence,
    provisional: dates.length === 2,
    correction,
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
