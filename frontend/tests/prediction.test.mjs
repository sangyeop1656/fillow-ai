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
const { predict, productKey, groupPurchases, addDays, interval } = load(
  "../src/services/prediction.ts",
)
const { samplePurchases } = load("../src/data/samplePurchases.ts")
const { loadData, saveData, emptyData } = load("../src/services/storage.ts")

test("sample prediction matches every requested value", () => {
  const p = predict(samplePurchases)
  assert.equal(interval("2026-06-12", "2026-07-24"), 42)
  assert.equal(interval("2026-07-24", "2026-09-02"), 40)
  assert.deepEqual(p, {
    average: 41,
    recent: 40,
    expectedDate: "2026-10-12",
    recommendedDate: "2026-10-09",
    quantity: 1,
    confidence: 86,
    provisional: false,
    correction: 0,
  })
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
