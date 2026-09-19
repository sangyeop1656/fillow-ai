import { categories, type StoreData } from "../types/purchase"
import { isCalendarDate } from "./prediction"
const KEY = "fillow.purchases.v1"
export const emptyData = (): StoreData => ({
  version: 1,
  purchases: [],
  feedback: [],
})
export function loadData(): StoreData {
  const raw = localStorage.getItem(KEY)
  if (!raw) return emptyData()
  const data = JSON.parse(raw)
  if (
    !data || data.version !== 1 ||
    !Array.isArray(data.purchases) ||
    !Array.isArray(data.feedback) ||
    !data.purchases.every(
      (p: any) =>
        p && typeof p.id === "string" &&
        typeof p.name === "string" &&
        p.name.trim() &&
        categories.includes(p.category) &&
        isCalendarDate(p.date) &&
        Number.isInteger(p.quantity) &&
        p.quantity >= 1 && p.quantity <= 10000 &&
        ["capacity", "store", "memo"].every((key) => p[key] === undefined || typeof p[key] === "string") &&
        ["sample", "manual"].includes(p.source),
    ) ||
    !data.feedback.every(
      (f: any) =>
        f && typeof f.id === "string" &&
        typeof f.productKey === "string" &&
        ["left", "empty", "bought"].includes(f.kind) &&
        isCalendarDate(f.date) &&
        isCalendarDate(f.recommendedDate),
    )
  )
    throw new Error("Invalid saved data")
  return data
}
// Replace this repository boundary when backend persistence becomes available.
export function saveData(data: StoreData) {
  localStorage.setItem(KEY, JSON.stringify(data))
}
