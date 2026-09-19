import assert from "node:assert/strict"
import { test, afterEach } from "node:test"
import { load } from "./load.mjs"

const { makeRequest, fetchPrediction, validateResponse, createPredictionClient } = load("../src/services/api.ts")
const { predict } = load("../src/services/prediction.ts")
const { samplePurchases } = load("../src/data/samplePurchases.ts")
const request = makeRequest(samplePurchases, [], "2026-09-19")
const response = { prediction: predict(samplePurchases, [], "2026-09-19"), dataSufficiency: "available", explanation: "구매주기 기반 안내입니다.", explanationSource: "rules", notices: [] }
const originalFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = originalFetch })
const tick = () => new Promise((resolve) => setTimeout(resolve, 10))

test("request excludes private notes/stores and unrelated feedback", () => {
  assert.equal("memo" in request.records[0], false)
  assert.equal("store" in request.records[0], false)
  assert.equal(makeRequest(samplePurchases, [{ productKey: "unrelated" }], "2026-09-19").feedback.length, 0)
})
test("valid server response and AI provenance survive runtime validation", async () => {
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "http://localhost:8000/api/v1/predict")
    assert.equal(JSON.parse(init.body).referenceDate, "2026-09-19")
    return Response.json({ ...response, explanationSource: "ai" })
  }
  const result = await fetchPrediction("http://localhost:8000/", request, new AbortController().signal)
  assert.equal(result.explanationSource, "ai")
})
test("network, HTTP and malformed response failures are not presented as success", async () => {
  globalThis.fetch = async () => { throw new TypeError("network") }
  await assert.rejects(fetchPrediction("http://localhost:8000", request, new AbortController().signal))
  globalThis.fetch = async () => new Response("sensitive internal error", { status: 422 })
  await assert.rejects(fetchPrediction("http://localhost:8000", request, new AbortController().signal), (e) => e.status === 422 && !e.message.includes("sensitive"))
  globalThis.fetch = async () => Response.json({ prediction: { confidence: 86 } })
  await assert.rejects(fetchPrediction("http://localhost:8000", request, new AbortController().signal))
  assert.throws(() => validateResponse({ ...response, prediction: { ...response.prediction, expectedDate: "2026-02-30" } }))
  assert.throws(() => validateResponse({ ...response, prediction: { ...response.prediction, quantity: -1 } }))
})
test("identical in-flight requests and completed cache are shared; feedback changes invalidate", async () => {
  let calls = 0
  globalThis.fetch = async () => { calls++; await tick(); return Response.json(response) }
  const client = createPredictionClient("http://localhost:8000")
  const a = client.subscribe(request), b = client.subscribe(request)
  await Promise.all([a.promise, b.promise])
  a.release(); b.release()
  await client.subscribe(request).promise
  assert.equal(calls, 1)
  await client.subscribe({ ...request, feedback: [{ id: "changed" }] }).promise
  assert.equal(calls, 2)
  await client.subscribe(request, true).promise
  assert.equal(calls, 3)
})
test("last subscriber release cancels request; StrictMode remount reuses it", async () => {
  let calls = 0
  globalThis.fetch = (_, { signal }) => new Promise((resolve, reject) => {
    calls++
    signal.addEventListener("abort", () => reject(signal.reason), { once: true })
  })
  const client = createPredictionClient("http://localhost:8000")
  const first = client.subscribe(request)
  first.release()
  const remount = client.subscribe(request)
  assert.equal(calls, 1)
  const rejection = assert.rejects(remount.promise)
  remount.release()
  await rejection
})
test("timeout cancels an unresponsive server", async () => {
  globalThis.fetch = (_, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true })
  })
  const client = createPredictionClient("http://localhost:8000", 5)
  await assert.rejects(client.subscribe(request).promise, { name: "TimeoutError" })
})
test("different products keep independent results even if the older response arrives last", async () => {
  const resolvers = []
  globalThis.fetch = () => new Promise((resolve) => resolvers.push(resolve))
  const client = createPredictionClient("http://localhost:8000")
  const a = client.subscribe(request)
  const b = client.subscribe({ ...request, records: request.records.map((r) => ({ ...r, name: "다른 제품" })) })
  resolvers[1](Response.json({ ...response, explanation: "다른 제품의 설명" }))
  assert.equal((await b.promise).explanation, "다른 제품의 설명")
  resolvers[0](Response.json(response))
  assert.equal((await a.promise).explanation, response.explanation)
})
