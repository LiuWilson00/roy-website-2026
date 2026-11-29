/**
 * HypeLink。事實來源：docs/redesign/projects/hypelink/facts.md。
 * 地雷：使用者是協作者。第一代他只做 2024-06-01～02 兩天的 Telegram mini app＋TON Connect；
 * 3D 引擎、品牌頁、後台是別人寫的。現行平台（2026）他做了品牌金流與 DB migration，但沒有素材。
 * facts 建議降 archive；為了不動星球名單（voyage.ts 有 6 顆），先維持 featured 但只寫他做的部分——見 content-todo.md 第 1 題。
 * 名稱與連結要先問過合作夥伴，所以先用 masked、不放連結。
 */
import type { Project } from '../schema'

const FACTS = 'docs/redesign/projects/hypelink/facts.md'

export const hypelink: Project = {
  slug: 'hypelink',
  tier: 'featured',
  order: 60,
  status: 'ready',
  title: { zh: 'HypeLink', en: 'HypeLink' },
  tagline: {
    zh: '3D 社群名片；我負責 Telegram mini app 與加密貨幣付款',
    en: 'A link-in-bio with a 3D space — I added the Telegram mini app and crypto checkout',
  },
  category: 'web',
  period: { start: '2024-06', end: '2026-06' },
  experienceId: 'beardo',
  audience: {
    zh: '創作者與品牌；mini app 版給有實體據點的店家與會員',
    en: 'Creators and brands; the mini-app edition targets venues with members on site',
  },
  role: {
    zh: '協作的工程師：Telegram mini app、TON 付款（2024），品牌金流與資料庫 migration（2026）',
    en: 'Collaborating engineer: Telegram mini app and TON payments (2024), brand payments and DB migrations (2026)',
  },
  responsibilities: [
    {
      zh: '2024 年用兩天衝刺做出 Telegram mini app：開卡、會員商城、會員等級、現場頁',
      en: 'Built the Telegram mini app in a two-day sprint in 2024: membership sign-up, member store, tiers, on-site page',
    },
    {
      zh: '接 TON Connect 錢包與 Telegram 身分，用 Toncoin 送出購買交易',
      en: 'Integrated TON Connect wallets and Telegram identity to send Toncoin purchase transactions',
    },
    {
      zh: '2026 現行平台：品牌金流 adapter、webhook 入帳、訂閱與分潤結算',
      en: '2026 platform: brand payment adapters, webhook settlement, subscriptions and revenue-share payouts',
    },
    {
      zh: '2026 現行平台：資料庫 migration runner 與 seeder',
      en: '2026 platform: database migration runner and seeder',
    },
  ],
  stack: ['Next.js', 'React', 'React Three Fiber', 'Zustand', 'TON Connect', 'Telegram Web App', 'NestJS', 'TypeORM', 'MySQL'],
  metrics: [
    {
      value: '2',
      numeric: 2,
      label: { zh: '天做出 mini app 與 TON 串接', en: 'Days to ship the mini app and TON integration' },
      source: `${FACTS}「我的角色」2024-06-01、06-02`,
      confirmed: true,
    },
    {
      value: '',
      label: { zh: '使用者數／交易量', en: 'Users / transaction volume' },
      source: `${FACTS}「規模數字」：待確認`,
      confirmed: false,
    },
  ],
  story: {
    problem: {
      zh: '一般 link-in-bio 只是一排連結。HypeLink 讓個人與品牌頁多一個可以逛的 3D 空間。2024 年團隊想把線上頁面接到實體場域：店家的會員在 Telegram 裡開卡、用加密貨幣買票券、看看誰也在現場。這一段要在兩天內做出來。',
      en: 'A normal link-in-bio is just a list of links; HypeLink gives personal and brand pages a 3D space to explore. In 2024 the team wanted to connect those pages to physical venues: members sign up inside Telegram, buy passes with crypto and see who else is on site — and it had to be built in two days.',
    },
    approach: [
      {
        title: { zh: '在既有產品上長出 mini app', en: 'A mini app grown on the existing product' },
        body: {
          zh: '品牌頁、3D 引擎與後台是夥伴做好的；我在同一個 Next.js 專案裡開出 mini app 路由，沿用既有的宇宙資料與 3D 場景，只補會員流程需要的頁面與元件。',
          en: 'The brand pages, 3D engine and admin were my partner\'s work. I added mini-app routes inside the same Next.js project, reusing the existing data model and 3D scenes and adding only the pages and components the membership flow needed.',
        },
        mediaId: 'miniapp-store',
      },
      {
        title: { zh: '錢包付款接起來', en: 'Wiring up wallet payments' },
        body: {
          zh: '用 TON Connect 包住頁面、讀 Telegram init data 當身分；購買頁直接送出一筆 Toncoin 轉帳。兩天衝刺版本的商品與訪客是前端 mock，重點是把付款流程跑通。',
          en: 'TON Connect wraps the pages and Telegram init data provides identity; the checkout sends a Toncoin transfer directly. Products and visitors were front-end mocks in the two-day build — the point was an end-to-end payment flow.',
        },
        mediaId: 'miniapp-buy',
      },
      {
        title: { zh: '2026：回來做金流後端', en: '2026: back for the payments backend' },
        body: {
          zh: '在現行平台的 NestJS 後端寫品牌金流：多家金流的 adapter、webhook 入帳、訂閱、分潤結算與粉絲購買流程，並補上資料庫 migration runner 與 seeder。',
          en: 'On the current NestJS backend I wrote brand payments — adapters for multiple gateways, webhook settlement, subscriptions, revenue-share payouts and the fan purchase flow — plus a database migration runner and seeder.',
        },
        mediaId: 'miniapp-space',
      },
    ],
    outcome: [
      {
        zh: '兩天內交出可以實際付款的 Telegram mini app',
        en: 'A Telegram mini app with working payments, delivered in two days',
      },
      {
        zh: '現行平台的品牌金流從入帳到分潤有完整後端流程',
        en: 'The current platform has a complete backend flow for brand payments, from settlement to payouts',
      },
    ],
  },
  highlights: [
    { zh: 'Telegram mini app＋TON Connect 付款', en: 'Telegram mini app + TON Connect payments' },
    { zh: '兩天衝刺交付', en: 'Shipped in a two-day sprint' },
    { zh: '2026 品牌金流與分潤後端', en: '2026 brand payments and revenue-share backend' },
  ],
  links: [],
  disclosure: 'masked',
  body: 'planet-hypelink',
  accent: '#FF4FD8',
}
