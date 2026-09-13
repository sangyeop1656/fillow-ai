Create a polished, responsive web application UI for an AI-powered replenishment service called “Re:stock”.

IMPORTANT:
This is a WEB SERVICE for the Wanted AI Championship 2026.

Judges must be able to open the service URL in a browser and immediately test its core features without installing an app.

Design both:

* Desktop web: 1440px width
* Mobile web: 390px width

All visible interface text must be written in Korean.

---

# 1. SERVICE CONCEPT

Re:stock analyzes a user’s past purchase history for frequently purchased household consumables and predicts:

* When each product is likely to run out
* When the user should purchase it again
* How many units the user should purchase
* Why the AI made that recommendation

Target users:
People in their 20s and 30s who repeatedly purchase household consumables but find it inconvenient to remember when to reorder them.

Main product categories:

* 세탁세제
* 섬유유연제
* 휴지
* 물티슈
* 샴푸
* 바디워시
* 치약
* 면도날
* 렌즈 세정액
* 반려동물 생활용품

Core message:

“떨어지기 전에, 필요한 만큼만.”

Supporting message:

“구매 기록을 분석해 생활용품의 다음 구매 시기와 적정 수량을 알려드려요.”

---

# 2. VISUAL DIRECTION

Create a modern, trustworthy and premium AI service.

Avoid:

* Generic e-commerce layouts
* Excessive gradients
* Too many colors
* Cartoon-style illustrations
* Complicated dashboards
* Dense information
* Overly futuristic cyberpunk visuals

Use:

* Background: soft off-white #F5F4F8
* Primary text: dark navy #211F2C
* Primary accent: refined purple #6C5CE7
* AI prediction background: soft lavender #EDE9FF
* Success/complete color: muted green #16875B
* Warning color: muted coral #D8664A
* Cards: white with subtle gray-purple borders
* Large rounded corners between 20px and 28px
* Soft shadows with low opacity
* Clean Korean typography
* Strong visual hierarchy
* Spacious layout

The product should feel calm, intelligent, useful and realistic.

---

# 3. GLOBAL NAVIGATION

Desktop:

Use a fixed dark sidebar on the left.

Include:

* Re:stock logo
* 구매 캘린더
* 구매 기록
* 마이 페이지

At the bottom of the sidebar, show a small AI message card:

“AI가 필요한 때만 구매를 알려드려요.”

Mobile:

Use a simple bottom navigation bar with:

* 캘린더
* 구매 기록
* 마이

Do not add unnecessary menu items.

---

# 4. SCREEN 01 — DEMO START / HOME

This is the first screen judges see.

Top section:

* Greeting: “안녕하세요, 상엽님”
* Main heading: “다음 구매를 미리 준비해요”
* Primary button: “데모 내역 불러오기”

Clearly label this function as demo data.

When pressed, show:

“쿠팡·네이버쇼핑 데모 구매 내역 12건을 불러왔어요.”

Do not imply that real shopping services are currently connected.

Main hero card:

* Dark navy background
* Small badge: “AI REPLENISHMENT”
* Main copy:
  “떨어지기 전에,
  필요한 만큼만.”
* Supporting copy:
  “구매 기록을 분석해 생활용품의 다음 구매 시기와 적정 수량을 알려드려요.”
* CTA: “이번 달 추천 보기”

Below the hero, show three concise summary cards:

* 분석한 구매 기록: 12건
* 이번 달 구매 추천: 2개
* 분석 중인 생활용품: 4개

Do not show unsupported savings or performance statistics.

---

# 5. SCREEN 02 — PURCHASE CALENDAR

Make the purchase calendar the central UI of the service.

Section title:

“구매 캘린더”

Supporting text:

“구매 기록과 AI 추천일을 한눈에 확인하세요.”

Calendar requirements:

* Monthly calendar view
* Previous month and next month controls
* Clearly selected date
* Today indicator
* Responsive sizing
* Easy-to-read spacing

Use different visual indicators:

* Gray dot: 실제 구매
* Purple glowing dot or outlined date: AI 추천
* Green check:lk: 구매 완료
* Muted red marker: 예상 소진일 경과

Past purchases and future AI recommendations must never look identical.

Sample calendar records:

* 9월 2일: 테크 세탁세제 3L 실제 구매
* 9월 8일: 샴푸 500ml 실제 구매
* 9월 15일: 두루마리 휴지 AI 구매 추천
* 9월 29일: 렌즈 세정액 AI 구매 추천

When a user selects a date, reveal the purchase information below the calendar on mobile and in a right-side panel on desktop.

---

# 6. SCREEN 03 — DATE PURCHASE RECORD

When the user selects a date, show:

* Selected date
* Number of records
* Product image placeholder or product category icon
* Product name
* Category
* Quantity
* Store
* Actual purchase or AI recommendation status

Example for an actual purchase:

“9월 2일 구매 기록”

“테크 세탁세제 3L”

* 구매lk: 실제 구매
* 구매 수량: 1개
* 구매처: 쿠팡
* 구매일: 2026년 9월 2일

Example for an AI recommendation:

“9월 29일 AI 구매 추천”

“렌즈 세정액 500ml”

* 추천 수량: 1개
* 예상 소진일: 10월 2일
* 권장 구매일: 9월 29일
* 예측 신뢰도: 86%

Provide a CTA:

“AI 분석 보기”

Also provide a secondary button:

“구매 기록 추가”

On mobile, use a bottom sheet or an expandable card instead of opening too many separate pages.

---

# 7. SCREEN 04 — PRODUCT AI ANALYSIS

Create a detailed AI recommendation page for one selected product.

Top product summary:

* Product category icon
* Product name
* Category
* Most recent purchase date
* Recommended purchase date
* Recommended quantity

Main title:

“AI 구매 분석”

Show a simple purchase cycle timeline:

* 6월 12일 구매
* 7월 24일 구매 — 42일 간격
* 9월 2일 구매 — 40일 간격
* 10월 9일 예상 소진
* 10월 6일 권장 구매

Visually separate actual historical data from future predictions.

AI analysis card:

Title:
“AI 추천 이유”

Text:
“최근 구매 간격이 42일에서 40일로 짧아지고 있어 평소보다 3일 빠른 구매를 추천했어요.”

Show:

* 평균 구매 주기: 41일
* 최근 구매 주기: 40일
* 예상 소진일: 10월 9일
* 권장 구매일: 10월 6일
* 추천 수량: 1개
* 예측 신뢰도: 86%

Display confidence as a clear progress bar, but do not make it look like a medical or scientific guarantee.

At the bottom, provide two feedback buttons:

* “아직 남았어요”
* “이미 떨어졌어요”

Supporting text:

“피드백을 반영해 다음 예측을 조정해요.”

---

# 8. SCREEN 05 — PURCHASE HISTORY IMPORT

Create a modal or page for importing purchase history.

Title:

“구매 기록 불러오기”

Options:

1. “데모 구매 내역으로 체험”
   Supporting text:
   “공모전 심사를 위한 샘플 구매 기록을 불러옵니다.”

2. “주문 내역 이미지 업로드”
   Supporting text:
   “주문 내역 화면을 올리면 제품명과 구매일을 인식합니다.”

3. “직접 구매 기록 추가”
   Supporting text:
   “제품명, 구매일, 수량을 직접 입력합니다.”

Show shopping service logos only as neutral examples. Do not claim that Coupang or Naver Shopping is officially integrated.

Add a small notice:

“현재 버전은 데모 구매 내역과 이미지 업로드를 지원합니다. 쇼핑 플랫폼 직접 연동은 향후 제휴 API를 통해 제공할 예정입니다.”

---

# 9. SCREEN 06 — ALL PURCHASE RECORDS

Create a clean purchase history page.

Include:

* Search field
* Category filter
* Sort by latest purchase
* Product name
* Purchase date
* Quantity
* Purchase store
* AI analysis status

Filters:

* 전체
* 세탁용품
* 욕실용품
* 생활용품
* 반려동물용품

Each product card should show:

* Last purchase
* Average purchase cycle
* Next recommended purchase date
* Prediction status

Do not make this page look like an online shopping store. It is a purchase cycle management tool.

---

# 10. RESPONSIVE BEHAVIOR

Desktop:

* Fixed sidebar
* Calendar on the left
* Selected date details on the right
* Maximum content width around 1180px
* Comfortable spacing

Mobile:

* Single-column structure
* Full-width cards
* Calendar first
* Selected date information directly below the calendar
* Bottom navigation
* Large touch targets
* No horizontal overflow
* No app installation messaging

The mobile browser experience should feel like a native app while remaining clearly accessible as a web service.

---

# 11. INTERACTION PROTOTYPE

Connect the prototype interactions:

Demo Start
→ 데모 내역 불러오기
→ 구매 캘린더 표시
→ 날짜 선택
→ 날짜별 구매 기록
→ 제품 선택
→ AI 구매 분석
→ 아직 남았어요 / 이미 떨어졌어요
→ 피드백 반영 완료 메시지

Required prototype messages:

* “구매 내역 12건을 불러왔어요.”
* “AI가 제품별 소비 주기를 분석하고 있어요.”
* “다음 구매 시기 예측이 완료됐어요.”
* “피드백을 반영해 다음 예측을 조정할게요.”

Make the flow understandable within one minute so competition judges can immediately recognize:

Past purchase history
→ AI consumption-cycle analysis
→ Predicted depletion date
→ Recommended purchase timing and quantity

---

# 12. FINAL DESIGN REQUIREMENTS

* Create reusable components
* Use consistent spacing and color styles
* Clearly distinguish demo data from real connected data
* Focus on the calendar and AI recommendation flow
* Avoid unnecessary features such as shopping checkout, product reviews, community, recipes or advertising
* Do not include food products
* Do not require login for the competition demo
* Make every core screen suitable for implementation with Flutter Web
* Create both desktop and mobile responsive variants
