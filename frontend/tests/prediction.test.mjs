import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { resolve, dirname } from "node:path"
import ts from "typescript"

// Load the actual TypeScript services without adding a runtime dependency.
function load(relative) {
  const filename = resolve(import.meta.dirname, relative)
  const source = readFileSync(filename, "utf8")
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText
  const exports = {}
  new Function("exports", "require", output)(exports, (name) =>
    load(resolve(dirname(filename), `${name}.ts`)),
  )
  return exports
}
const { predict: predictAtDate, productKey, groupPurchases, addDays, interval, isCalendarDate } = load(
  "../src/services/prediction.ts",
)
const { samplePurchases } = load("../src/data/samplePurchases.ts")
const { loadData, saveData, emptyData } = load("../src/services/storage.ts")
const predict = (records, feedback = []) => predictAtDate(records, feedback, "2026-09-19")

test("sample prediction matches every requested value", () => {
  const p = predict(samplePurchases)
  assert.equal(interval("2026-06-12", "2026-07-24"), 42)
  assert.equal(interval("2026-07-24", "2026-09-02"), 40)
  assert.equal(p.average, 41)
  assert.equal(p.recent, 40)
  assert.equal(p.expectedDate, "2026-10-12")
  assert.equal(p.recommendedDate, "2026-10-09")
  assert.equal(p.quantity, 1)
  assert.equal(p.consistency, 98)
  assert.equal(p.provisional, false)
  assert.equal(p.correction, 0)
  assert.deepEqual(p.intervals, [42, 40])
})
test("same-day quantities aggregate and input order does not matter", () => {
  const records = [...samplePurchases, { ...samplePurchases[2], id: "extra", quantity: 2 }]
  assert.equal(predict(records).quantity, 3)
  assert.deepEqual(predict(records), predict([...records].reverse()))
})
test("empty histories, future dates, invalid dates and mixed products are rejected locally", () => {
  assert.equal(predict([]), null)
  assert.equal(predict([{ ...samplePurchases[0], date: "2026-02-30" }, samplePurchases[1]]), null)
  assert.equal(predict([{ ...samplePurchases[0], date: "2026-09-20" }, samplePurchases[1]]), null)
  assert.equal(predict([samplePurchases[0], { ...samplePurchases[1], source: "manual" }]), null)
  assert.equal(isCalendarDate("2028-02-29"), true)
  assert.equal(isCalendarDate("2026-02-29"), false)
})
test("consistency is scale-normalized and hidden for one interval", () => {
  assert.equal(predict(samplePurchases.slice(0, 2)).consistency, null)
  const uniform = ["2026-06-01", "2026-07-01", "2026-07-31"].map((date, i) => ({ ...samplePurchases[i], date }))
  assert.equal(predict(uniform).consistency, 100)
})
test("overdue dates are preserved; feedback is a single correction, ordered by date", () => {
  const f = { id: "f", productKey: productKey(samplePurchases[0]), kind: "left", date: "2026-09-13", recommendedDate: "2026-10-09" }
  const result = predict(samplePurchases, [f])
  assert.deepEqual(result, predict(samplePurchases, [f, { ...f, id: "f2" }]))
  assert.deepEqual(result, predict(samplePurchases, [f, { ...f, kind: "empty", date: "2026-09-12" }]))
  const overdue = predictAtDate(samplePurchases, [], "2026-11-01")
  assert.equal(overdue.status, "overdue")
  assert.equal(overdue.recommendedDate, "2026-10-09")
})
test("one purchase has no prediction; two dates give provisional prediction", () => {
  assert.equal(predict(samplePurchases.slice(0, 1)), null)
  assert.equal(predict(samplePurchases.slice(0, 2)).provisional, true)
  assert.equal(predict(samplePurchases.slice(0, 2)).expectedDate, "2026-09-04")
})
test("same-day purchases do not introduce zero-day cycles", () => {
  assert.equal(
    predict([samplePurchases[0], { ...samplePurchases[0], id: "duplicate" }]),
    null,
  )
  assert.equal(
    predict([...samplePurchases, { ...samplePurchases[2], id: "extra" }])
      .recent,
    40,
  )
})
test("sample and manual product histories are isolated", () => {
  assert.equal(
    groupPurchases([
      ...samplePurchases,
      { ...samplePurchases[0], source: "manual" },
    ]).length,
    2,
  )
  assert.equal(
    groupPurchases([
      samplePurchases[0],
      { ...samplePurchases[0], name: " 테크   세탁세제 " },
    ]).length,
    1,
  )
})
test("feedback adjusts prediction and a new purchase starts a new cycle", () => {
  const feedback = {
    id: "feedback",
    productKey: productKey(samplePurchases[0]),
    date: "2026-09-13",
    recommendedDate: "2026-10-09",
    kind: "left",
  }
  assert.equal(predict(samplePurchases, [feedback]).expectedDate, "2026-10-15")
  assert.equal(
    predict(samplePurchases, [{ ...feedback, kind: "empty" }]).expectedDate,
    "2026-10-09",
  )
  assert.equal(
    predict(
      [
        ...samplePurchases,
        { ...samplePurchases[2], id: "new", date: "2026-09-13" },
      ],
      [{ ...feedback, kind: "bought" }],
    ).expectedDate,
    "2026-09-24",
  )
})
test("date arithmetic crosses month, year, and leap-year boundaries", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01")
  assert.equal(addDays("2028-02-28", 1), "2028-02-29")
  assert.equal(addDays("2026-03-01", -3), "2026-02-26")
})
test("storage restores purchases, source labels, and completed recommendations", () => {
  const memory = new Map()
  globalThis.localStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  }
  assert.deepEqual(loadData(), emptyData())
  const data = {
    version: 1,
    purchases: samplePurchases,
    feedback: [
      {
        id: "f",
        productKey: productKey(samplePurchases[0]),
        date: "2026-09-13",
        recommendedDate: "2026-10-09",
        kind: "bought",
        purchaseId: "new",
      },
    ],
  }
  saveData(data)
  assert.deepEqual(loadData(), data)
  memory.set("fillow.purchases.v1", "broken json")
  assert.throws(() => loadData())
  memory.set(
    "fillow.purchases.v1",
    JSON.stringify({
      ...data,
      purchases: [{ ...samplePurchases[0], quantity: 0 }],
    }),
  )
  assert.throws(() => loadData())
  globalThis.localStorage = {
    setItem: () => {
      throw new Error("quota")
    },
  }
  assert.throws(() => saveData(data), /quota/)
  delete globalThis.localStorage
})
