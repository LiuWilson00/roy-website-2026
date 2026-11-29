/**
 * Virsody 線上策展平台（featured，MW-12 升級）。事實來源：docs/redesign/projects/virsody/facts.md
 * （原始查證：docs/features/MW-12_laushu-virsody-featured/research-virsody.md）。
 * 地雷（不可宣稱）：
 * - 主產品的 3D 展間引擎（Babylon.js）、策展編輯器、多人連線、後端核心與金流是團隊 2022 年起做的，**不是使用者做的**。
 * - 使用者做的是：新版官網首頁與定價（已上線）、方案資料模型與相容 API（已上線）、翻譯同步流程（已上線）、
 *   開發容器，以及**實景展間（Matterport）原型——沒有合併、沒有上線**。
 * - 主產品是 Nuxt 2／Vue 2，不是 Vue 3；主產品用 Babylon.js，不是 three.js。
 * - 展間數、使用者數查不到（Metric.confirmed = false）。
 */
import type { Project } from '../schema'

const FACTS = 'docs/redesign/projects/virsody/facts.md'

export const virsody: Project = {
  slug: 'virsody',
  tier: 'featured',
  order: 56,
  status: 'ready',
  title: { zh: 'Virsody 線上策展平台', en: 'Virsody Virtual Exhibitions' },
  tagline: {
    zh: '打開瀏覽器就能佈展的 3D 展間：我做官網改版、方案系統與實景展間原型',
    en: 'In-browser 3D exhibitions: I rebuilt the site and plans and prototyped scanned showrooms',
  },
  category: 'platform',
  period: { start: '2025-02', end: '2025-06' },
  experienceId: 'beardo',
  audience: {
    zh: '辦成果展的學校與社團、設計展、品牌與個人創作者',
    en: 'Schools and student groups running showcases, design exhibitions, brands and individual creators',
  },
  role: {
    zh: '全端工程師（技術夥伴）：官網、方案系統與實景展間原型',
    en: 'Full-stack engineer (technical partner): site, plans and a showroom prototype',
  },
  responsibilities: [
    {
      zh: '新版官網首頁與定價頁：區塊元件、定價表元件（已上線，與一位同事共同完成）',
      en: 'New marketing home page and pricing page: section components and pricing table (live; built with one teammate)',
    },
    {
      zh: '後端方案顯示系統：資料模型、API 與 migration，舊端點保持相容',
      en: 'Backend plan-display system: data model, API and migration, keeping the old endpoint compatible',
    },
    {
      zh: '翻譯流程：文案放在試算表，一行指令同步成語系檔；網址帶語言、SSR 與瀏覽器一致',
      en: 'Translation workflow: copy lives in a spreadsheet and syncs to locale files with one command; language in the URL, consistent between SSR and browser',
    },
    {
      zh: '實景展間原型：把 Matterport 實景掃描空間嵌進自家介面，做點位導覽與 3D 模型擺放（原型，未上線）',
      en: 'Real-world showroom prototype: Matterport scanned spaces inside our own UI, with point-to-point navigation and 3D model placement (prototype, not shipped)',
    },
    {
      zh: '前後端的開發容器，新成員一鍵起環境',
      en: 'Dev containers for frontend and backend so a newcomer starts with one click',
    },
  ],
  stack: ['Nuxt', 'Vue', 'NestJS', 'TypeORM', 'MySQL', 'Next.js', 'React', 'Matterport SDK', 'three.js', 'Zustand', 'Google Sheets API'],
  metrics: [
    {
      value: '5',
      numeric: 5,
      label: { zh: '個 repo 都有我的程式碼（前台、後端、策展後台、管理後台、實景展間）', en: 'Repos with my code (site, backend, curator panel, admin, showroom)' },
      source: `${FACTS}「我的角色」各 repo 的 git rev-list --author`,
      confirmed: true,
    },
    {
      value: '4',
      numeric: 4,
      label: { zh: '種 Matterport 載入方式逐一實作比較', en: 'Matterport loading methods built and compared' },
      source: `${FACTS}「架構重點」virsody_real_frontend src/app/matterport/*`,
      confirmed: true,
    },
    {
      value: '3',
      numeric: 3,
      label: { zh: '個語系由試算表同步（中／英／日）', en: 'Locales synced from a spreadsheet (zh / en / ja)' },
      source: `${FACTS}「亮點功能」diorama-house plugins/i18n/i18n.js、scripts/sync-locales.js`,
      confirmed: true,
    },
    {
      value: '',
      label: { zh: '展間數／使用者數', en: 'Exhibitions / users' },
      source: `${FACTS}「規模數字」：待確認`,
      confirmed: false,
    },
  ],
  story: {
    problem: {
      zh: 'Virsody 讓人不用裝任何東西，在瀏覽器裡挑一個空間、放上作品，就有一間 3D 展間；產品 2022 年上線，展間引擎與策展編輯器已經成熟。我加入時要解決的是外圍的三件事：官網首頁說不清楚產品、方案寫死在程式裡難以調整、翻譯靠工程師改檔。同時團隊想探索下一步：除了建模的虛擬空間，能不能把真實場地掃描後直接變成展間。',
      en: 'Virsody lets anyone pick a space in the browser, hang their work and get a 3D exhibition with nothing to install; it launched in 2022 and its exhibition engine and curation editor were already mature. I joined to fix three things around it: a home page that did not explain the product, plans hard-coded in the app, and translations that needed an engineer to edit files. The team also wanted to explore what comes next: beyond modelled virtual rooms, could a scan of a real venue become the exhibition space?',
    },
    approach: [
      {
        title: { zh: '重做官網首頁', en: 'A new home page' },
        body: {
          zh: '把首頁拆成一組區塊元件：開場、適用情境、策展工具、三步驟教學、方案、顧客回饋、行動呼籲，取代原本的單一長頁。我搭出主體，同事接著修版面與背景；現在正式站的首頁就是這一版。',
          en: 'The home page became a set of section components — intro, use cases, tools, a three-step tutorial, plans, testimonials and a call to action — replacing one long page. I built the main structure and a teammate refined layout and backgrounds; this is the version live today.',
        },
        mediaId: 'site-solutions',
      },
      {
        title: { zh: '方案從寫死變成資料', en: 'Plans as data, not code' },
        body: {
          zh: '後端新增「方案顯示」與「方案功能」兩個實體，把名稱、原價、分組、排序、多語文案都搬進資料庫；方案 API 改回新的分組結構，舊格式留在相容端點，既有前端不用跟著改。附一支含資料的 migration 與一組單元測試。前台的定價表元件吃這支 API，也移植到策展後台的升級頁（那一段還在分支上）。',
          en: 'The backend gained "plan display" and "plan feature" entities, moving names, list prices, grouping, ordering and translated copy into the database. The plans API returns the new grouped shape while the old format stays on a compatibility endpoint, so existing clients keep working. It ships with a data migration and unit tests. The pricing table on the site reads this API and was also ported to the curator panel\'s upgrade page (that part is still on a branch).',
        },
        mediaId: 'site-pricing',
      },
      {
        title: { zh: '翻譯交還給寫文案的人', en: 'Translations back in the writers\' hands' },
        body: {
          zh: '文案放在一份試算表，每列一個 key、每欄一個語言。一支腳本把它轉成巢狀的語系檔，另一支反向把本機的語系推回試算表。語言的決定順序統一成：網址參數 → 請求標頭或上次的選擇 → 瀏覽器語言，伺服器渲染與瀏覽器端得到同一個結果，不會閃一下換語言。',
          en: 'Copy lives in a spreadsheet: one row per key, one column per language. One script turns it into nested locale files; another pushes local locales back up. Language is resolved in one order — URL parameter, then request header or last choice, then browser language — so server rendering and the browser agree and the page never flashes from one language to another.',
        },
        mediaId: 'flow-site-scroll',
      },
      {
        title: { zh: '實景展間原型：把掃描空間接進自己的介面', en: 'Showroom prototype: a scanned space inside our own UI' },
        body: {
          zh: '用 Matterport 掃描的真實場地當展間。我把四種載入 SDK 的方式都做出來比較，最後選擇把整包 viewer 放在自己的網域：同源才拿得到完整的場景 API。連線處理了「內嵌頁比 React 先載完」的競態，三種失敗各有畫面。Matterport 自己的介面全部關掉，換成自家的工具列與抽屜；空間裡的標記與站位即時同步到狀態管理，介面只訂閱自己需要的欄位。',
          en: 'A real venue scanned with Matterport becomes the exhibition space. I built all four ways of loading the SDK to compare them, and chose to host the whole viewer on our own domain: only same-origin gives the full scene API. The connection handles the race where the embedded page finishes loading before React, with a distinct screen for each of three failure modes. Matterport\'s own UI is switched off in favour of our toolbar and drawers; the space\'s tags and standing points are mirrored live into state, and each piece of UI subscribes only to the fields it needs.',
        },
      },
      {
        title: { zh: '點一下，走到展品前面', en: 'One click, and you are standing in front of the exhibit' },
        body: {
          zh: '在點位清單點一件展品：先找出離它最近、可站立的掃描點，用 atan2 算出該轉多少、抬頭多少，飛過去並把視線對準，再打開展品說明。另外驗證了兩條放 3D 模型的路：用場景元件把 glTF 模型載進實景，配上可拖曳的控制軸，拖曳結果與面板滑桿雙向同步；以及在實景上疊一層跟著相機走的 three.js 畫布。這個原型停在分支上，沒有上線。',
          en: 'Click an exhibit in the list: the code finds the nearest standable scan point, computes yaw and pitch with atan2, flies there with the view aimed at the piece, then opens its description. I also proved two ways to place 3D models: loading a glTF into the scanned scene as a scene component with a draggable gizmo kept in two-way sync with panel sliders, and a three.js canvas layered over the scan that follows the camera. The prototype stayed on a branch and did not ship.',
        },
      },
    ],
    outcome: [
      {
        zh: '新版首頁與定價頁上線，是現在訪客看到的版本',
        en: 'The new home and pricing pages are live — what visitors see today',
      },
      {
        zh: '方案改成資料驅動，調整方案不必改前端；舊 API 維持相容',
        en: 'Plans are data-driven, so changing them needs no frontend release; the old API stays compatible',
      },
      {
        zh: '中、英、日三個語系由試算表同步，非工程人員可以直接改文案',
        en: 'Three locales sync from a spreadsheet, so non-engineers edit copy directly',
      },
      {
        zh: '實景展間原型驗證了可行的技術路線：同源 viewer、點位導覽、兩種模型擺放方式（未上線）',
        en: 'The showroom prototype proved a workable route: same-origin viewer, point navigation and two ways to place models (not shipped)',
      },
    ],
    architecture: {
      zh: '左半邊是已上線的主產品：官網／展間前台（Nuxt；我做首頁、定價頁、翻譯流程）、策展後台、3D 展間引擎（Babylon.js，團隊開發，灰色）、後端 API（NestJS；我做方案顯示模組）、MySQL。翻譯試算表經同步腳本進到前台的語系檔。右半邊是實景展間原型（Next.js，未上線）：自家介面（工具列、抽屜、多語）包著同源的 Matterport viewer，中間是連線與狀態層（標記、站位、導覽），旁邊是 3D 模型層（場景元件／three.js 疊加）。',
      en: 'Left half, the live product: marketing site and exhibition front end (Nuxt; I built the home page, pricing page and translation flow), curator panel, the 3D exhibition engine (Babylon.js, by the team, greyed), backend API (NestJS; I built the plan-display module), MySQL. The translation spreadsheet feeds the front end\'s locale files through a sync script. Right half, the showroom prototype (Next.js, not shipped): our own UI (toolbar, drawers, i18n) wraps a same-origin Matterport viewer, with a connection and state layer in between (tags, standing points, navigation) and a 3D model layer beside it (scene components / three.js overlay).',
    },
  },
  highlights: [
    { zh: '新版官網首頁與定價頁（已上線）', en: 'New home and pricing pages (live)' },
    { zh: '方案資料模型與相容 API、試算表翻譯流程', en: 'Plan data model with a compatible API; spreadsheet-driven translations' },
    { zh: 'Matterport 實景展間原型：同源 viewer、點位導覽、模型擺放', en: 'Matterport showroom prototype: same-origin viewer, point navigation, model placement' },
  ],
  links: [{ kind: 'site', label: { zh: '官網', en: 'Website' }, href: 'https://virsody.io/' }],
  disclosure: 'public',
  body: 'planet-virsody',
  accent: '#B6F35A',
}
