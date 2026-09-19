// Opt-in live HTTP smoke test. Use only against a local backend with GEMINI_API_KEY empty.
import assert from "node:assert/strict"
import { load } from "./load.mjs"

const { makeRequest, fetchPrediction } = load("../src/services/api.ts")
const { predict, productKey } = load("../src/services/prediction.ts")
const { loadData, saveData, emptyData } = load("../src/services/storage.ts")
const { samplePurchases } = load("../src/data/samplePurchases.ts")
const memory = new Map()
globalThis.localStorage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) }
const reference = "2026-09-19"
const backend = "http://localhost:8000"
assert.deepEqual(await (await fetch(`${backend}/health`)).json(), { status: "ok" })
assert.match(await (await fetch("http://localhost:8443")).text(), /id="root"/)

async function check(data) {
  saveData(data)
  const saved = loadData()
  assert.deepEqual(saved, data)
  const result = await fetchPrediction(backend, makeRequest(saved.purchases, saved.feedback, reference), new AbortController().signal)
  assert.equal(result.explanationSource, "rules", "Start the local test server with GEMINI_API_KEY empty")
  assert.deepEqual(result.prediction, predict(saved.purchases, saved.feedback, reference))
  return result
}
const data = { ...emptyData(), purchases: samplePurchases.map((p) => ({ ...p, source: "manual" })) }
await check({ ...data, purchases: [] })
await check({ ...data, purchases: data.purchases.slice(0, 1) })
await check({ ...data, purchases: data.purchases.slice(0, 2) })
const first = await check(data)
assert.equal(first.prediction.recommendedDate, "2026-10-09")
data.feedback.push({ id: "left", productKey: productKey(data.purchases[0]), kind: "left", date: reference, recommendedDate: first.prediction.recommendedDate })
assert.equal((await check(data)).prediction.expectedDate, "2026-10-15")
assert.equal((await check(data)).prediction.expectedDate, "2026-10-15")
data.purchases.push({ ...data.purchases.at(-1), id: "new", date: reference })
data.feedback.push({ id: "bought", productKey: productKey(data.purchases[0]), kind: "bought", date: reference, recommendedDate: "2026-10-12", purchaseId: "new" })
assert.equal((await check(data)).prediction.correction, 0)
data.purchases.push({ ...data.purchases.at(-1), id: "same-day", quantity: 2 })
assert.equal((await check(data)).prediction.quantity, 3)
const response = await fetch(`${backend}/api/v1/predict`, { method: "OPTIONS", headers: { Origin: "http://localhost:8443", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" } })
assert.equal(response.headers.get("access-control-allow-origin"), "http://localhost:8443")
delete globalThis.localStorage
console.log("Live HTTP smoke passed: frontend shell, health, manual input/storage, analysis, feedback, repurchase, aggregation and CORS. Browser UI was not exercised.")
