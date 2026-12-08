/**
 * CADASU Pro（桌面版）。事實來源：docs/redesign/projects/cadasu-pro/facts.md。
 * 地雷：repo 是淺複製，起始日與專案總 commit 查不到；「v3」叫法 repo 裡沒有；職稱待確認；客戶數不寫。
 * 2026-12-07 重新上站：只放模糊／公開的描述，架構寫簡單（不寫內部元件、隔離做法與 repo 結構）。
 */
import type { Project } from '../schema'

const FACTS = 'docs/redesign/projects/cadasu-pro/facts.md'

export const cadasuPro: Project = {
  slug: 'cadasu-pro',
  tier: 'featured',
  order: 10,
  status: 'ready',
  title: { zh: 'CADASU Pro', en: 'CADASU Pro' },
  tagline: {
    zh: '給製造業的本機檔案 AI 助理：圖面不出門，也能用一句話找到',
    en: 'A local-first AI assistant for manufacturers: find any drawing in a sentence, no upload',
  },
  category: 'desktop',
  system: 'cadasu',
  period: { start: '2026-06', end: 'present' },
  experienceId: 'cadasu',
  audience: {
    zh: '製造業公司的工程、業務與品保人員（多數用 Windows）',
    en: 'Engineering, sales and QA staff at manufacturing companies (mostly on Windows)',
  },
  role: { zh: '全端工程師（核心開發者）', en: 'Full-stack Engineer (core developer)' },
  responsibilities: [
    { zh: '桌面 app 的介面與主程式：聊天、檔案管理、報價、圖面編輯', en: 'Desktop app UI and core: chat, file management, quoting, drawing editor' },
    { zh: '本機檔案索引與搜尋：檔案留在使用者電腦上也能被 AI 找到', en: 'Local file indexing and search, so AI can find files that never leave the PC' },
    { zh: '雲端 API 與管理後台：帳號、公司設定、AI 服務', en: 'Cloud API and admin console: accounts, company settings, AI services' },
    { zh: '品檢表、圖檔比對、ERP 串接等功能模組', en: 'Feature modules such as inspection sheets, drawing comparison and ERP integration' },
  ],
  stack: ['Electron', 'React', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'AWS', 'Playwright'],
  metrics: [
    {
      value: '6,491',
      numeric: 6491,
      label: { zh: '我的 commit（不含 merge，2026-06 起）', en: 'My commits (non-merge, since 2026-06)' },
      source: `${FACTS}「我的角色」git shortlog`,
      confirmed: true,
    },
    {
      value: '3,100+',
      numeric: 3100,
      label: { zh: '測試檔（桌面＋本機服務＋雲端）', en: 'Test files (desktop + local service + cloud)' },
      source: `${FACTS}「規模數字」873＋1,385＋914`,
      confirmed: true,
    },
    {
      value: '8',
      numeric: 8,
      label: { zh: '介面語系', en: 'UI languages' },
      source: `${FACTS}「規模數字」src/renderer/src/locales`,
      confirmed: true,
    },
    {
      value: '',
      label: { zh: '導入公司數／使用者數', en: 'Companies / active users' },
      source: `${FACTS}「規模數字」：待確認`,
      confirmed: false,
    },
  ],
  story: {
    problem: {
      zh: '加工廠的工程圖、報價單、SOP 散在各人電腦與網路磁碟，「上次那張圖報多少」靠人記。圖面是客戶的機密，很多公司不願意上傳到雲端。CADASU Pro 要讓檔案留在本機，同時又能用自然語言找圖、問答、直接接著做報價與品檢。',
      en: 'At machine shops, drawings, quotes and SOPs live on personal PCs and network drives, and "what did we quote for that part last time?" depends on someone\'s memory. Drawings are client secrets, so many companies refuse to upload them. CADASU Pro keeps files on the local machine while still letting people search, ask questions and move straight on to quoting and inspection.',
    },
    approach: [
      {
        title: { zh: '檔案留在本機，AI 走雲端代理', en: 'Files stay local, AI goes through a cloud proxy' },
        body: {
          zh: '桌面 app 處理本機檔案，AI 一律經過雲端代理，使用者電腦上不放任何第三方金鑰。',
          en: 'The desktop app handles local files, and every AI call goes through a cloud proxy, so no third-party keys live on the user\'s PC.',
        },
        mediaId: 'chat-drawing',
      },
      {
        title: { zh: '本機索引管線', en: 'A local indexing pipeline' },
        body: {
          zh: '指定資料夾後在背景建立本機索引，搜尋同時用關鍵字與語意；AI 回覆附來源，點一下就開圖。',
          en: 'Add a folder and a local index builds in the background; search combines keywords and meaning, and every AI answer cites its sources and opens the drawing in one click.',
        },
        mediaId: 'flow-find-drawing',
      },
      {
        title: { zh: '穩定優先', en: 'Built to keep working' },
        body: {
          zh: '本機服務出狀況時 app 照樣能開、AI 改走雲端；不同公司的資料彼此隔開。',
          en: 'If the local service has a problem, the app still opens and AI falls back to the cloud; each company\'s data stays separate.',
        },
        mediaId: 'drawing-library',
      },
      {
        title: { zh: '從找圖接到報價', en: 'From finding a drawing to sending a quote' },
        body: {
          zh: '找到圖之後不用換軟體：詢價進件（含 email 自動進件）→ 評估 → 報價 → 轉訂單是同一條工作流；圖面編輯器可以換圖框、加球標、產生品檢表。',
          en: 'No context switch after the search: inquiry intake (including automatic email intake) → assessment → quote → order is one workflow, and the drawing editor swaps title blocks, adds balloons and generates inspection sheets.',
        },
        mediaId: 'quote-detail',
      },
    ],
    outcome: [
      {
        zh: '從桌面 app、本機服務、雲端 API 到管理後台都由我參與開發',
        en: 'I work across the desktop app, local service, cloud API and admin console',
      },
      {
        zh: '端對端測試加上三千多支單元／整合測試檔，守住每次發版',
        en: 'End-to-end tests plus 3,100+ unit and integration test files guard every release',
      },
      {
        zh: '介面支援 8 種語系，對應海外製造業客戶',
        en: 'The UI ships in 8 languages for manufacturers outside Taiwan',
      },
    ],
    architecture: {
      zh: '三層：使用者電腦上的桌面 app（含本機索引，檔案不離開電腦）→ 雲端 API（帳號、AI 代理）→ AI 模型與 OCR。',
      en: 'Three tiers: the desktop app on the user\'s PC (with a local index; files never leave the machine) → cloud API (accounts, AI proxy) → AI models and OCR.',
    },
  },
  highlights: [
    { zh: '本機索引＋語意搜尋，圖面不上傳', en: 'Local index + semantic search, drawings never uploaded' },
    { zh: '找圖、報價、品檢表在同一個桌面 app', en: 'Search, quoting and inspection sheets in one desktop app' },
    { zh: '多位 AI 員工，各有專長與工具權限', en: 'Several AI "employees", each with its own skills and tool permissions' },
  ],
  links: [],
  disclosure: 'masked',
  body: 'planet-cadasu-pro',
  accent: '#3DE8FF',
}
