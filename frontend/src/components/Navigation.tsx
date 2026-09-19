export type Screen = "home" | "calendar" | "history" | "analysis" | "import"
function classNames(...classes: (string | false | undefined)[]) {
  return classes.filter(Boolean).join(" ")
}
// ─── NavIcon ──────────────────────────────────────────────────────────────────
function CalIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}
function HistIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  )
}
function UserIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}
function HomeIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
}
function SparkleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" />
    </svg>
  )
}
// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({
  screen,
  setScreen,
}: {
  screen: Screen
  setScreen: (s: Screen) => void
}) {
  const items = [
    { id: "home" as Screen, label: "홈", icon: <HomeIcon /> },
    { id: "calendar" as Screen, label: "구매 캘린더", icon: <CalIcon /> },
    { id: "history" as Screen, label: "구매 기록", icon: <HistIcon /> },
    { id: "import" as Screen, label: "데모 안내", icon: <UserIcon /> },
  ]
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
            style={{
              background: "#6C5CE7",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            F
          </div>
          <span
            className="text-white text-xl font-semibold tracking-tight"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Fillow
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
                : "text-white/40 hover:text-white/70 hover:bg-white/5",
            )}
            style={
              screen === item.id
                ? { background: "rgba(108,92,231,0.25)", color: "#A594F9" }
                : {}
            }
          >
            <span style={{ color: screen === item.id ? "#A594F9" : undefined }}>
              {item.icon}
            </span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* In-app reminder description */}
      <div
        className="mx-4 mb-8 rounded-2xl p-4"
        style={{
          background: "rgba(108,92,231,0.15)",
          border: "1px solid rgba(108,92,231,0.2)",
        }}
      >
        <div className="flex items-center gap-1.5 mb-1.5">
          <span style={{ color: "#A594F9" }}>
            <SparkleIcon />
          </span>
          <span className="text-xs font-medium" style={{ color: "#A594F9" }}>
            구매 시점 안내
          </span>
        </div>
        <p className="text-white/60 text-xs leading-relaxed">
          앱을 열면 구매 시점을
          <br />
          확인할 수 있어요.
        </p>
      </div>
    </aside>
  )
}

// ─── BottomNav ────────────────────────────────────────────────────────────────
function BottomNav({
  screen,
  setScreen,
}: {
  screen: Screen
  setScreen: (s: Screen) => void
}) {
  const items = [
    { id: "home" as Screen, label: "홈", icon: <HomeIcon /> },
    { id: "calendar" as Screen, label: "캘린더", icon: <CalIcon /> },
    { id: "history" as Screen, label: "구매 기록", icon: <HistIcon /> },
    { id: "import" as Screen, label: "안내", icon: <UserIcon /> },
  ]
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
  )
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, visible }: { message: string; visible: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-6 left-1/2 z-50 w-[calc(100%-32px)] max-w-sm transition-all duration-300"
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
        {visible ? message : ""}
      </div>
    </div>
  )
}

export { Sidebar, BottomNav, Toast }
export default Sidebar

