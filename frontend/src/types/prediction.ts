import type { predict } from "../services/prediction"

export type Prediction = NonNullable<ReturnType<typeof predict>>
export interface PredictionResponse {
  prediction: Prediction | null
  dataSufficiency: "insufficient" | "limited" | "available"
  explanation: string
  explanationSource: "ai" | "rules"
  notices: string[]
}
