/**
 * 上流物業 UpperClass。事實來源：docs/redesign/projects/shangliu/facts.md。
 * 地雷：正式後端是對方團隊的；使用者自建的後端是開發／demo 用。首頁「節省 15%」等是行銷文案常數，不是成果。
 * 是否已上線待確認（最後一批 commit 是 2026-08-18 的 demo 前總複查）。
 */
import type { Project } from '../schema'

const FACTS = 'docs/redesign/projects/shangliu/facts.md'

export const shangliu: Project = {
  slug: 'shangliu',
  tier: 'featured',
  order: 50,
  status: 'ready',
  title: { zh: '上流物業 租屋與代管平台', en: 'UpperClass Rental & Property Management' },
  tagline: {
    zh: '從找房、下訂、簽約到每月繳費報修，一條線做完',
    en: 'From finding a home to booking, signing, paying rent and repairs — one continuous flow',
  },
  category: 'platform',
  period: { start: '2026-03', end: '2026-08' },
  experienceId: 'beardo',
  audience: {
    zh: '租客、房東，以及平台與代管公司的管理人員',
    en: 'Tenants, landlords, and staff at the platform and property-management companies',
  },
  role: {
    zh: '前端負責人＋自建開發用後端（正式後端由客戶團隊維護）',
    en: 'Frontend lead + self-built development backend (production backend owned by the client\'s team)',
  },
  responsibilities: [
    {
      zh: 'Web 前台、租客與房東 App 介面、平台與代管後台：切版與 API 整合',
      en: 'Public site, tenant and landlord app UIs, platform and agency admin consoles — UI build and API integration',
    },
    {
      zh: '自建完整後端（NestJS → 1:1 移植 Spring Boot）與資料庫 schema，供開發與 demo',
      en: 'A complete self-built backend (NestJS, then a 1:1 port to Spring Boot) and database schema for development and demos',
    },
    {
      zh: '前端同時對接自建後端與客戶的正式後端，在 API 邊界統一格式',
      en: 'One frontend that talks to both my backend and the client\'s production backend, normalized at the API boundary',
    },
    {
      zh: '規格文件與品質閘門：每個模組 spec → 審設計 → 實作 → smoke → review → QA',
      en: 'Specs and quality gates: every module goes spec → design review → build → smoke → review → QA',
    },
  ],
  stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'Java', 'Spring Boot', 'NestJS', 'Prisma', 'PostgreSQL', 'ECPay'],
  metrics: [
    {
      value: '94',
      numeric: 94,
      label: { zh: '前端頁面（前台 74＋後台 20）', en: 'Frontend pages (74 public/app + 20 admin)' },
      source: `${FACTS}「規模數字」find src/app -name page.tsx`,
      confirmed: true,
    },
    {
      value: '161',
      numeric: 161,
      label: { zh: '自建後端的 API 路由', en: 'API routes in the custom-built backend' },
      source: `${FACTS}「規模數字」grep Mapping`,
      confirmed: true,
    },
    {
      value: '10',
      numeric: 10,
      label: { zh: '週完成現行版本', en: 'Weeks to build the current version' },
      source: `${FACTS}「時間」2026-06-12 ～ 2026-08-18`,
      confirmed: true,
    },
    {
      value: '',
      label: { zh: '上線物件數／交易量', en: 'Live listings / transaction volume' },
      source: `${FACTS}「規模數字」：待確認`,
      confirmed: false,
    },
  ],
  story: {
    problem: {
      zh: '租屋流程散在看房、紙本合約、匯款對帳與 LINE 報修之間，房東與代管公司沒有一個系統能同時看物件、合約與收款。上流物業要把「找房 → 下訂付款 → 電子簽約 → 每月帳單 → 報修 → 續約退租」做成一條線，日租與月租共用。客戶有自己的後端團隊，但進度跟前端不同步。',
      en: 'Renting is scattered across viewings, paper contracts, bank-transfer reconciliation and repair requests over LINE; landlords and agencies have no single view of listings, contracts and payments. UpperClass turns "search → book and pay → e-sign → monthly bills → repairs → renew or move out" into one flow for both short and long stays. The client had its own backend team, moving on a different schedule from the frontend.',
    },
    approach: [
      {
        title: { zh: '自己先做一套後端，不等人', en: 'Build my own backend instead of waiting' },
        body: {
          zh: '為了不被正式後端的進度卡住，我先用 NestJS＋Prisma 做完整後端，再 1:1 移植成 Spring Boot。移植保持行為相容：舊密碼照樣登入、編號格式與時間序列化一致，用單元與 e2e 測試鎖住。',
          en: 'To avoid being blocked by the production backend, I built a full backend in NestJS + Prisma, then ported it 1:1 to Spring Boot. The port stayed behaviour-compatible — existing passwords still work, IDs and timestamps serialize identically — locked down by unit and e2e tests.',
        },
        mediaId: 'listing',
      },
      {
        title: { zh: '一套前端接兩個後端', en: 'One frontend, two backends' },
        body: {
          zh: '兩個後端的 envelope、欄位命名、分頁格式都不同，統一在 API client 邊界正規化。正式後端還沒有的端點在邊界被攔下回 fixture，補上後刪一行就回到真資料，頁面程式碼一行都不用改。',
          en: 'The two backends differ in envelopes, field casing and pagination, so everything is normalized at the API client boundary. Endpoints the production backend lacks are intercepted with fixtures; once they ship, deleting one line switches back to real data, with zero page changes.',
        },
        mediaId: 'detail',
      },
      {
        title: { zh: '金流、合約、帳務做到能驗收', en: 'Payments, contracts and billing ready for acceptance' },
        body: {
          zh: '長租三步下訂（填資料 → 規約電子簽 → 信用卡／ATM／線下付款），綠界檢查碼用官方範例做位元級測試；後端產生含中文字型的合約 PDF；每月帳單、逾期滯納金與自動扣繳規則可調。金流、儲存、簡訊都抽成 driver，換環境只改設定。',
          en: 'Long-stay booking takes three steps (details → e-sign the rules → card / ATM / offline payment), with ECPay checksums tested bit-for-bit against the official samples; the backend renders contract PDFs with CJK fonts; monthly bills, late fees and auto-debit rules are configurable. Payments, storage and messaging are drivers, swapped by config alone.',
        },
        mediaId: 'flow-booking',
      },
      {
        title: { zh: '一個模組一條線', en: 'One vertical slice per module' },
        body: {
          zh: '工作切成 15 個領域模組，每個模組的 schema、API、各端畫面一起做，過完 spec → 審設計 → 實作 → smoke → review → QA 才 merge，並用 AI agent 平行開發。',
          en: 'The work is cut into 15 domain modules; each ships schema, API and every client\'s UI together, and merges only after spec → design review → build → smoke → review → QA, developed in parallel with AI agents.',
        },
        mediaId: 'landlord-dashboard',
      },
    ],
    outcome: [
      {
        zh: '約 10 週交出 94 個頁面、一套 161 條路由的後端與 23 張資料表，進到客戶 demo／驗收',
        en: 'In about 10 weeks: 94 pages, a 161-route backend and 23 data models, taken to client demo and acceptance',
      },
      {
        zh: '功能清單 52 項完成 36 項，剩下的有 spec 可以接著做',
        en: '36 of 52 listed features done; the rest are specced and ready to pick up',
      },
      {
        zh: '前端可以在自建與正式後端之間隨時切換，不被對方進度卡住',
        en: 'The frontend switches freely between the two backends, never blocked by the other team',
      },
    ],
    architecture: {
      zh: '上排三個端：Web 前台、租客／房東 App 介面（同一個 Next 站的響應式頁面）、平台／代管後台。中間一條 API client 邊界（正規化＋端點級 mock 路由表）。下面兩個後端並排：左「自建 Spring Boot（JPA、PostgreSQL，schema 由 Prisma 管）」、右「客戶正式後端」（灰色）。最下方三個 driver：金流（綠界／mock）、儲存（本機／S3）、簡訊信件。',
      en: 'Top row: public site, tenant/landlord app UIs (responsive pages of the same Next app), platform/agency admin. Middle: an API client boundary (normalization + per-endpoint mock routing table). Below, two backends side by side: left "my Spring Boot (JPA, PostgreSQL, schema owned by Prisma)", right "client production backend" (grey). Bottom: three drivers — payments (ECPay / mock), storage (local / S3), SMS & email.',
    },
  },
  highlights: [
    { zh: '一套前端同時對接兩個後端', en: 'One frontend wired to two backends' },
    { zh: 'NestJS → Spring Boot 1:1 移植', en: '1:1 port from NestJS to Spring Boot' },
    { zh: '金流、電子合約、帳務完整流程', en: 'End-to-end payments, e-contracts and billing' },
  ],
  links: [],
  disclosure: 'masked',
  body: 'planet-shangliu',
  accent: '#E8C98A',
}
