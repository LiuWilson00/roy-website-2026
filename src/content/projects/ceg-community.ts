/**
 * 全社區（住戶端 App）。事實來源：docs/redesign/projects/ceg-community/facts.md。
 * 地雷：使用者做的是「住戶端」，後端與管理後台不是他做的；不提客戶公司名、夥伴團隊的 GitHub 組織名、正式站網址。
 */
import type { Project } from '../schema'

const FACTS = 'docs/redesign/projects/ceg-community/facts.md'

export const cegCommunity: Project = {
  slug: 'ceg-community',
  tier: 'featured',
  order: 40,
  status: 'ready',
  title: { zh: '全社區 住戶 App', en: 'CEG Community Resident App' },
  tagline: {
    zh: '公告、包裹、繳費、預約、對講，社區生活收進一支 App',
    en: 'Announcements, parcels, fees, bookings and intercom — community life in one app',
  },
  category: 'mobile',
  period: { start: '2026-04', end: 'present' },
  experienceId: 'beardo',
  audience: {
    zh: '集合住宅的住戶、家屬與租客（管委會與物業另有管理後台）',
    en: 'Residents, family members and tenants of apartment complexes (committees and property staff use a separate admin console)',
  },
  role: {
    zh: '住戶端前端主力（Web＋App 殼）',
    en: 'Lead frontend engineer for the resident app (web + native shell)',
  },
  responsibilities: [
    {
      zh: '住戶端全部頁面與 API 串接層（從 mock 逐條切到真實後端）',
      en: 'Every resident-facing screen and the API layer, switched route by route from mocks to the real backend',
    },
    {
      zh: '登入、token refresh、多社區多戶切換與家庭成員管理',
      en: 'Sign-in, token refresh, multi-community / multi-unit switching and household members',
    },
    {
      zh: 'Expo App 殼與 WebView bridge：推播、相機、狀態列、safe-area，版號與上架打包',
      en: 'Expo native shell and WebView bridge: push, camera, status bar, safe areas, versioning and store builds',
    },
    {
      zh: '雲端對講機的 WebRTC／signaling 前端，以及 CI',
      en: 'WebRTC / signaling frontend for the cloud intercom, plus CI',
    },
  ],
  stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'MSW', 'Expo', 'React Native', 'WebRTC', 'Firebase'],
  metrics: [
    {
      value: '43',
      numeric: 43,
      label: { zh: '住戶端頁面', en: 'Resident-facing screens' },
      source: `${FACTS}「規模數字」find src/app -name page.tsx`,
      confirmed: true,
    },
    {
      value: '80',
      numeric: 80,
      label: { zh: '已接上真實後端的 API 路由', en: 'API routes wired to the real backend' },
      source: `${FACTS}「規模數字」src/lib/api/routing.ts`,
      confirmed: true,
    },
    {
      value: '94%',
      numeric: 94,
      label: { zh: '住戶端 Web 的程式由我提交（287／304 commit）', en: 'Of the resident web app\'s commits are mine (287 / 304)' },
      source: `${FACTS}「我的角色」git shortlog CEG-web`,
      confirmed: true,
    },
    {
      value: '',
      label: { zh: '上線社區數／住戶數', en: 'Live communities / residents' },
      source: `${FACTS}「規模數字」：待確認`,
      confirmed: false,
    },
  ],
  story: {
    problem: {
      zh: '傳統社區靠紙本與櫃台：包裹到了不知道、管理費繳了沒對帳、公設要到櫃台登記、公告貼在電梯沒人看。全社區要做到無紙化與即時通知，省下物業的人力。我負責住戶每天打開的那一支 App；後端還在開發時，前端就要先把所有流程做出來。',
      en: 'Traditional complexes run on paper and the front desk: residents miss parcels, fee payments are reconciled by hand, facilities are booked in person, and notices taped in the lift go unread. CEG Community goes paperless with real-time notifications to save staff time. I own the app residents open every day — and it had to be built while the backend was still being written.',
    },
    approach: [
      {
        title: { zh: 'Web 本體＋原生殼', en: 'A web core inside a native shell' },
        body: {
          zh: '畫面全部是 mobile-first 的 Next.js，Expo 殼只負責推播、相機、生物辨識等原生能力，兩邊用 bridge 訊息溝通。改畫面不用重新送審，原生能力又一樣不缺。',
          en: 'Every screen is mobile-first Next.js; the Expo shell only provides native features like push, camera and biometrics, talking to the web layer over a message bridge. UI changes ship without app-store review, with no native features lost.',
        },
        mediaId: 'home',
      },
      {
        title: { zh: '先用 mock 做完，再一條條切真後端', en: 'Mock everything, then switch route by route' },
        body: {
          zh: '用 MSW 先把所有頁面做完；一張路由表決定每條 API 走 mock 還是真後端，加一行就切過去。各模組的 adapter 吸收後端格式漂移（envelope、命名、enum），頁面不用跟著改。',
          en: 'MSW let me finish every screen first; a single routing table decides per endpoint whether to hit mocks or the real backend — one line to switch. Per-module adapters absorb backend format drift (envelopes, casing, enums) so pages never change.',
        },
        mediaId: 'parcels',
      },
      {
        title: { zh: '手機網路一抖也不會被登出', en: 'No logouts when mobile data blips' },
        body: {
          zh: '同時多個 401 只打一次 refresh；結果分三態：換到新 token 就重送、被拒才清 token、網路不通就保留。冷啟動先畫本機快照，再背景更新使用者資料，App 秒開。',
          en: 'Concurrent 401s share one refresh; the result has three outcomes — retry with a new token, clear only on rejection, keep the token when offline. Cold starts render a cached snapshot and refresh the user in the background, so the app opens instantly.',
        },
        mediaId: 'fees',
      },
      {
        title: { zh: '雲端對講機', en: 'A cloud intercom' },
        body: {
          zh: 'REST 管通話生命週期、WebSocket 做 signaling、WebRTC 傳影音，處理背景喚醒與未接來電，訪客在門口按鈴，住戶手機就能接。',
          en: 'REST manages the call lifecycle, WebSocket carries signaling and WebRTC carries audio/video, including background wake-ups and missed calls — a visitor rings at the gate and the resident answers on their phone.',
        },
        mediaId: 'flow-tour',
      },
    ],
    outcome: [
      {
        zh: '43 個住戶端頁面、80 條 API 全部接上真實後端',
        en: '43 resident screens, all 80 API routes running against the real backend',
      },
      {
        zh: 'Web 推上主分支自動部署；App 到第 13 個 build，有 TestFlight／Google Play 上傳流程',
        en: 'Web deploys automatically from main; the app is at build 13 with TestFlight / Google Play upload pipelines',
      },
      {
        zh: 'CI 依序跑型別檢查、lint、測試、build',
        en: 'CI runs type-check, lint, tests and build on every push',
      },
    ],
    architecture: {
      zh: '手機：Expo 殼（推播、相機、生物辨識、安全儲存）包著 WebView；WebView 裡是 Next.js 住戶端，中間一條 bridge（OPEN_URL、狀態列、推播 token、safe-area）。住戶端 → API adapter 層 →（路由表：mock／真後端）→ 後端 REST；對講機另走 WebSocket signaling＋WebRTC。後端與管理後台畫成灰色（不是我做的）。',
      en: 'Phone: an Expo shell (push, camera, biometrics, secure storage) wrapping a WebView running the Next.js resident app, joined by a bridge (OPEN_URL, status bar, push token, safe areas). Resident app → API adapter layer → (routing table: mock / real) → backend REST; intercom uses WebSocket signaling + WebRTC. Draw the backend and admin console in grey (not my work).',
    },
  },
  highlights: [
    { zh: 'Web 本體＋Expo 殼，改畫面免送審', en: 'Web core + Expo shell — UI updates skip store review' },
    { zh: 'mock → 真後端逐條切換', en: 'Route-by-route switch from mocks to the real backend' },
    { zh: 'WebRTC 雲端對講機', en: 'WebRTC cloud intercom' },
  ],
  links: [],
  disclosure: 'masked',
  body: 'planet-ceg-community',
  accent: '#FFB547',
}
