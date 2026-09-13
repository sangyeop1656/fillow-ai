import type { Purchase } from "../types/purchase"
export const samplePurchases: Purchase[] = [
  "2026-06-12",
  "2026-07-24",
  "2026-09-02",
].map((date, i) => ({
  id: `sample-detergent-${i}`,
  name: "테크 세탁세제",
  capacity: "3L",
  category: "세탁용품",
  date,
  quantity: 1,
  store: "동네 마트",
  source: "sample",
  memo: "체험용 샘플 구매 기록",
}))
