import type { Feedback, Purchase } from "../types/purchase"
import type { PredictionResponse } from "../types/prediction"
import { isCalendarDate, productKey } from "./prediction"

export interface PredictionRequest {
  records: Omit<Purchase, "memo" | "store">[]
  feedback: Feedback[]
  referenceDate: string
}

export function makeRequest(records: Purchase[], feedback: Feedback[], referenceDate: string): PredictionRequest {
  const key = records[0] ? productKey(records[0]) : ""
  return {
    records: records.map(({ id, name, category, date, quantity, capacity, source }) =>
      ({ id, name, category, date, quantity, capacity: capacity || "", source }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
    feedback: feedback.filter((f) => f.productKey === key), referenceDate,
  }
}

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v)
const integer = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max
const text = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 4000

export function validateResponse(value: unknown): PredictionResponse {
  if (!object(value) || !["insufficient", "limited", "available"].includes(String(value.dataSufficiency))
    || !["ai", "rules"].includes(String(value.explanationSource)) || !text(value.explanation)
    || !Array.isArray(value.notices) || value.notices.length > 20 || !value.notices.every(text))
    throw new Error("서버 응답 형식을 확인할 수 없어요.")
  const p = value.prediction
  if (p === null) {
    if (value.dataSufficiency !== "insufficient") throw new Error("서버 응답 형식을 확인할 수 없어요.")
  } else if (!object(p) || !integer(p.average, 1, 100000) || !integer(p.recent, 1, 100000)
    || !isCalendarDate(p.expectedDate) || !isCalendarDate(p.recommendedDate)
    || !integer(p.quantity, 1, 5000000) || !(p.consistency === null || integer(p.consistency, 0, 100))
    || typeof p.provisional !== "boolean" || !integer(p.correction, -3, 3)
    || !Array.isArray(p.intervals) || p.intervals.length < 1 || p.intervals.length > 499
    || !p.intervals.every((v) => integer(v, 1, 100000)) || !integer(p.uniqueDates, 2, 500)
    || p.uniqueDates !== p.intervals.length + 1 || !text(p.quantityBasis) || !text(p.consistencyBasis)
    || !["upcoming", "due_soon", "overdue"].includes(String(p.status))
    || value.dataSufficiency !== (p.provisional ? "limited" : "available")
    || p.provisional !== (p.uniqueDates === 2) || (p.provisional && p.consistency !== null))
    throw new Error("서버 응답 형식을 확인할 수 없어요.")
  return value as unknown as PredictionResponse
}

export class ApiError extends Error {
  constructor(message: string, public status?: number) { super(message) }
}

export async function fetchPrediction(baseUrl: string, request: PredictionRequest, signal: AbortSignal): Promise<PredictionResponse> {
  if (!baseUrl) throw new ApiError("백엔드 주소가 설정되지 않았어요.")
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/v1/predict`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request), signal,
  })
  if (!response.ok) throw new ApiError(response.status === 422
    ? "기록의 날짜·수량 또는 제품 정보를 확인해 주세요."
    : response.status === 429 ? "요청이 많아요. 잠시 후 다시 시도해 주세요."
      : response.status === 413 ? "분석할 기록이 너무 많아요."
        : "서버에 연결하지 못했어요.", response.status)
  return validateResponse(await response.json())
}

// Shared only while requested, with a bounded, short-lived success cache.
export function createPredictionClient(baseUrl: string, timeoutMs = 45000) {
  const cache = new Map<string, { until: number; result: PredictionResponse }>()
  const pending = new Map<string, { controller: AbortController; users: number; promise: Promise<PredictionResponse>; cancel?: ReturnType<typeof setTimeout> }>()
  return {
    subscribe(request: PredictionRequest, force = false) {
      const key = JSON.stringify(request)
      for (const [k, v] of cache) if (v.until <= Date.now()) cache.delete(k)
      if (force) cache.delete(key)
      const cached = cache.get(key)
      if (cached) return { promise: Promise.resolve(cached.result), release() {} }
      let entry = pending.get(key)
      if (!entry) {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(new DOMException("분석 요청 시간이 초과됐어요.", "TimeoutError")), timeoutMs)
        entry = { controller, users: 0, promise: Promise.resolve(null as unknown as PredictionResponse) }
        const current = entry
        current.promise = fetchPrediction(baseUrl, request, controller.signal).then((result) => {
          cache.set(key, { until: Date.now() + (result.explanationSource === "ai" ? 300000 : 15000), result })
          while (cache.size > 32) cache.delete(cache.keys().next().value!)
          return result
        }).finally(() => {
          clearTimeout(timer)
          clearTimeout(current.cancel)
          if (pending.get(key) === current) pending.delete(key)
        })
        pending.set(key, current)
      }
      clearTimeout(entry.cancel)
      entry.users++
      const current = entry
      let released = false
      return { promise: current.promise, release() {
        if (released) return
        released = true
        current.users--
        // Allow React StrictMode's immediate effect remount to reuse this request.
        if (!current.users) current.cancel = setTimeout(() => {
          current.controller.abort()
          if (pending.get(key) === current) pending.delete(key)
        }, 0)
      } }
    },
  }
}
