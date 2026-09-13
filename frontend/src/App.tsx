import { useState, useEffect } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────
type Screen = "home" | "calendar" | "history" | "analysis" | "import";

interface CalendarEvent {
  day: number;
  type: "purchase" | "ai" | "completed" | "depleted";
  product: string;
  category: string;
  qty: number;
  store?: string;
  confidence?: number;
  depletionDate?: string;
  recommendedDate?: string;
}

interface Product {
  id: number;
  name: string;
  category: string;
  icon: string;
  lastPurchase: string;
  avgCycle: number;
  nextRecommended: string;
  status: "ai-ready" | "analyzing" | "completed";
  store: string;
  qty: number;
}

// ─── Data ────────────────────────────────────────────────────────────────────
const calendarEvents: Record<number, CalendarEvent> = {
  2: {
    day: 2,
    type: "purchase",
    product: "테크 세탁세제 3L",
    category: "세탁용품",
    qty: 1,
    store: "쿠팡",
  },
  8: {
    day: 8,
    type: "purchase",
    product: "샴푸 500ml",
    category: "욕실용품",
    qty: 1,
    store: "네이버쇼핑",
  },
  15: {
    day: 15,
    type: "ai",
    product: "두루마리 휴지 30롤",
    category: "생활용품",
    qty: 1,
    store: undefined,
    confidence: 91,
    depletionDate: "9월 21일",
    recommendedDate: "9월 15일",
  },
  29: {
    day: 29,
    type: "ai",
    product: "렌즈 세정액 500ml",
    category: "욕실용품",
    qty: 1,
    store: undefined,
    confidence: 86,
    depletionDate: "10월 2일",
    recommendedDate: "9월 29일",
  },
};

const products: Product[] = [
  {
    id: 1,
    name: "테크 세탁세제 3L",
    category: "세탁용품",
    icon: "🧺",
    lastPurchase: "9월 2일",
    avgCycle: 41,
    nextRecommended: "10월 6일",
    status: "ai-ready",
    store: "쿠팡",
    qty: 1,
  },
  {
    id: 2,
    name: "샴푸 500ml",
    category: "욕실용품",
    icon: "🧴",
    lastPurchase: "9월 8일",
    avgCycle: 35,
    nextRecommended: "10월 10일",
    status: "analyzing",
    store: "네이버쇼핑",
    qty: 1,
  },
  {
    id: 3,
    name: "두루마리 휴지 30롤",
    category: "생활용품",
    icon: "🧻",
    lastPurchase: "8월 15일",
    avgCycle: 30,
    nextRecommended: "9월 15일",
    status: "ai-ready",
    store: "쿠팡",
    qty: 1,
  },
  {
    id: 4,
    name: "렌즈 세정액 500ml",
    category: "욕실용품",
    icon: "👁️",
    lastPurchase: "8월 5일",
    avgCycle: 55,
    nextRecommended: "9월 29일",
    status: "ai-ready",
    store: "쿠팡",
    qty: 1,
  },
  {
    id: 5,
    name: "바디워시 900ml",
    category: "욕실용품",
    icon: "🚿",
    lastPurchase: "8월 20일",
    avgCycle: 45,
    nextRecommended: "10월 4일",
    status: "completed",
    store: "쿠팡",
    qty: 2,
  },
  {
    id: 6,
    name: "치약 100g × 3",
    category: "욕실용품",
    icon: "🪥",
    lastPurchase: "7월 30일",
    avgCycle: 90,
    nextRecommended: "10월 28일",
    status: "analyzing",
    store: "네이버쇼핑",
    qty: 1,
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function classNames(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

// September 2026: day 1 = Tuesday (index 2, Sun=0)
function buildCalendar() {
  const startDay = 2; // Tuesday
  const totalDays = 30;
  const weeks: (number | null)[][] = [];
  let day = 1;
  let week: (number | null)[] = Array(startDay).fill(null);

  while (day <= totalDays) {
    week.push(day++);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) {
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  return weeks;
}

const calendarWeeks = buildCalendar();
const TODAY = 13;

// ─── NavIcon ──────────────────────────────────────────────────────────────────
function CalIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}
function HistIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" />
    </svg>
  );
}
function UserIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function HomeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}
function SparkleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
    </svg>
  );
}
function ChevronLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function ArrowLeft() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
function UploadIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({ screen, setScreen }: { screen: Screen; setScreen: (s: Screen) => void }) {
  const items = [
    { id: "home" as Screen, label: "홈", icon: <HomeIcon /> },
    { id: "calendar" as Screen, label: "구매 캘린더", icon: <CalIcon /> },
    { id: "history" as Screen, label: "구매 기록", icon: <HistIcon /> },
    { id: "import" as Screen, label: "마이 페이지", icon: <UserIcon /> },
  ];
  return (
    <aside
      className="hidden lg:flex flex-col fixed top-0 left-0 h-screen w-60 z-30"
      style={{ background: "#16141F" }}
    >
      {/* Logo */}
      <div className="px-6 pt-8 pb-6">
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
            style={{ background: "#6C5CE7", fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            R
          </div>
          <span
            className="text-white text-xl font-semibold tracking-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Re:stock
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => setScreen(item.id)}
            className={classNames(
              "w-full flex items-center gap-3 px-3 py-3 rounded-xl mb-1 text-sm font-medium transition-all duration-150",
              screen === item.id
                ? "text-white"
                : "text-white/40 hover:text-white/70 hover:bg-white/5"
            )}
            style={screen === item.id ? { background: "rgba(108,92,231,0.25)", color: "#A594F9" } : {}}
          >
            <span style={{ color: screen === item.id ? "#A594F9" : undefined }}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* AI Hint */}
      <div className="mx-4 mb-8 rounded-2xl p-4" style={{ background: "rgba(108,92,231,0.15)", border: "1px solid rgba(108,92,231,0.2)" }}>
        <div className="flex items-center gap-1.5 mb-1.5">
          <span style={{ color: "#A594F9" }}><SparkleIcon /></span>
          <span className="text-xs font-medium" style={{ color: "#A594F9" }}>AI 메시지</span>
        </div>
        <p className="text-white/60 text-xs leading-relaxed">
          AI가 필요한 때만<br />구매를 알려드려요.
        </p>
      </div>
    </aside>
  );
}

// ─── BottomNav ────────────────────────────────────────────────────────────────
function BottomNav({ screen, setScreen }: { screen: Screen; setScreen: (s: Screen) => void }) {
  const items = [
    { id: "home" as Screen, label: "홈", icon: <HomeIcon /> },
    { id: "calendar" as Screen, label: "캘린더", icon: <CalIcon /> },
    { id: "history" as Screen, label: "구매 기록", icon: <HistIcon /> },
    { id: "import" as Screen, label: "마이", icon: <UserIcon /> },
  ];
  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 flex border-t"
      style={{
        background: "rgba(255,255,255,0.95)",
        backdropFilter: "blur(12px)",
        borderColor: "rgba(33,31,44,0.08)",
      }}
    >
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => setScreen(item.id)}
          className="flex-1 flex flex-col items-center gap-1 py-3 transition-colors"
          style={{ color: screen === item.id ? "#6C5CE7" : "#211F2C66" }}
        >
          {item.icon}
          <span className="text-[10px] font-medium">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, visible }: { message: string; visible: boolean }) {
  return (
    <div
      className="fixed top-6 left-1/2 z-50 transition-all duration-300"
      style={{
        transform: `translateX(-50%) translateY(${visible ? 0 : -80}px)`,
        opacity: visible ? 1 : 0,
        pointerEvents: "none",
      }}
    >
      <div
        className="px-5 py-3 rounded-2xl text-white text-sm font-medium shadow-lg"
        style={{ background: "#211F2C", maxWidth: "360px" }}
      >
        {message}
      </div>
    </div>
  );
}

// ─── Screen: Home ─────────────────────────────────────────────────────────────
function HomeScreen({
  demoLoaded,
  onLoadDemo,
  setScreen,
  showToast,
}: {
  demoLoaded: boolean;
  onLoadDemo: () => void;
  setScreen: (s: Screen) => void;
  showToast: (m: string) => void;
}) {
  const [loading, setLoading] = useState(false);

  const handleDemo = () => {
    if (demoLoaded) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onLoadDemo();
      showToast("쿠팡·네이버쇼핑 데모 구매 내역 12건을 불러왔어요.");
    }, 1400);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 lg:px-8 py-8 lg:py-12">
      {/* Greeting */}
      <div className="mb-10">
        <p className="text-sm font-medium mb-2" style={{ color: "#6C5CE7" }}>
          2026년 9월 13일 일요일
        </p>
        <h1
          className="text-3xl lg:text-4xl font-bold mb-2"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#211F2C" }}
        >
          안녕하세요, 상엽님 👋
        </h1>
        <p className="text-lg" style={{ color: "#211F2C99" }}>
          다음 구매를 미리 준비해요
        </p>
      </div>

      {/* Demo Button */}
      {!demoLoaded && (
        <div
          className="rounded-2xl p-4 mb-8 flex items-center justify-between gap-4 flex-wrap"
          style={{ background: "#EDE9FF", border: "1px solid rgba(108,92,231,0.2)" }}
        >
          <div>
            <p className="text-sm font-semibold mb-0.5" style={{ color: "#6C5CE7" }}>
              데모 모드
            </p>
            <p className="text-xs" style={{ color: "#211F2C80" }}>
              공모전 심사용 샘플 구매 내역으로 서비스를 체험하세요
            </p>
          </div>
          <button
            onClick={handleDemo}
            disabled={loading}
            className="shrink-0 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-95 disabled:opacity-70"
            style={{ background: "#6C5CE7" }}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                불러오는 중...
              </span>
            ) : (
              "데모 내역 불러오기"
            )}
          </button>
        </div>
      )}

      {demoLoaded && (
        <div
          className="rounded-2xl p-4 mb-8 flex items-center gap-3"
          style={{ background: "#E8F7F1", border: "1px solid rgba(22,135,91,0.2)" }}
        >
          <span className="text-green-600 text-lg">✓</span>
          <p className="text-sm font-medium" style={{ color: "#16875B" }}>
            데모 구매 내역 12건이 연결되었어요
          </p>
        </div>
      )}

      {/* Hero Card */}
      <div
        className="rounded-3xl p-8 lg:p-10 mb-6 relative overflow-hidden"
        style={{ background: "#211F2C" }}
      >
        <div
          className="absolute -top-16 -right-16 w-64 h-64 rounded-full opacity-10"
          style={{ background: "#6C5CE7", filter: "blur(48px)" }}
        />
        <div className="relative z-10">
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold mb-6"
            style={{
              background: "rgba(108,92,231,0.25)",
              color: "#A594F9",
              border: "1px solid rgba(108,92,231,0.3)",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              letterSpacing: "0.05em",
            }}
          >
            <SparkleIcon /> AI REPLENISHMENT
          </div>
          <h2
            className="text-3xl lg:text-4xl font-bold text-white mb-4 leading-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            떨어지기 전에,<br />필요한 만큼만.
          </h2>
          <p className="text-white/50 text-sm leading-relaxed mb-8 max-w-sm">
            구매 기록을 분석해 생활용품의 다음 구매 시기와 적정 수량을 알려드려요.
          </p>
          <button
            onClick={() => setScreen("calendar")}
            className="px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-95"
            style={{ background: "#6C5CE7" }}
          >
            이번 달 추천 보기 →
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "분석한 구매 기록", value: demoLoaded ? "12건" : "0건", color: "#211F2C" },
          { label: "이번 달 구매 추천", value: demoLoaded ? "2개" : "—", color: "#6C5CE7" },
          { label: "분석 중인 생활용품", value: demoLoaded ? "4개" : "—", color: "#211F2C" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl p-4 lg:p-5"
            style={{ background: "#fff", border: "1px solid rgba(33,31,44,0.07)", boxShadow: "0 1px 8px rgba(33,31,44,0.04)" }}
          >
            <p className="text-2xl lg:text-3xl font-bold mb-1" style={{ color: card.color, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {card.value}
            </p>
            <p className="text-xs leading-snug" style={{ color: "#211F2C66" }}>
              {card.label}
            </p>
          </div>
        ))}
      </div>

      {/* Process Steps */}
      {demoLoaded && (
        <div className="mt-8 rounded-2xl p-6" style={{ background: "#fff", border: "1px solid rgba(33,31,44,0.07)" }}>
          <p className="text-xs font-semibold mb-4 uppercase tracking-widest" style={{ color: "#211F2C40", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            분석 흐름
          </p>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { label: "구매 기록\n수집", done: true },
              { label: "AI 소비 주기\n분석", done: true },
              { label: "소진 예상일\n예측", done: true },
              { label: "구매 시기\n추천", done: false },
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-2 shrink-0">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                    style={step.done ? { background: "#16875B", color: "#fff" } : { background: "#EDE9FF", color: "#6C5CE7" }}
                  >
                    {step.done ? <CheckIcon /> : i + 1}
                  </div>
                  <p className="text-[10px] text-center leading-tight whitespace-pre" style={{ color: "#211F2C80" }}>
                    {step.label}
                  </p>
                </div>
                {i < 3 && (
                  <div className="w-8 h-px mb-4 shrink-0" style={{ background: i < 2 ? "#16875B" : "#211F2C15" }} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Screen: Calendar ─────────────────────────────────────────────────────────
function CalendarScreen({
  demoLoaded,
  setScreen,
  setAnalysisProduct,
}: {
  demoLoaded: boolean;
  setScreen: (s: Screen) => void;
  setAnalysisProduct: (p: Product | null) => void;
}) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const dayLabels = ["일", "월", "화", "수", "목", "금", "토"];

  const selectedEvent = selectedDay ? calendarEvents[selectedDay] : null;

  const EventDot = ({ day }: { day: number }) => {
    const evt = calendarEvents[day];
    if (!evt || !demoLoaded) return null;
    if (evt.type === "purchase") {
      return <span className="block w-1.5 h-1.5 rounded-full mx-auto mt-0.5" style={{ background: "#211F2C40" }} />;
    }
    if (evt.type === "ai") {
      return (
        <span className="block w-1.5 h-1.5 rounded-full mx-auto mt-0.5 animate-pulse" style={{ background: "#6C5CE7" }} />
      );
    }
    return null;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-8 lg:py-12">
      <div className="mb-8">
        <h2
          className="text-2xl lg:text-3xl font-bold mb-2"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#211F2C" }}
        >
          구매 캘린더
        </h2>
        <p className="text-sm" style={{ color: "#211F2C66" }}>
          구매 기록과 AI 추천일을 한눈에 확인하세요.
        </p>
      </div>

      {!demoLoaded && (
        <div className="rounded-2xl p-6 mb-6 text-center" style={{ background: "#EDE9FF" }}>
          <p className="text-sm" style={{ color: "#6C5CE7" }}>
            홈에서 데모 내역을 불러오면 캘린더에 구매 기록이 표시돼요.
          </p>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[1fr_320px] lg:gap-6">
        {/* Calendar */}
        <div className="rounded-3xl p-5 lg:p-6" style={{ background: "#fff", border: "1px solid rgba(33,31,44,0.07)", boxShadow: "0 1px 16px rgba(33,31,44,0.05)" }}>
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <button className="w-8 h-8 rounded-full flex items-center justify-center transition hover:bg-black/5" style={{ color: "#211F2C60" }}>
              <ChevronLeft />
            </button>
            <h3 className="font-bold text-base" style={{ color: "#211F2C", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              2026년 9월
            </h3>
            <button className="w-8 h-8 rounded-full flex items-center justify-center transition hover:bg-black/5" style={{ color: "#211F2C60" }}>
              <ChevronRight />
            </button>
          </div>

          {/* Day labels */}
          <div className="grid grid-cols-7 mb-2">
            {dayLabels.map((d) => (
              <div key={d} className="text-center text-xs font-medium py-1" style={{ color: "#211F2C40" }}>
                {d}
              </div>
            ))}
          </div>

          {/* Days */}
          <div className="space-y-1">
            {calendarWeeks.map((week, wi) => (
              <div key={wi} className="grid grid-cols-7">
                {week.map((day, di) => {
                  const evt = day ? calendarEvents[day] : null;
                  const isToday = day === TODAY;
                  const isSelected = day === selectedDay;
                  const isAI = evt?.type === "ai";
                  const isPurchase = evt?.type === "purchase";

                  return (
                    <div key={di} className="flex flex-col items-center py-1">
                      {day ? (
                        <button
                          onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                          className={classNames(
                            "w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-150 relative",
                            isSelected
                              ? "text-white"
                              : isToday
                              ? "font-bold"
                              : "hover:bg-black/5"
                          )}
                          style={{
                            background: isSelected
                              ? "#6C5CE7"
                              : isAI && demoLoaded
                              ? "#EDE9FF"
                              : undefined,
                            color: isSelected
                              ? "#fff"
                              : isToday
                              ? "#6C5CE7"
                              : "#211F2C",
                            boxShadow: isAI && !isSelected && demoLoaded
                              ? "0 0 0 1.5px #6C5CE7"
                              : undefined,
                          }}
                        >
                          {day}
                          {isToday && !isSelected && (
                            <span
                              className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                              style={{ background: "#6C5CE7" }}
                            />
                          )}
                        </button>
                      ) : (
                        <div className="w-9 h-9" />
                      )}
                      {day && <EventDot day={day} />}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Legend */}
          {demoLoaded && (
            <div className="flex flex-wrap gap-4 mt-5 pt-5" style={{ borderTop: "1px solid rgba(33,31,44,0.07)" }}>
              {[
                { color: "#211F2C40", label: "실제 구매", type: "dot" },
                { color: "#6C5CE7", label: "AI 추천", type: "outline" },
              ].map((l) => (
                <div key={l.label} className="flex items-center gap-1.5">
                  {l.type === "dot" ? (
                    <span className="w-2 h-2 rounded-full" style={{ background: l.color }} />
                  ) : (
                    <span className="w-5 h-5 rounded-full text-xs flex items-center justify-center" style={{ background: "#EDE9FF", border: "1.5px solid #6C5CE7", color: "#6C5CE7", fontSize: 9, fontWeight: 700 }}>
                      AI
                    </span>
                  )}
                  <span className="text-xs" style={{ color: "#211F2C60" }}>{l.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div>
          {selectedEvent && demoLoaded ? (
            <DetailPanel
              event={selectedEvent}
              onAnalysis={() => {
                const prod = products.find((p) => p.name === selectedEvent.product) || products[0];
                setAnalysisProduct(prod);
                setScreen("analysis");
              }}
            />
          ) : (
            <div
              className="hidden lg:flex items-center justify-center h-full rounded-3xl min-h-48"
              style={{ background: "#F5F4F8", border: "1.5px dashed rgba(33,31,44,0.12)" }}
            >
              <p className="text-sm text-center px-6" style={{ color: "#211F2C40" }}>
                날짜를 선택하면<br />구매 정보가 여기에 표시돼요
              </p>
            </div>
          )}

          {/* Mobile detail (below calendar) */}
          {selectedEvent && demoLoaded && (
            <div className="lg:hidden mt-4">
              {/* already rendered above; skip duplicating */}
            </div>
          )}
        </div>
      </div>

      {/* Mobile selected detail rendered below calendar */}
      {selectedEvent && demoLoaded && (
        <div className="lg:hidden mt-4">
          <DetailPanel
            event={selectedEvent}
            onAnalysis={() => {
              const prod = products.find((p) => p.name === selectedEvent.product) || products[0];
              setAnalysisProduct(prod);
              setScreen("analysis");
            }}
          />
        </div>
      )}
    </div>
  );
}

function DetailPanel({ event, onAnalysis }: { event: CalendarEvent; onAnalysis: () => void }) {
  const isAI = event.type === "ai";
  return (
    <div
      className="rounded-3xl p-5 lg:p-6"
      style={{ background: isAI ? "#EDE9FF" : "#fff", border: isAI ? "1.5px solid rgba(108,92,231,0.2)" : "1px solid rgba(33,31,44,0.07)", boxShadow: "0 1px 16px rgba(33,31,44,0.05)" }}
    >
      <div className="flex items-center gap-2 mb-4">
        <span
          className="px-2.5 py-1 rounded-full text-xs font-semibold"
          style={isAI ? { background: "#6C5CE7", color: "#fff" } : { background: "#F5F4F8", color: "#211F2C80" }}
        >
          {isAI ? "AI 추천" : "실제 구매"}
        </span>
        <span className="text-xs" style={{ color: "#211F2C60" }}>9월 {event.day}일</span>
      </div>

      <p className="font-bold text-lg mb-1" style={{ color: "#211F2C", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        {event.product}
      </p>
      <p className="text-xs mb-5" style={{ color: "#211F2C60" }}>{event.category}</p>

      <div className="space-y-3">
        {isAI ? (
          <>
            <Row label="추천 수량" value={`${event.qty}개`} />
            <Row label="예상 소진일" value={event.depletionDate!} />
            <Row label="권장 구매일" value={`9월 ${event.day}일`} highlight />
            <Row label="예측 신뢰도" value={`${event.confidence}%`} />
          </>
        ) : (
          <>
            <Row label="구매 유형" value="실제 구매" />
            <Row label="구매 수량" value={`${event.qty}개`} />
            <Row label="구매처" value={event.store!} />
            <Row label="구매일" value={`2026년 9월 ${event.day}일`} />
          </>
        )}
      </div>

      <div className="mt-5 flex flex-col gap-2">
        {isAI && (
          <button
            onClick={onAnalysis}
            className="w-full py-3 rounded-xl text-sm font-semibold text-white transition hover:opacity-90 active:scale-95"
            style={{ background: "#6C5CE7" }}
          >
            AI 분석 보기
          </button>
        )}
        <button
          className="w-full py-3 rounded-xl text-sm font-medium transition hover:bg-black/5"
          style={{ background: "rgba(33,31,44,0.05)", color: "#211F2C" }}
        >
          구매 기록 추가
        </button>
      </div>
    </div>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs" style={{ color: "#211F2C60" }}>{label}</span>
      <span className="text-sm font-semibold" style={{ color: highlight ? "#6C5CE7" : "#211F2C" }}>
        {value}
      </span>
    </div>
  );
}

// ─── Screen: History ──────────────────────────────────────────────────────────
function HistoryScreen({
  demoLoaded,
  setScreen,
  setAnalysisProduct,
}: {
  demoLoaded: boolean;
  setScreen: (s: Screen) => void;
  setAnalysisProduct: (p: Product | null) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("전체");
  const filters = ["전체", "세탁용품", "욕실용품", "생활용품", "반려동물용품"];

  const statusLabel: Record<Product["status"], string> = {
    "ai-ready": "분석 완료",
    analyzing: "분석 중",
    completed: "구매 완료",
  };
  const statusColor: Record<Product["status"], { bg: string; text: string }> = {
    "ai-ready": { bg: "#EDE9FF", text: "#6C5CE7" },
    analyzing: { bg: "#FFF4ED", text: "#D8664A" },
    completed: { bg: "#E8F7F1", text: "#16875B" },
  };

  const filtered = products.filter((p) => {
    const matchSearch = p.name.includes(search) || p.category.includes(search);
    const matchFilter = filter === "전체" || p.category === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="max-w-3xl mx-auto px-4 lg:px-8 py-8 lg:py-12">
      <div className="mb-8">
        <h2
          className="text-2xl lg:text-3xl font-bold mb-2"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#211F2C" }}
        >
          구매 기록
        </h2>
        <p className="text-sm" style={{ color: "#211F2C66" }}>
          소비 주기별로 관리하는 생활용품 목록이에요.
        </p>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#211F2C40" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          placeholder="제품명 또는 카테고리 검색"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-2xl text-sm outline-none"
          style={{
            background: "#fff",
            border: "1px solid rgba(33,31,44,0.1)",
            color: "#211F2C",
          }}
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="shrink-0 px-4 py-2 rounded-full text-xs font-medium transition-all"
            style={
              filter === f
                ? { background: "#6C5CE7", color: "#fff" }
                : { background: "#fff", color: "#211F2C80", border: "1px solid rgba(33,31,44,0.1)" }
            }
          >
            {f}
          </button>
        ))}
      </div>

      {!demoLoaded ? (
        <div className="rounded-2xl p-10 text-center" style={{ background: "#EDE9FF" }}>
          <p className="text-sm" style={{ color: "#6C5CE7" }}>홈에서 데모 내역을 불러오면 제품 목록이 표시돼요.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((prod) => (
            <div
              key={prod.id}
              className="rounded-2xl p-4 lg:p-5 transition-all duration-150 hover:shadow-md cursor-pointer"
              style={{ background: "#fff", border: "1px solid rgba(33,31,44,0.07)", boxShadow: "0 1px 8px rgba(33,31,44,0.04)" }}
              onClick={() => {
                setAnalysisProduct(prod);
                setScreen("analysis");
              }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                  style={{ background: "#F5F4F8" }}
                >
                  {prod.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="font-semibold text-sm leading-tight" style={{ color: "#211F2C" }}>
                      {prod.name}
                    </p>
                    <span
                      className="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-medium"
                      style={{ background: statusColor[prod.status].bg, color: statusColor[prod.status].text }}
                    >
                      {statusLabel[prod.status]}
                    </span>
                  </div>
                  <p className="text-xs mb-3" style={{ color: "#211F2C50" }}>{prod.category}</p>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <p className="text-[10px] mb-0.5" style={{ color: "#211F2C40" }}>최근 구매</p>
                      <p className="text-xs font-medium" style={{ color: "#211F2C" }}>{prod.lastPurchase}</p>
                    </div>
                    <div>
                      <p className="text-[10px] mb-0.5" style={{ color: "#211F2C40" }}>평균 주기</p>
                      <p className="text-xs font-medium" style={{ color: "#211F2C" }}>{prod.avgCycle}일</p>
                    </div>
                    <div>
                      <p className="text-[10px] mb-0.5" style={{ color: "#211F2C40" }}>다음 추천</p>
                      <p className="text-xs font-medium" style={{ color: prod.status === "ai-ready" ? "#6C5CE7" : "#211F2C" }}>
                        {prod.nextRecommended}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Screen: AI Analysis ──────────────────────────────────────────────────────
function AnalysisScreen({
  product,
  onBack,
  showToast,
}: {
  product: Product;
  onBack: () => void;
  showToast: (m: string) => void;
}) {
  const [feedback, setFeedback] = useState<"still-left" | "depleted" | null>(null);

  const timeline = [
    { date: "6월 12일", label: "구매", interval: null, predicted: false },
    { date: "7월 24일", label: "구매", interval: "42일 간격", predicted: false },
    { date: "9월 2일", label: "구매", interval: "40일 간격", predicted: false },
    { date: "10월 9일", label: "예상 소진", interval: null, predicted: true },
    { date: "10월 6일", label: "권장 구매", interval: null, predicted: true },
  ];

  const stats = [
    { label: "평균 구매 주기", value: "41일" },
    { label: "최근 구매 주기", value: "40일" },
    { label: "예상 소진일", value: "10월 9일" },
    { label: "권장 구매일", value: "10월 6일", accent: true },
    { label: "추천 수량", value: "1개" },
    { label: "예측 신뢰도", value: "86%" },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 lg:px-8 py-8 lg:py-12 pb-24 lg:pb-12">
      {/* Back */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm font-medium mb-8 transition-opacity hover:opacity-70"
        style={{ color: "#211F2C80" }}
      >
        <ArrowLeft /> 구매 캘린더로 돌아가기
      </button>

      {/* Product header */}
      <div
        className="rounded-3xl p-6 mb-6"
        style={{ background: "#211F2C" }}
      >
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0"
            style={{ background: "rgba(255,255,255,0.08)" }}
          >
            {product.icon}
          </div>
          <div>
            <p className="text-white/50 text-xs mb-1">{product.category}</p>
            <p className="text-white font-bold text-lg" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              {product.name}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-5">
          <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.06)" }}>
            <p className="text-white/40 text-xs mb-1">최근 구매일</p>
            <p className="text-white text-sm font-semibold">{product.lastPurchase}</p>
          </div>
          <div className="rounded-xl p-3" style={{ background: "rgba(108,92,231,0.3)" }}>
            <p className="text-purple-200/70 text-xs mb-1">권장 구매일</p>
            <p className="text-white text-sm font-semibold">{product.nextRecommended}</p>
          </div>
        </div>
      </div>

      {/* Timeline */}
      <div
        className="rounded-3xl p-6 mb-6"
        style={{ background: "#fff", border: "1px solid rgba(33,31,44,0.07)" }}
      >
        <p className="text-xs font-semibold uppercase tracking-widest mb-5" style={{ color: "#211F2C40", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          구매 타임라인
        </p>
        <div className="relative">
          <div className="absolute left-3 top-3 bottom-3 w-px" style={{ background: "linear-gradient(to bottom, #211F2C20, #6C5CE7)" }} />
          <div className="space-y-5 pl-8">
            {timeline.map((t, i) => (
              <div key={i} className="relative">
                <div
                  className="absolute -left-8 top-1 w-3 h-3 rounded-full border-2 flex items-center justify-center"
                  style={
                    t.predicted
                      ? { background: "#EDE9FF", borderColor: "#6C5CE7" }
                      : { background: "#211F2C", borderColor: "#211F2C" }
                  }
                />
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: t.predicted ? "#6C5CE7" : "#211F2C" }}
                    >
                      {t.label}
                    </p>
                    <p className="text-xs" style={{ color: "#211F2C60" }}>{t.date}</p>
                  </div>
                  {t.interval && (
                    <span className="text-xs px-2.5 py-1 rounded-full shrink-0" style={{ background: "#F5F4F8", color: "#211F2C60" }}>
                      {t.interval}
                    </span>
                  )}
                  {t.predicted && (
                    <span className="text-xs px-2.5 py-1 rounded-full shrink-0" style={{ background: "#EDE9FF", color: "#6C5CE7" }}>
                      AI 예측
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Analysis Card */}
      <div
        className="rounded-3xl p-6 mb-6"
        style={{ background: "#EDE9FF", border: "1.5px solid rgba(108,92,231,0.2)" }}
      >
        <div className="flex items-center gap-2 mb-4">
          <span style={{ color: "#6C5CE7" }}><SparkleIcon /></span>
          <p className="text-sm font-bold" style={{ color: "#6C5CE7" }}>AI 추천 이유</p>
        </div>
        <p className="text-sm leading-relaxed mb-6" style={{ color: "#211F2C" }}>
          최근 구매 간격이 42일에서 40일로 짧아지고 있어 평소보다 <strong>3일 빠른 구매</strong>를 추천했어요.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-5">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl p-3.5" style={{ background: "rgba(255,255,255,0.7)" }}>
              <p className="text-xs mb-1" style={{ color: "#211F2C60" }}>{s.label}</p>
              <p className="text-sm font-bold" style={{ color: s.accent ? "#6C5CE7" : "#211F2C" }}>
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Confidence bar */}
        <div>
          <div className="flex justify-between mb-2">
            <p className="text-xs" style={{ color: "#211F2C60" }}>예측 신뢰도</p>
            <p className="text-xs font-bold" style={{ color: "#6C5CE7" }}>86%</p>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(108,92,231,0.15)" }}>
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: "86%", background: "#6C5CE7" }}
            />
          </div>
          <p className="text-[10px] mt-1.5" style={{ color: "#211F2C40" }}>
            * 실제 소비량에 따라 달라질 수 있어요
          </p>
        </div>
      </div>

      {/* Feedback */}
      {!feedback ? (
        <div
          className="rounded-3xl p-6"
          style={{ background: "#fff", border: "1px solid rgba(33,31,44,0.07)" }}
        >
          <p className="text-sm font-semibold mb-1" style={{ color: "#211F2C" }}>현재 재고 상태는요?</p>
          <p className="text-xs mb-5" style={{ color: "#211F2C60" }}>
            피드백을 반영해 다음 예측을 조정해요.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => {
                setFeedback("still-left");
                showToast("피드백을 반영해 다음 예측을 조정할게요.");
              }}
              className="flex-1 py-3 rounded-xl text-sm font-medium transition hover:opacity-90"
              style={{ background: "#F5F4F8", color: "#211F2C", border: "1.5px solid rgba(33,31,44,0.1)" }}
            >
              아직 남았어요
            </button>
            <button
              onClick={() => {
                setFeedback("depleted");
                showToast("피드백을 반영해 다음 예측을 조정할게요.");
              }}
              className="flex-1 py-3 rounded-xl text-sm font-medium transition hover:opacity-90"
              style={{ background: "#FFF0ED", color: "#D8664A", border: "1.5px solid rgba(216,102,74,0.2)" }}
            >
              이미 떨어졌어요
            </button>
          </div>
        </div>
      ) : (
        <div
          className="rounded-3xl p-6 text-center"
          style={{ background: "#E8F7F1", border: "1.5px solid rgba(22,135,91,0.2)" }}
        >
          <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: "#16875B" }}>
            <CheckIcon />
          </div>
          <p className="text-sm font-semibold mb-1" style={{ color: "#16875B" }}>
            피드백 반영 완료
          </p>
          <p className="text-xs" style={{ color: "#16875B80" }}>
            {feedback === "still-left"
              ? "다음 권장 구매일을 늦춰서 조정했어요."
              : "예측 주기를 앞당겨 다음 권장일을 조정했어요."}
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Screen: Import (마이 페이지) ─────────────────────────────────────────────
function ImportScreen({ showToast }: { showToast: (m: string) => void }) {
  return (
    <div className="max-w-xl mx-auto px-4 lg:px-8 py-8 lg:py-12">
      <h2
        className="text-2xl lg:text-3xl font-bold mb-2"
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#211F2C" }}
      >
        구매 기록 불러오기
      </h2>
      <p className="text-sm mb-8" style={{ color: "#211F2C66" }}>
        구매 내역을 연결해 AI 소비 주기 분석을 시작하세요.
      </p>

      <div className="space-y-3 mb-8">
        {[
          {
            title: "데모 구매 내역으로 체험",
            desc: "공모전 심사를 위한 샘플 구매 기록을 불러옵니다.",
            icon: "🧪",
            active: true,
            onClick: () => showToast("데모 구매 내역 12건을 불러왔어요."),
          },
          {
            title: "주문 내역 이미지 업로드",
            desc: "주문 내역 화면을 올리면 제품명과 구매일을 인식합니다.",
            icon: null,
            iconComponent: <UploadIcon />,
            active: true,
            onClick: () => showToast("이미지 업로드 기능을 준비 중이에요."),
          },
          {
            title: "직접 구매 기록 추가",
            desc: "제품명, 구매일, 수량을 직접 입력합니다.",
            icon: null,
            iconComponent: <PlusIcon />,
            active: true,
            onClick: () => showToast("직접 입력 기능을 준비 중이에요."),
          },
        ].map((item, i) => (
          <button
            key={i}
            onClick={item.onClick}
            className="w-full rounded-2xl p-5 flex items-center gap-4 text-left transition-all duration-150 hover:shadow-md active:scale-[0.99]"
            style={{ background: "#fff", border: "1px solid rgba(33,31,44,0.08)", boxShadow: "0 1px 8px rgba(33,31,44,0.04)" }}
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
              style={{ background: i === 0 ? "#EDE9FF" : "#F5F4F8", color: "#6C5CE7" }}
            >
              {item.icon || item.iconComponent}
            </div>
            <div>
              <p className="text-sm font-semibold mb-0.5" style={{ color: "#211F2C" }}>
                {item.title}
              </p>
              <p className="text-xs leading-snug" style={{ color: "#211F2C60" }}>
                {item.desc}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Notice */}
      <div
        className="rounded-2xl p-4"
        style={{ background: "#F5F4F8", border: "1px solid rgba(33,31,44,0.08)" }}
      >
        <p className="text-xs leading-relaxed" style={{ color: "#211F2C60" }}>
          현재 버전은 데모 구매 내역과 이미지 업로드를 지원합니다. 쇼핑 플랫폼 직접 연동은 향후 제휴 API를 통해 제공할 예정입니다.
        </p>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [analysisProduct, setAnalysisProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState({ visible: false, message: "" });

  const showToast = (message: string) => {
    setToast({ visible: true, message });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 3000);
  };

  // When analysis is triggered
  useEffect(() => {
    if (screen === "analysis" && !demoLoaded) {
      setScreen("home");
    }
  }, [screen, demoLoaded]);

  const handleBack = () => {
    setScreen("calendar");
  };

  return (
    <div className="min-h-screen" style={{ background: "#F5F4F8" }}>
      <Toast message={toast.message} visible={toast.visible} />

      {/* Desktop Sidebar */}
      <Sidebar screen={screen} setScreen={setScreen} />

      {/* Main content */}
      <main className="lg:pl-60 pb-20 lg:pb-0 min-h-screen">
        {screen === "home" && (
          <HomeScreen
            demoLoaded={demoLoaded}
            onLoadDemo={() => {
              setDemoLoaded(true);
              setTimeout(() => showToast("AI가 제품별 소비 주기를 분석하고 있어요."), 1800);
              setTimeout(() => showToast("다음 구매 시기 예측이 완료됐어요."), 4000);
            }}
            setScreen={setScreen}
            showToast={showToast}
          />
        )}
        {screen === "calendar" && (
          <CalendarScreen
            demoLoaded={demoLoaded}
            setScreen={setScreen}
            setAnalysisProduct={setAnalysisProduct}
          />
        )}
        {screen === "history" && (
          <HistoryScreen
            demoLoaded={demoLoaded}
            setScreen={setScreen}
            setAnalysisProduct={setAnalysisProduct}
          />
        )}
        {screen === "analysis" && (
          <AnalysisScreen
            product={analysisProduct || products[0]}
            onBack={handleBack}
            showToast={showToast}
          />
        )}
        {screen === "import" && <ImportScreen showToast={showToast} />}
      </main>

      {/* Mobile Bottom Nav */}
      <BottomNav screen={screen} setScreen={setScreen} />
    </div>
  );
}
