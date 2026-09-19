import { useEffect, useState } from "react"
import type { Feedback, Purchase } from "../types/purchase"
import type { PredictionResponse } from "../types/prediction"
import { ApiError, createPredictionClient, makeRequest } from "./api"
import { today } from "./prediction"

const client = createPredictionClient(import.meta.env.VITE_API_BASE_URL || "")
type State = { key: string; status: "loading" | "success" | "error"; result?: PredictionResponse; error?: string; localAllowed?: boolean; slow?: boolean }

export function usePrediction(records: Purchase[], feedback: Feedback[]) {
  const key = JSON.stringify(makeRequest(records, feedback, today()))
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<State>({ key, status: "loading" })
  useEffect(() => {
    let active = true
    setState({ key, status: "loading" })
    const subscription = client.subscribe(JSON.parse(key), attempt > 0)
    const slow = setTimeout(() => { if (active) setState({ key, status: "loading", slow: true }) }, 4000)
    subscription.promise.then((result) => {
      if (active) setState({ key, status: "success", result })
    }).catch((error: unknown) => {
      if (active) setState({ key, status: "error", error: error instanceof ApiError ? error.message
        : "서버 응답을 받지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.",
        localAllowed: !(error instanceof ApiError && [413, 422].includes(error.status || 0)) })
    }).finally(() => clearTimeout(slow))
    return () => { active = false; clearTimeout(slow); subscription.release() }
  }, [key, attempt])
  return { ...(state.key === key ? state : { key, status: "loading" as const }), retry: () => setAttempt((n) => n + 1) }
}
