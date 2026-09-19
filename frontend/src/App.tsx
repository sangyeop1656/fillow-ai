import { useEffect, useRef, useState } from "react"
import { Sidebar, BottomNav, Toast, type Screen } from "./components/Navigation"
import PurchaseForm from "./components/PurchaseForm"
import PurchaseCalendar from "./components/PurchaseCalendar"
import AnalysisScreen from "./components/AnalysisScreen"
import { samplePurchases } from "./data/samplePurchases"
import { emptyData, loadData, saveData } from "./services/storage"
import {
  formatDate,
  groupPurchases,
  predict,
  today,
} from "./services/prediction"
import type { Feedback, Purchase, StoreData } from "./types/purchase"

export default function App() {
  const [initial] = useState(() => {
    try {
      return { data: loadData(), error: "" }
    } catch {
      return {
        data: emptyData(),
        error:
          "저장된 기록을 읽지 못했어요. 브라우저 저장 공간 설정을 확인해 주세요. 기존 저장 내용은 덮어쓰지 않아요.",
      }
    }
  })
  const [data, setData] = useState(initial.data)
  const [screen, setScreen] = useState<Screen>("home")
  const [date, setDate] = useState(today())
  const [analysisKey, setAnalysisKey] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [storageError, setStorageError] = useState(initial.error)
  const [toast, setToast] = useState({ message: "", visible: false })
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const showToast = (message: string) => {
    clearTimeout(timer.current)
    setToast({ message, visible: true })
    timer.current = setTimeout(
      () => setToast((t) => ({ ...t, visible: false })),
      4500,
    )
  }
  const persist = (next: StoreData) => {
    if (initial.error) return false
    try {
      saveData(next)
      setData(next)
      setStorageError("")
      return true
    } catch {
      setStorageError(
        "기록을 저장하지 못했어요. 브라우저 저장 공간을 확인하고 다시 시도해 주세요.",
      )
      return false
    }
  }
  const groups = groupPurchases(data.purchases)
  const analysis = groups.find((g) => g.key === analysisKey)
  const hasSamples = data.purchases.some((p) => p.source === "sample")
  const loadSample = () => {
    const next = {
      ...data,
      purchases: [
        ...data.purchases,
        ...samplePurchases.filter(
          (p) => !data.purchases.some((r) => r.id === p.id),
        ),
      ],
    }
    if (persist(next)) {
      setDate(samplePurchases[samplePurchases.length - 1].date)
      showToast("샘플 구매 기록을 불러왔어요.")
    }
  }
  const savePurchase = (p: Purchase) => {
    if (!persist({ ...data, purchases: [...data.purchases, p] })) return false
    setDate(p.date)
    setScreen("calendar")
    showToast("구매 기록을 저장했어요.")
    return true
  }
  const openAnalysis = (key: string) => {
    setAnalysisKey(key)
    setScreen("analysis")
    window.scrollTo(0, 0)
  }
  const handleFeedback = (kind: Feedback["kind"]) => {
    if (!analysis) return
    const prediction = predict(analysis.records, data.feedback)
    if (!prediction) return
    const last = analysis.records[analysis.records.length - 1]
    if (kind === "bought" && analysis.records.some((p) => p.date === today()))
      return
    if (kind === "bought" && prediction.quantity > 10000) return
    const purchase: Purchase = {
      ...last,
      id: crypto.randomUUID(),
      date: today(),
      quantity: prediction.quantity,
      memo: kind === "bought" ? "오늘 구매했어요 피드백으로 등록" : last.memo,
    }
    const feedback: Feedback = {
      id: crypto.randomUUID(),
      productKey: analysis.key,
      kind,
      date: today(),
      recommendedDate: prediction.recommendedDate,
      ...(kind === "bought" ? { purchaseId: purchase.id } : {}),
    }
    if (
      persist({
        ...data,
        purchases:
          kind === "bought" ? [...data.purchases, purchase] : data.purchases,
        feedback: [...data.feedback, feedback],
      })
    ) {
      showToast("피드백을 저장했어요. 구매주기 안내에 반영할게요.")
      if (kind === "bought") {
        setDate(today())
        setScreen("calendar")
      }
    }
  }
  const productCards = (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {groups.map((g) => {
        const p = g.records[g.records.length - 1]
        const prediction = predict(g.records, data.feedback)
        return (
          <button
            key={g.key}
            className="card text-left hover:shadow-md transition"
            onClick={() => openAnalysis(g.key)}
          >
            <div className="flex items-start gap-3">
              <span className="w-12 h-12 rounded-2xl bg-lavender flex items-center justify-center text-2xl shrink-0">
                {p.category === "세탁용품"
                  ? "🧺"
                  : p.category === "욕실용품"
                    ? "🧴"
                    : p.category === "반려동물용품"
                      ? "🐾"
                      : "🧻"}
              </span>
              <div className="min-w-0">
                <p className="font-semibold break-words">
                  {p.name} {p.capacity}
                </p>
                <p className="text-xs text-purple mt-1">
                  {p.source === "sample" ? "샘플 데이터" : "직접 입력"} ·{" "}
                  {g.records.length}건
                </p>
              </div>
            </div>
            <p className="text-sm text-navy/60 mt-4">
              최근 구매 · {formatDate(p.date)}
            </p>
            <p className="text-sm mt-2 leading-6">
              {prediction
                ? `권장 구매일 · ${formatDate(prediction.recommendedDate)}`
                : g.records.length === 1
                  ? "첫 구매가 등록됐어요. 다음 구매 기록부터 개인 구매 주기를 분석할 수 있어요."
                  : "서로 다른 날짜의 구매 기록이 필요해요."}
            </p>
            {prediction?.provisional && (
              <p className="text-xs text-purple mt-2">
                하나의 간격으로 계산한 제한적인 추정이에요.
              </p>
            )}
            {prediction?.status === "overdue" && <p className="text-sm text-coral mt-3 font-semibold">구매 확인 필요 · 권장 구매일이 지났어요.</p>}
            {prediction?.status === "due_soon" && <p className="text-sm text-purple mt-3 font-semibold">권장 구매일이 다가왔어요. 재고를 확인해 주세요.</p>}
            <p className="text-xs text-purple mt-4">구매 주기 분석 보기 →</p>
          </button>
        )
      })}
    </div>
  )
  return (
    <div className="min-h-screen bg-bg">
      <Toast {...toast} />
      <Sidebar screen={screen} setScreen={setScreen} />
      <main className="lg:pl-60 pb-24 lg:pb-8 min-h-screen">
        <div className="max-w-5xl mx-auto px-4 lg:px-8 py-8 lg:py-12">
          <div className="lg:hidden font-display text-purple font-bold text-xl mb-6">
            Fillow
          </div>
          {storageError && (
            <p
              role="alert"
              className="bg-red-50 text-coral rounded-2xl p-4 mb-5"
            >
              {storageError}
            </p>
          )}
          {hasSamples && (
            <div className="bg-lavender text-purple rounded-2xl p-4 mb-6 text-sm">
              샘플 데이터가 포함되어 있어요. 직접 입력한 기록과 구분하여
              표시·분석해요.
            </div>
          )}
          {screen === "home" && (
            <>
              <div className="mb-10">
                <p className="text-sm text-purple font-medium mb-2">
                  {formatDate(today())}
                </p>
                <h1 className="text-3xl lg:text-4xl font-bold mb-2">
                  안녕하세요, 데모 사용자님 👋
                </h1>
                <p className="text-navy/60">다음 구매를 미리 준비해요</p>
              </div>
              <section className="rounded-3xl p-8 lg:p-10 mb-6 relative overflow-hidden bg-navy">
                <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-purple opacity-10 blur-3xl" />
                <div className="relative">
                  <span className="inline-flex rounded-full bg-purple/25 text-[#A594F9] border border-purple/30 text-xs px-3 py-1.5 mb-6">
                    ✦ FILLOW · 구매주기 안내
                  </span>
                  <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4 leading-tight">
                    떨어지기 전에, 필요한 만큼만.
                  </h2>
                  <p className="text-white/60 text-sm leading-relaxed mb-8 max-w-sm">
                    구매 기록을 바탕으로 다음 구매 시기와 최근 구매 수량을
                    참고값으로 알려드려요.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      className="btn-primary"
                      onClick={() => setFormOpen(true)}
                    >
                      구매 기록 추가
                    </button>
                    <button className="btn-secondary" onClick={loadSample}>
                      샘플 기록으로 체험
                    </button>
                  </div>
                </div>
              </section>
              <div className="grid grid-cols-3 gap-3 mb-8">
                {[
                  ["구매 기록", `${data.purchases.length}건`],
                  ["등록 제품", `${groups.length}개`],
                  [
                    "구매 추천",
                    `${groups.filter((g) => predict(g.records, data.feedback)).length}건`,
                  ],
                ].map(([label, value]) => (
                  <div className="card !p-4" key={label}>
                    <p className="text-xs text-navy/50 mb-2">{label}</p>
                    <p className="text-xl font-bold text-purple">{value}</p>
                  </div>
                ))}
              </div>
              {hasSamples && (
                <button
                  className="btn-secondary mb-6"
                  onClick={() => {
                    const sample = groups.find((g) => g.records[0]?.source === "sample")
                    const recommendation = sample && predict(sample.records, data.feedback)
                    if (recommendation) setDate(recommendation.recommendedDate)
                    setScreen("calendar")
                  }}
                >
                  샘플의 권장 구매일 보기 →
                </button>
              )}
              {groups.length > 0 && (
                <>
                  <h2 className="font-bold text-lg mb-4">나의 생활용품</h2>
                  {productCards}
                </>
              )}
            </>
          )}
          {(screen === "calendar" || screen === "history") && (
            <>
              <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
                <div>
                  <h1 className="text-2xl lg:text-3xl font-bold mb-2">
                    {screen === "calendar" ? "구매 캘린더" : "구매 기록"}
                  </h1>
                  <p className="text-sm text-navy/60">
                    구매 기록과 구매주기로 계산한 권장일을 한눈에 확인하세요.
                  </p>
                </div>
                <button
                  className="btn-primary"
                  onClick={() => setFormOpen(true)}
                >
                  구매 기록 추가
                </button>
              </div>
              {!data.purchases.length && (
                <div className="card !bg-lavender mb-6">
                  <p className="text-sm mb-3">
                    첫 구매를 등록하거나 샘플 기록으로 체험해 보세요.
                  </p>
                  <button className="btn-secondary" onClick={loadSample}>
                    샘플 기록으로 체험
                  </button>
                </div>
              )}
              {screen === "calendar" ? (
                <PurchaseCalendar
                  purchases={data.purchases}
                  feedback={data.feedback}
                  date={date}
                  onDate={setDate}
                  onAnalysis={openAnalysis}
                />
              ) : (
                productCards
              )}
            </>
          )}
          {screen === "analysis" && analysis && (
            <AnalysisScreen
              key={analysis.key}
              records={analysis.records}
              feedback={data.feedback}
              onBack={() => setScreen("calendar")}
              onFeedback={handleFeedback}
            />
          )}
          {screen === "import" && (
            <div className="max-w-xl space-y-5">
              <h1 className="text-2xl font-bold">Fillow 데모 안내</h1>
              <div className="card space-y-4">
                <p>
                  구매 기록을 직접 등록하면 개인별 구매 주기를 분석해 다음 구매
                  시기를 알려드려요.
                </p>
                <p className="text-sm text-navy/60">
                  로그인 없이 사용할 수 있어요. 기록은 현재 브라우저에 저장되며,
                  다른 기기와 공유되지 않아요. 브라우저 데이터를 삭제하면 기록도
                  삭제돼요.
                </p>
                <p className="text-sm text-navy/60">분석 시 제품명·구매일·수량·재고 피드백을 서버로 보내요. AI가 설정되어 있으면 제품명과 계산 요약을 Google Gemini로 보내 설명을 만들어요. 구매 메모와 구매처는 전송하지 않아요.</p>
                <p className="text-sm text-navy/60">구매 알림은 앱을 열었을 때 표시해요. 브라우저를 닫아도 오는 자동 푸시는 제공하지 않아요.</p>
                <button
                  className="btn-primary w-full"
                  onClick={() => setFormOpen(true)}
                >
                  구매 기록 추가
                </button>
                <button className="btn-secondary w-full" onClick={loadSample}>
                  샘플 기록으로 체험
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
      <BottomNav screen={screen} setScreen={setScreen} />
      {formOpen && (
        <PurchaseForm
          onClose={() => setFormOpen(false)}
          onSave={savePurchase}
        />
      )}
    </div>
  )
}
