/**
 * Laushu 勞贖｜雲端記帳事務所（featured，MW-12 升級）。事實來源：docs/redesign/projects/laushu/facts.md
 * （原始查證：docs/features/MW-12_laushu-virsody-featured/research-laushu.md）。
 * 地雷：
 * - React monorepo 是使用者主導並寫的，但**正式切換（cut-over）是同事在舊 repo 就地完成的**，沿用這套程式碼當地基。不要寫成「由我上線」。
 * - monorepo 大量 commit 由 AI agent 協作產生（他指揮、審查）；不要寫成「手寫十八萬行」。
 * - 後端數字用他最後活躍時（2026-09）的快照，不是現況。
 * - 事務所家數、使用者數查不到（Metric.confirmed = false）。
 */
import type { Project } from '../schema'

const FACTS = 'docs/redesign/projects/laushu/facts.md'

export const laushu: Project = {
  slug: 'laushu',
  tier: 'featured',
  order: 52,
  status: 'ready',
  title: { zh: 'Laushu 勞贖 雲端記帳事務所', en: 'Laushu: Cloud Platform for Accounting Firms' },
  tagline: {
    zh: '事務所、公司客戶、工作者共用的雲端作業平台：一支 API、四個端',
    en: 'One cloud workspace for accounting firms, clients and workers — one API, four front ends',
  },
  category: 'saas',
  period: { start: '2025-07', end: '2026-09' },
  experienceId: 'beardo',
  audience: {
    zh: '會計師與記帳士事務所、它們的公司客戶，以及領勞報的工作者',
    en: 'Accounting and bookkeeping firms, their client companies, and the freelancers they pay',
  },
  role: {
    zh: '全端工程師（技術夥伴）：後端模組＋主導 Vue → React monorepo 遷移',
    en: 'Full-stack engineer (technical partner): backend modules + led the Vue → React monorepo migration',
  },
  responsibilities: [
    {
      zh: '後端：從零建立薪資、電子發票多平台、訂閱與用量、權限、雲端硬碟、合作夥伴 API 等 12 個模組',
      en: 'Backend: built 12 modules from scratch — payroll, multi-provider e-invoicing, subscriptions and quotas, permissions, cloud drive, partner API and more',
    },
    {
      zh: '前端：主導把事務所端與公司端從 Vue 3 遷到一個 React monorepo，抽出五個共用套件',
      en: 'Frontend: led the move of the firm and client apps from Vue 3 into one React monorepo, extracting five shared packages',
    },
    {
      zh: '設計系統：Ant Design 換成 shadcn／Tailwind，一份 theme、57 個共用元件',
      en: 'Design system: Ant Design replaced with shadcn / Tailwind — one theme file, 57 shared components',
    },
    {
      zh: '遷移方法：模組台帳、漂移追蹤、三道驗收閘門，讓多個 AI agent 平行搬模組而不互踩',
      en: 'Migration method: a module ledger, drift tracking and three acceptance gates so several AI agents could port modules in parallel safely',
    },
    {
      zh: '舊 Vue 站台的功能開發與維護（事務所、公司、工作者、管理後台四個端）',
      en: 'Feature work and maintenance on the legacy Vue apps (firm, client, worker and admin)',
    },
  ],
  stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'shadcn/ui', 'TanStack Query', 'Zustand', 'Vitest', 'Vue', 'NestJS', 'TypeORM', 'MySQL', 'AWS S3'],
  metrics: [
    {
      value: '91',
      numeric: 91,
      label: { zh: '遷到 React 的頁面路由（事務所 50＋公司端 41）', en: 'Routes ported to React (50 firm + 41 client)' },
      source: `${FACTS}「規模數字」router.tsx 的 path 數（laushu_neo origin/main）`,
      confirmed: true,
    },
    {
      value: '4,285',
      numeric: 4285,
      label: { zh: '測試案例（381 個測試檔）', en: 'Test cases (381 test files)' },
      source: `${FACTS}「規模數字」git grep it/test（laushu_neo origin/main）`,
      confirmed: true,
    },
    {
      value: '93%',
      numeric: 93,
      label: { zh: 'monorepo 主線的 commit 出自我（544／583）', en: 'Of monorepo mainline commits are mine (544 / 583)' },
      source: `${FACTS}「我的角色」git rev-list --no-merges --author origin/main`,
      confirmed: true,
    },
    {
      value: '12',
      numeric: 12,
      label: { zh: '由我建立的後端模組', en: 'Backend modules I created' },
      source: `${FACTS}「架構重點」git log --diff-filter=A --reverse 各 src/<module>`,
      confirmed: true,
    },
    {
      value: '',
      label: { zh: '使用中的事務所家數／使用者數', en: 'Firms / users on the platform' },
      source: `${FACTS}「規模數字」：待確認`,
      confirmed: false,
    },
  ],
  story: {
    problem: {
      zh: '記帳事務所每個月的例行公事——勞報單、電子發票、薪資、收款對帳、通知客戶——散在紙本與好幾套工具裡，而且牽涉三種人：事務所、它的公司客戶、領勞報的工作者。Laushu 用一支 API 服務四個端，但前端是四個各自長大的 Vue 3 站台：事務所端與公司端的共用程式碼有九成三重複，改一個表單要改兩次，元件庫也綁死在舊的設計上。',
      en: 'An accounting firm\'s monthly routine — labor reports, e-invoices, payroll, payment reconciliation, client notifications — is spread across paper and several tools, and involves three parties: the firm, its client companies, and the freelancers being paid. Laushu serves four front ends from one API, but those front ends were four Vue 3 apps that had grown separately: the firm and client apps shared 93% duplicated code, every form change had to be made twice, and the component library was tied to an old design.',
    },
    approach: [
      {
        title: { zh: '一支 API，四種角色', en: 'One API, four roles' },
        body: {
          zh: '後端是一個 NestJS 服務：路徑第一段分受眾，一個組合 decorator 同時掛上 JWT、角色與功能權限三道守衛，上面再疊訂閱與用量閘門。我在這裡從零建立了 12 個模組，包含薪資、訂閱與用量、角色權限、雲端硬碟、對外的合作夥伴 API。',
          en: 'The backend is a single NestJS service: the first path segment names the audience, and one composite decorator applies JWT, role and feature-permission guards together, with subscription and quota gates on top. I built 12 modules here from scratch, including payroll, subscriptions and quotas, role permissions, cloud drive and the external partner API.',
        },
        mediaId: 'permissions',
      },
      {
        title: { zh: '電子發票：一個介面，多家平台', en: 'E-invoicing: one interface, several providers' },
        body: {
          zh: '每家事務所用的電子發票平台不同。我把開立、作廢、折讓、字軌管理收成一個 adapter 介面加 factory，先後接上三家平台，新平台只要多寫一個 adapter；平台憑證加密後存資料庫。金流同樣是 adapter 架構，訂閱扣款與購點走不同的金流商。',
          en: 'Every firm uses a different e-invoice provider. I put issuing, voiding, allowances and number-range management behind one adapter interface with a factory and connected three providers in turn — a new provider is one more adapter; provider credentials are encrypted at rest. Payments use the same adapter design, with subscriptions and credit top-ups on different gateways.',
        },
      },
      {
        title: { zh: '先凍結地基，再搬模組', en: 'Freeze the foundation, then port modules' },
        body: {
          zh: '遷移不是邊跑邊換，而是在新 repo 並排重做、最後一次切換，舊站照常部署。我先把 HTTP client、認證、權限 hook、路由守衛、版面與設計層做完並凍結，再量出兩個 Vue 站台的共用碼九成三相同，抽成五個套件：設計系統、動態表單引擎、雲端硬碟、HTTP、分析。',
          en: 'The migration was not a strangler: it was a side-by-side rebuild in a new repo with one cut-over, while the old apps kept deploying. I finished and froze the HTTP client, auth, permission hooks, route guards, shell and design layer first, then measured that the two Vue apps\' shared code was 93% identical and extracted five packages: design system, dynamic form engine, cloud drive, HTTP and analytics.',
        },
        mediaId: 'cloud-drive',
      },
      {
        title: { zh: '一天換掉元件庫', en: 'The component library, replaced in a day' },
        body: {
          zh: 'Ant Design 換成 shadcn／Tailwind：不寫相容層，直接用原生元件重寫，所有顏色與間距收進一份 theme 檔，分六波在一天內換完。之後補上一套比對工具：用 Playwright 把新舊頁面並排，比像素、比 computed style、掃出漏掉樣式的瀏覽器預設值。',
          en: 'Ant Design became shadcn / Tailwind with no compatibility layer — components were rewritten natively, all colours and spacing moved into one theme file, done in six waves within a day. A parity rig followed: Playwright puts old and new pages side by side, diffs pixels and computed styles, and scans for browser defaults that reveal a missed style.',
        },
        mediaId: 'companies',
      },
      {
        title: { zh: '讓多個 AI agent 平行搬家', en: 'Several AI agents porting in parallel' },
        body: {
          zh: '22 個模組各開一個 worktree 交給 AI agent 搬。兩層台帳記每個模組的狀態與基準版本；舊站還在改，所以每一波開始前重新掃漂移。每個模組過三道閘門才算完：靜態檢查加上鎖住舊行為的測試、畫面比對、兩階段的對抗式審查。舊站的 bug 照搬並記錄，不在遷移時順手修。',
          en: 'Each of 22 modules got its own worktree and an AI agent. A two-layer ledger tracks every module\'s state and base revision; because the old apps were still changing, drift is rescanned before each wave. A module is done only after three gates: static checks plus characterization tests, UI parity, and a two-stage adversarial review. Old bugs are copied and logged, never fixed mid-migration.',
        },
        mediaId: 'flow-company-detail',
      },
    ],
    outcome: [
      {
        zh: '兩個半月內，91 條頁面路由、五個共用套件、57 個共用元件搬進一個 React monorepo，測試覆蓋率門檻 85%',
        en: 'In two and a half months: 91 routes, five shared packages and 57 shared components in one React monorepo, with an 85% coverage gate',
      },
      {
        zh: '正式切換由同事在原 repo 完成，直接沿用這套程式碼當地基：第一筆 commit 的 540 個原始檔有 539 個原封不動',
        en: 'A teammate performed the production cut-over in the original repo on top of this code: 539 of the 540 source files in its first commit are unchanged',
      },
      {
        zh: '後端：12 個新模組上線，電子發票與金流都是可抽換的 adapter',
        en: 'Backend: 12 new modules in production, with e-invoicing and payments as swappable adapters',
      },
      {
        zh: '留下一套可重複的遷移方法：台帳、漂移協定、驗收閘門與比對工具',
        en: 'A repeatable migration method left behind: ledger, drift protocol, acceptance gates and a parity rig',
      },
    ],
    architecture: {
      zh: '上排四個端：事務所端、公司客戶端（兩者在 React monorepo 裡，共用五個套件）、工作者端、管理後台。中間一支 NestJS API：JWT＋角色＋功能權限三道守衛，再加訂閱與用量閘門。API 裡標出我建立的模組：薪資、電子發票多平台、訂閱、權限、雲端硬碟、合作夥伴 API。下排是資料與外部：MySQL、S3、電子發票平台（adapter）、金流（adapter）、LINE、PDF／Excel 產生、排程。',
      en: 'Top row, four front ends: firm and client apps (both in the React monorepo, sharing five packages), worker app, admin console. Middle: one NestJS API with JWT + role + feature-permission guards, plus subscription and quota gates. Inside it, the modules I created: payroll, multi-provider e-invoicing, subscriptions, permissions, cloud drive, partner API. Bottom row, data and external systems: MySQL, S3, e-invoice providers (adapters), payment gateways (adapters), LINE, PDF / Excel generation, scheduled jobs.',
    },
  },
  highlights: [
    { zh: '主導 Vue 3 → React monorepo 遷移與設計系統重建', en: 'Led the Vue 3 → React monorepo migration and design-system rebuild' },
    { zh: '一支 NestJS API 供四個端，12 個模組由我建立', en: 'One NestJS API for four front ends; 12 modules built by me' },
    { zh: '電子發票與金流都是可抽換的 adapter', en: 'E-invoicing and payments as swappable adapters' },
  ],
  links: [{ kind: 'site', label: { zh: '官網', en: 'Website' }, href: 'https://laushu.app/' }],
  disclosure: 'public',
  body: 'planet-laushu',
  accent: '#FF8A7A',
}
