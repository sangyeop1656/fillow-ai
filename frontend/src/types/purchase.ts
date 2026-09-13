export const categories = [
  "세탁용품",
  "욕실용품",
  "생활용품",
  "반려동물용품",
  "기타",
] as const
export interface Purchase {
  id: string
  name: string
  category: typeof categories[number]
  date: string
  quantity: number
  capacity?: string
  store?: string
  memo?: string
  source: "sample" | "manual"
}
export interface Feedback {
  id: string
  productKey: string
  kind: "left" | "empty" | "bought"
  date: string
  recommendedDate: string
  purchaseId?: string
}
export interface StoreData {
  version: 1
  purchases: Purchase[]
  feedback: Feedback[]
}
