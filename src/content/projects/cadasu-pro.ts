/**
 * CADASU Pro（桌面版）。事實來源：docs/redesign/projects/cadasu-pro/facts.md。
 * 地雷：repo 是淺複製，起始日與專案總 commit 查不到；「v3」叫法 repo 裡沒有；職稱待確認；客戶數不寫。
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
  role: { zh: '全端工程師（主要開發者之一）', en: 'Full-stack Engineer (one of the core developers)' },
  responsibilities: [
    {
      zh: '桌面端 React UI 與 Electron 主程序：聊天、檔案管理、報價專案、圖面編輯器',
      en: 'Desktop React UI and Electron main process: chat, file manager, quote projects, drawing editor',
    },
    {
      zh: '本機 Python sidecar：資料夾索引管線、搜尋與聊天 agent 的執行環境',
      en: 'Local Python sidecar: folder indexing pipeline, search, and the runtime for the chat agent',
    },
    {
      zh: '雲端 API（FastAPI）與管理後台：認證、LLM 代理、公司與員工設定',
      en: 'Cloud API (FastAPI) and admin console: auth, LLM proxy, company and AI-employee settings',
    },
    {
      zh: '品檢表、圖檔比對、ERP 自動打單等功能模組',
      en: 'Feature modules such as inspection sheets, drawing comparison and automated ERP data entry',
    },
  ],
  stack: ['Electron', 'React', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'SQLCipher', 'AWS', 'Terraform', 'Playwright'],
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
      label: { zh: '測試檔（前端＋sidecar＋雲端）', en: 'Test files (desktop + sidecar + cloud)' },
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
          zh: '三層架構：Electron app（含本機 Python sidecar）→ 雲端 API → 模型與 OCR。客戶端不持有任何第三方 API key，金鑰、計量、換模型都集中在雲端代理。',
          en: 'Three tiers: the Electron app (with a local Python sidecar) → cloud API → models and OCR. The client never holds a third-party API key; keys, metering and model switching all live in the cloud proxy.',
        },
        mediaId: 'chat-drawing',
      },
      {
        title: { zh: '本機索引管線', en: 'A local indexing pipeline' },
        body: {
          zh: '使用者指定資料夾後，sidecar 在背景逐檔掃描、OCR、分類、向量化，存進加密的本機索引庫。搜尋同時用關鍵字與語意，AI 回覆附來源，點一下就在右側開圖。',
          en: 'Once a folder is added, the sidecar scans, OCRs, classifies and embeds each file in the background into an encrypted local index. Search combines keywords and semantics; every AI answer cites its sources and opens the drawing in a side panel.',
        },
        mediaId: 'flow-find-drawing',
      },
      {
        title: { zh: 'sidecar 掛了，app 照樣能用', en: 'The app survives a crashed sidecar' },
        body: {
          zh: '登入與身分不經過本機行程；sidecar 出問題時 app 仍開得起來、聊天降級走雲端。換公司時 sidecar 依租戶分區重啟，畫面要等 sidecar 對齊目前登入者才放行，避免跨租戶讀到資料。',
          en: 'Sign-in never depends on the local process, so the app still opens and chat falls back to the cloud if the sidecar fails. Switching companies relaunches the sidecar in a per-tenant partition, and the UI waits until it matches the signed-in user, so data never leaks across tenants.',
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
        zh: '一個 monorepo 涵蓋桌面端、sidecar、雲端 API、管理後台、推論服務與 Terraform，我在其中 8 個以上的子專案都有提交',
        en: 'One monorepo spans the desktop app, sidecar, cloud API, admin console, inference services and Terraform; I have shipped code in 8+ of its sub-projects',
      },
      {
        zh: '用 Playwright 驅動真實 Electron＋sidecar＋雲端 API 的端對端測試，跟三千多支單元／整合測試檔一起守住每次發版',
        en: 'Playwright end-to-end tests drive the real Electron app, sidecar and cloud API, alongside 3,100+ unit and integration test files, on every release',
      },
      {
        zh: '介面支援 8 種語系，對應海外製造業客戶',
        en: 'The UI ships in 8 languages for manufacturers outside Taiwan',
      },
    ],
    architecture: {
      zh: '左：使用者電腦（Electron renderer＋main、本機 Python sidecar、加密索引庫、本機資料夾）。中：雲端 API（認證、LLM 代理、業務資料 PostgreSQL）。右：第三方模型與 OCR。檔案 bytes 只在左邊；renderer 業務資料直連雲端 API；sidecar 只把要問模型的文字經雲端代理送出。',
      en: 'Left: the user\'s PC (Electron renderer + main, local Python sidecar, encrypted index, local folders). Middle: cloud API (auth, LLM proxy, business data in PostgreSQL). Right: third-party models and OCR. File bytes never leave the left side; the renderer talks to the cloud API for business data; the sidecar sends only prompt text through the cloud proxy.',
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
