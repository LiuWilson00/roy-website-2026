/**
 * CADASU v2（雲端 SaaS，內部代號 OSLO）。事實來源：docs/redesign/projects/cadasu-saas/facts.md。
 * 地雷：使用者只參與 2026-02～09；上傳管線、YOLO、相似圖、ProChat 初版不是他做的——只能當背景交代。
 */
import type { Project } from '../schema'

const FACTS = 'docs/redesign/projects/cadasu-saas/facts.md'

export const cadasuSaas: Project = {
  slug: 'cadasu-saas',
  tier: 'featured',
  order: 20,
  status: 'ready',
  title: { zh: 'CADASU 雲端版（v2）', en: 'CADASU Cloud (v2)' },
  tagline: {
    zh: '製造業的雲端工程圖平台：AI 讀圖、品檢表、相似圖與版次比對',
    en: 'Cloud drawing platform for manufacturers: AI reading, inspection sheets, revision diffs',
  },
  category: 'saas',
  system: 'cadasu',
  period: { start: '2026-02', end: '2026-09' },
  experienceId: 'cadasu',
  audience: {
    zh: '機械加工與零件廠的業務、品管、採購與工程人員，以公司為單位開通',
    en: 'Sales, QA, purchasing and engineering teams at machining and parts suppliers, licensed per company',
  },
  role: {
    zh: '全端工程師（2024 年上線的平台，我 2026 年加入，負責新模組）',
    en: 'Full-stack Engineer (joined the 2024 platform in 2026 to build new modules)',
  },
  responsibilities: [
    {
      zh: '角色與資源權限系統：後端權限模型、API 與 AI 工具的權限檢查、前端帳號／角色管理頁',
      en: 'Role and resource permissions: backend permission model, checks across APIs and AI tools, account and role admin pages',
    },
    {
      zh: 'Email 進件：SES 收信 → Lambda 解析 → AI 轉成訂單訊息，即時推到收件匣',
      en: 'Email intake: SES → Lambda parsing → AI turns mail into order messages, pushed live to an inbox',
    },
    {
      zh: '專案／訂單模組（前後端）與圖面編輯器的操作改版',
      en: 'Projects/orders module (front and back end) and a usability overhaul of the drawing editor',
    },
    {
      zh: '客製化品檢表模板、DWG／DXF 轉檔引擎切換、STEP 檔解析',
      en: 'Custom inspection-sheet templates, switchable DWG/DXF conversion engines, STEP file parsing',
    },
  ],
  stack: ['React', 'TypeScript', 'Konva', 'TanStack Query', 'Django', 'Celery', 'Channels', 'PostgreSQL', 'pgvector', 'AWS'],
  metrics: [
    {
      value: '632',
      numeric: 632,
      label: { zh: '我的 commit（前端 302＋後端 330）', en: 'My commits (302 frontend + 330 backend)' },
      source: `${FACTS}「我的角色」git shortlog --no-merges`,
      confirmed: true,
    },
    {
      value: '19',
      numeric: 19,
      label: { zh: 'AI 助手可呼叫的工具', en: 'Tools the AI assistant can call' },
      source: `${FACTS}「規模數字」src/adapters/chat/types.ts ToolType`,
      confirmed: true,
    },
    {
      value: '5',
      numeric: 5,
      label: { zh: '介面語系', en: 'UI languages' },
      source: `${FACTS}「規模數字」public/locales`,
      confirmed: true,
    },
    {
      value: '',
      label: { zh: '付費公司數／圖面張數', en: 'Paying companies / drawings processed' },
      source: `${FACTS}「規模數字」：待確認`,
      confirmed: false,
    },
  ],
  story: {
    problem: {
      zh: '加工廠報價時找不到「以前做過的類似件與當時價格」；品檢表要人工一格格抄尺寸與公差；客戶改版要肉眼比對兩張圖。CADASU 雲端版從 2024 年起用 AI 解決這些事。我在 2026 年加入時，平台已經有客戶在用，要在不打斷他們的前提下加上企業需要的權限、進件與訂單功能。',
      en: 'When quoting, machine shops can\'t find "the similar part we made before and what we charged"; inspection sheets mean copying every dimension and tolerance by hand; revisions are compared by eye. CADASU Cloud has tackled this with AI since 2024. When I joined in 2026 the platform already had customers, so new enterprise features (permissions, intake, orders) had to land without disrupting them.',
    },
    approach: [
      {
        title: { zh: '平台的底子（加入前就有）', en: 'The platform I inherited' },
        body: {
          zh: '瀏覽器直傳 S3，佇列依序做轉檔、YOLO 偵測標註、CLIP 向量，再由 LLM 解讀，結果用 SSE 推回前端；相似圖用 pgvector 找候選。這一段是團隊既有的成果，我的工作建立在它上面。',
          en: 'Browsers upload straight to S3; queues run conversion, YOLO annotation detection and CLIP embeddings, then an LLM interprets the results, streamed back over SSE; pgvector finds similar parts. This was the team\'s existing work — mine was built on top of it.',
        },
        mediaId: 'inspection-sheet',
      },
      {
        title: { zh: '一套權限管到 AI 工具', en: 'One permission model, all the way to AI tools' },
        body: {
          zh: '設計「角色 × 資源」權限：誰能看價格、下載原圖、開附件。同一套檢查同時用在 REST view 與 AI 助手的工具上，避免使用者繞過介面、用對話拿到不該看的資料。',
          en: 'I designed role × resource permissions — who can see prices, download originals, open attachments — and enforced the same checks in REST views and in the AI assistant\'s tools, so nobody can talk their way past the UI.',
        },
        mediaId: 'access-control',
      },
      {
        title: { zh: 'Email 直接變成訂單', en: 'Turning email into orders' },
        body: {
          zh: '客戶寄來的詢價信經 SES → Lambda 解析 → Django webhook，交給 AI 整理成訂單訊息，用 Channels 即時推到收件匣；白名單、已讀追蹤都有。功能先只開給實驗方案的公司驗證。',
          en: 'Inquiry emails flow SES → Lambda → Django webhook, an AI turns them into order messages, and Channels pushes them to the inbox in real time, with allow-lists and read tracking. It was released to an experimental tier first.',
        },
        mediaId: 'ai-assistant',
      },
      {
        title: { zh: '讓編輯器少一點擋路', en: 'Getting the editor out of the way' },
        body: {
          zh: '圖面編輯器的頂欄與分頁收斂、面板可收合、框選與浮動工具列重做，讓圖面本身佔更多畫面；另外加上公司層級的轉檔引擎切換與多家客戶的品檢表模板。',
          en: 'I condensed the drawing editor\'s toolbar and tabs, made panels collapsible and rebuilt box-select and the floating toolbar so the drawing gets the screen; I also added per-company conversion engines and customer-specific inspection templates.',
        },
        mediaId: 'revision-compare',
      },
    ],
    outcome: [
      {
        zh: '權限系統成為所有新模組的共用基礎，價格、附件、下載都能依角色分級',
        en: 'The permission system became the shared base for every new module; prices, attachments and downloads are tiered by role',
      },
      {
        zh: '訂單與 Email 進件以實驗功能交付，詢價可以從信箱直接進系統',
        en: 'Orders and email intake were delivered as experimental-tier features, so inquiries can flow from inboxes into the system',
      },
      {
        zh: '這段經驗直接帶進下一代桌面版 CADASU Pro',
        en: 'The lessons carried straight into the next-generation desktop product, CADASU Pro',
      },
    ],
    architecture: {
      zh: '瀏覽器 →（presigned URL）S3；Django API ↔ Redis／SQS 佇列 ↔ 影像處理服務（轉檔 → YOLO → CLIP）；Celery 叫 LLM；PostgreSQL＋pgvector。三條通道：REST（CRUD）、WebSocket（AI 助手）、SSE（任務狀態）。多租戶：User → Business → Tier → Modules。我負責的部分標亮：權限層、Email 進件（SES → Lambda → webhook）、訂單模組。',
      en: 'Browser → (presigned URL) S3; Django API ↔ Redis/SQS queues ↔ image-processing service (convert → YOLO → CLIP); Celery calls the LLM; PostgreSQL + pgvector. Three channels: REST (CRUD), WebSocket (assistant), SSE (job status). Multi-tenant: User → Business → Tier → Modules. Highlight my parts: permission layer, email intake (SES → Lambda → webhook), orders module.',
    },
  },
  highlights: [
    { zh: '角色 × 資源權限，連 AI 工具都管', en: 'Role × resource permissions enforced even on AI tools' },
    { zh: 'Email 詢價自動轉成訂單', en: 'Inquiry emails become orders automatically' },
    { zh: '圖面編輯器操作改版', en: 'Drawing editor usability overhaul' },
  ],
  links: [],
  disclosure: 'masked',
  body: 'planet-cadasu-saas',
  accent: '#5B8CFF',
}
