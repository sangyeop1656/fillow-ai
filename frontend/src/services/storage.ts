import { categories, type StoreData } from "../types/purchase"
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
    data.version !== 1 ||
    !Array.isArray(data.purchases) ||
    !Array.isArray(data.feedback) ||
    !data.purchases.every(
      (p: any) =>
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        p.name.trim() &&
        categories.includes(p.category) &&
        /^\d{4}-\d{2}-\d{2}$/.test(p.date) &&
        Number.isInteger(p.quantity) &&
        p.quantity >= 1 &&
        ["sample", "manual"].includes(p.source),
    ) ||
    !data.feedback.every(
      (f: any) =>
        typeof f.id === "string" &&
        typeof f.productKey === "string" &&
        ["left", "empty", "bought"].includes(f.kind) &&
        typeof f.date === "string" &&
        typeof f.recommendedDate === "string",
    )
  )
    throw new Error("Invalid saved data")
  return data
}
// Replace this repository boundary when backend persistence becomes available.
export function saveData(data: StoreData) {
  localStorage.setItem(KEY, JSON.stringify(data))
}
