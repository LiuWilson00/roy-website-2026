/**
 * featured 專案的架構圖（依 src/content/projects/<slug>.ts 的 story.architecture 畫）。
 * hypelink 沒有 architecture 描述，不畫。座標在 1600×1000 的畫布上，底部 80px 留給圖例。
 */
import { node, type ArchSpec } from './arch'

const cadasuPro: ArchSpec = {
  groups: [{ x: 40, y: 120, w: 520, h: 700, label: { zh: '使用者電腦（檔案只在這裡）', en: "User's PC (files stay here)" } }],
  nodes: [
    node('app', 100, 220, 400, 150, { zh: '桌面 app', en: 'Desktop app' }, { zh: '聊天・找圖・報價', en: 'chat · search · quotes' }, 'mine'),
    node('index', 100, 560, 400, 150, { zh: '本機索引', en: 'Local index' }, { zh: '檔案不上傳', en: 'files never uploaded' }, 'mine'),
    node('api', 620, 380, 360, 160, { zh: '雲端 API', en: 'Cloud API' }, { zh: '帳號・AI 代理', en: 'accounts · AI proxy' }, 'mine'),
    node('ai', 1180, 380, 360, 160, { zh: 'AI 模型與 OCR', en: 'AI models & OCR' }, undefined, 'grey'),
  ],
  edges: [
    { from: 'app', to: 'index', flow: true },
    { from: 'app', to: 'api', flow: true },
    { from: 'api', to: 'ai', label: { zh: '只送文字', en: 'text only' }, flow: true },
  ],
}

const cadasuSaas: ArchSpec = {
  nodes: [
    node('browser', 60, 380, 300, 150, { zh: '瀏覽器', en: 'Browser' }, { zh: '編輯器・AI 助手', en: 'editor · AI chat' }),
    node('email', 460, 120, 340, 130, { zh: 'Email 進件', en: 'Email intake' }, undefined, 'mine'),
    node('api', 460, 380, 340, 150, { zh: '雲端 API', en: 'Cloud API' }),
    node('perm', 400, 660, 220, 130, { zh: '權限層', en: 'Permissions' }, undefined, 'mine'),
    node('orders', 640, 660, 220, 130, { zh: '訂單模組', en: 'Orders' }, undefined, 'mine'),
    node('jobs', 900, 380, 320, 150, { zh: '背景工作', en: 'Background jobs' }, { zh: 'AI 辨識・相似圖', en: 'AI read · similar' }),
    node('db', 1300, 380, 250, 150, { zh: '資料庫', en: 'Database' }),
  ],
  edges: [
    { from: 'browser', to: 'api', flow: true },
    { from: 'email', to: 'api', flow: true },
    { from: 'api', to: 'perm' },
    { from: 'api', to: 'orders' },
    { from: 'api', to: 'jobs', flow: true },
    { from: 'jobs', to: 'db' },
  ],
}

const ghost: ArchSpec = {
  groups: [{ x: 860, y: 300, w: 680, h: 520, label: { zh: '擴充套件（各自在沙盒裡）', en: 'Add-ons (each sandboxed)' } }],
  nodes: [
    node('ui', 60, 480, 300, 150, { zh: '桌面介面', en: 'Desktop interface' }),
    node('agent', 440, 480, 320, 150, { zh: 'AI 工作迴圈', en: 'Agent loop' }),
    node('cloud', 440, 100, 320, 150, { zh: '雲端服務', en: 'Cloud service' }, { zh: '帳號・模型', en: 'accounts · models' }, 'normal', 'cloud'),
    node('runtime', 920, 380, 560, 140, { zh: '原生 runtime・開發工具', en: 'Native runtime · dev tooling' }, undefined, 'mine'),
    node('addon-a', 920, 600, 260, 130, { zh: '套件 A', en: 'Add-on A' }),
    node('addon-b', 1220, 600, 260, 130, { zh: '套件 B', en: 'Add-on B' }),
  ],
  edges: [
    { from: 'ui', to: 'agent', flow: true },
    { from: 'agent', to: 'cloud', flow: true },
    { from: 'agent', to: 'runtime', label: 'MCP', flow: true },
    { from: 'runtime', to: 'addon-a' },
    { from: 'runtime', to: 'addon-b' },
  ],
}

const cegCommunity: ArchSpec = {
  groups: [{ x: 40, y: 70, w: 760, h: 820, label: { zh: '手機', en: 'Phone' } }],
  nodes: [
    node('shell', 90, 140, 660, 110, { zh: 'Expo 殼', en: 'Expo shell' }, { zh: '推播・相機・生物辨識・安全儲存', en: 'push · camera · biometrics · secure storage' }, 'mine'),
    node('bridge', 90, 320, 660, 90, 'bridge', 'OPEN_URL · status bar · push token · safe-area', 'mine'),
    node('web', 90, 480, 660, 130, { zh: 'Next.js 住戶端（WebView）', en: 'Next.js resident app (WebView)' }, undefined, 'mine'),
    node('adapter', 90, 690, 660, 110, { zh: 'API adapter 層', en: 'API adapter layer' }, { zh: '路由表：mock／真後端', en: 'routing table: mock / real' }, 'mine'),
    node('intercom', 920, 480, 280, 130, { zh: '對講機', en: 'Intercom' }, 'WS signaling + WebRTC', 'mine'),
    node('mock', 920, 690, 280, 110, 'Mock', { zh: '端點級', en: 'per endpoint' }, 'mine'),
    node('backend', 1290, 480, 260, 130, { zh: '後端 REST', en: 'Backend REST' }, undefined, 'grey'),
    node('admin', 1290, 690, 260, 110, { zh: '管理後台', en: 'Admin console' }, undefined, 'grey'),
  ],
  edges: [
    { from: 'shell', to: 'bridge' },
    { from: 'bridge', to: 'web', flow: true },
    { from: 'web', to: 'adapter', flow: true },
    { from: 'web', to: 'intercom' },
    { from: 'adapter', to: 'mock' },
    { from: 'intercom', to: 'backend', flow: true },
    { from: 'mock', to: 'backend', label: { zh: '或真後端', en: 'or real' }, tone: 'grey' },
    { from: 'backend', to: 'admin', tone: 'grey' },
  ],
}

const shangliu: ArchSpec = {
  nodes: [
    node('site', 80, 90, 400, 110, { zh: 'Web 前台', en: 'Public site' }, 'Next.js', 'mine'),
    node('app', 600, 90, 400, 110, { zh: '租客／房東 App 介面', en: 'Tenant / landlord app UI' }, { zh: '同一個站的響應式頁面', en: 'responsive pages, same app' }, 'mine'),
    node('admin', 1120, 90, 400, 110, { zh: '平台／代管後台', en: 'Platform / agency admin' }, undefined, 'mine'),
    node('client', 80, 310, 1440, 100, { zh: 'API client 邊界', en: 'API client boundary' }, { zh: '正規化＋端點級 mock 路由表', en: 'normalization + per-endpoint mock routing' }, 'mine'),
    node('spring', 200, 520, 520, 130, { zh: '自建 Spring Boot', en: 'My Spring Boot' }, 'JPA · PostgreSQL · Prisma schema', 'mine'),
    node('prod', 880, 520, 520, 130, { zh: '客戶正式後端', en: 'Client production backend' }, undefined, 'grey'),
    node('pay', 80, 760, 320, 110, { zh: '金流', en: 'Payments' }, { zh: '綠界／mock', en: 'ECPay / mock' }),
    node('storage', 460, 760, 320, 110, { zh: '儲存', en: 'Storage' }, { zh: '本機／S3', en: 'local / S3' }),
    node('notify', 840, 760, 320, 110, { zh: '簡訊・信件', en: 'SMS & email' }),
  ],
  edges: [
    { from: 'site', to: 'client' },
    { from: 'app', to: 'client' },
    { from: 'admin', to: 'client' },
    { from: 'client', to: 'spring', flow: true },
    { from: 'client', to: 'prod', tone: 'grey' },
    { from: 'spring', to: 'pay' },
    { from: 'spring', to: 'storage' },
    { from: 'spring', to: 'notify' },
  ],
}

/** Laushu：四個端 → 一支 API → 我建立的模組 → 外部系統 */
const laushu: ArchSpec = {
  groups: [{ x: 40, y: 60, w: 760, h: 220, label: { zh: 'React monorepo（共用五個套件）', en: 'React monorepo (five shared packages)' } }],
  nodes: [
    node('firm', 70, 120, 340, 120, { zh: '事務所端', en: 'Firm app' }, { zh: 'React・50 條路由', en: 'React · 50 routes' }, 'mine'),
    node('client', 440, 120, 340, 120, { zh: '公司客戶端', en: 'Client app' }, { zh: 'React・41 條路由', en: 'React · 41 routes' }, 'mine'),
    node('worker', 860, 120, 320, 120, { zh: '工作者端', en: 'Worker app' }, 'React'),
    node('admin', 1220, 120, 320, 120, { zh: '管理後台', en: 'Admin console' }, 'Vue'),
    node('api', 300, 390, 1000, 120, 'NestJS API', { zh: 'JWT・角色・功能權限・訂閱與用量閘', en: 'JWT · roles · feature permissions · subscription gates' }),
    node('payroll', 60, 600, 230, 100, { zh: '薪資', en: 'Payroll' }, undefined, 'mine'),
    node('invoice', 310, 600, 230, 100, { zh: '電子發票', en: 'E-invoicing' }, 'adapter × N', 'mine'),
    node('subscription', 560, 600, 230, 100, { zh: '訂閱與用量', en: 'Subscriptions' }, undefined, 'mine'),
    node('permissions', 810, 600, 230, 100, { zh: '角色權限', en: 'Permissions' }, undefined, 'mine'),
    node('drive', 1060, 600, 230, 100, { zh: '雲端硬碟', en: 'Cloud drive' }, undefined, 'mine'),
    node('partner', 1310, 600, 230, 100, { zh: '合作夥伴 API', en: 'Partner API' }, undefined, 'mine'),
    node('pdf', 60, 800, 230, 90, 'PDF / Excel'),
    node('einv', 310, 800, 230, 90, { zh: '發票平台', en: 'Invoice providers' }, undefined, 'grey'),
    node('pay', 560, 800, 230, 90, { zh: '金流', en: 'Payment gateways' }, undefined, 'grey'),
    node('mysql', 810, 800, 230, 90, 'MySQL'),
    node('s3', 1060, 800, 230, 90, 'S3'),
    node('ext', 1310, 800, 230, 90, { zh: '夥伴系統', en: 'Partner systems' }, undefined, 'grey'),
  ],
  edges: [
    { from: 'firm', to: 'api', flow: true },
    { from: 'client', to: 'api', flow: true },
    { from: 'worker', to: 'api' },
    { from: 'admin', to: 'api' },
    { from: 'api', to: 'payroll' },
    { from: 'api', to: 'invoice' },
    { from: 'api', to: 'subscription' },
    { from: 'api', to: 'permissions' },
    { from: 'api', to: 'drive' },
    { from: 'api', to: 'partner' },
    { from: 'payroll', to: 'pdf' },
    { from: 'invoice', to: 'einv', flow: true },
    { from: 'subscription', to: 'pay', flow: true },
    { from: 'permissions', to: 'mysql' },
    { from: 'drive', to: 's3' },
    { from: 'ext', to: 'partner', flow: true },
  ],
}

/** Virsody：左邊是已上線的主產品（我做官網、方案、翻譯流程），右邊是沒上線的實景展間原型 */
const virsody: ArchSpec = {
  groups: [
    { x: 40, y: 60, w: 900, h: 840, label: { zh: '已上線的主產品', en: 'Live product' } },
    { x: 980, y: 60, w: 580, h: 840, label: { zh: '實景展間原型（未上線）', en: 'Showroom prototype (not shipped)' } },
  ],
  nodes: [
    node('sheet', 70, 120, 250, 110, { zh: '翻譯試算表', en: 'Translation sheet' }, 'Google Sheets'),
    node('sync', 70, 330, 250, 110, { zh: '同步腳本', en: 'Sync scripts' }, { zh: '試算表 ⇄ 語系檔', en: 'sheet ⇄ locale files' }, 'mine'),
    node('site', 380, 120, 260, 110, { zh: '官網・定價頁', en: 'Home · pricing' }, 'Nuxt', 'mine'),
    node('panel', 680, 120, 230, 110, { zh: '策展後台', en: 'Curator panel' }, 'Vue'),
    node('engine', 380, 330, 260, 110, { zh: '3D 展間引擎', en: '3D exhibition engine' }, 'Babylon.js', 'grey'),
    node('plans', 70, 560, 250, 120, { zh: '方案顯示模組', en: 'Plan-display module' }, { zh: '實體・API・migration', en: 'entities · API · migration' }, 'mine'),
    node('api', 380, 560, 530, 120, { zh: '後端 API', en: 'Backend API' }, 'NestJS'),
    node('mysql', 380, 770, 530, 90, 'MySQL'),
    node('ui', 1020, 120, 500, 110, { zh: '自家介面', en: 'Our own UI' }, { zh: '工具列・抽屜・多語', en: 'toolbar · drawers · i18n' }, 'mine'),
    node('state', 1020, 330, 500, 110, { zh: '連線與狀態層', en: 'Connection + state' }, { zh: '標記・站位・導覽', en: 'tags · sweeps · navigation' }, 'mine'),
    node('viewer', 1020, 560, 270, 120, 'Matterport viewer', { zh: '同源內嵌', en: 'same-origin embed' }, 'grey'),
    node('models', 1320, 560, 200, 120, { zh: '3D 模型層', en: '3D model layer' }, { zh: '元件／three.js', en: 'components / three.js' }, 'mine'),
    node('scan', 1020, 770, 500, 90, { zh: '實景掃描空間', en: 'Scanned real-world space' }, undefined, 'grey'),
  ],
  edges: [
    { from: 'sheet', to: 'sync', flow: true },
    { from: 'sync', to: 'site', label: { zh: '語系檔', en: 'locales' } },
    { from: 'site', to: 'engine' },
    { from: 'engine', to: 'api', tone: 'grey' },
    { from: 'panel', to: 'api' },
    { from: 'api', to: 'plans', flow: true },
    { from: 'api', to: 'mysql' },
    { from: 'ui', to: 'state' },
    { from: 'state', to: 'viewer', flow: true },
    { from: 'state', to: 'models' },
    { from: 'viewer', to: 'scan', tone: 'grey' },
  ],
}

const windowSeat: ArchSpec = {
  groups: [
    { x: 40, y: 120, w: 360, h: 700, label: { zh: 'agent session', en: 'Agent sessions' } },
    { x: 1180, y: 120, w: 380, h: 700, label: { zh: '外部', en: 'Outside' } },
  ],
  nodes: [
    node('claude-a', 80, 190, 280, 110, 'Claude Code', { zh: '寫 spec', en: 'writing spec' }),
    node('claude-b', 80, 340, 280, 110, 'Claude Code', { zh: '實作', en: 'implementing' }),
    node('codex', 80, 490, 280, 110, 'Codex', { zh: 'QA', en: 'QA' }),
    node('more', 80, 640, 280, 110, '…', { zh: '更多座位', en: 'more seats' }),
    node('hub', 520, 260, 540, 200, { zh: 'Window Seat 本機服務', en: 'Window Seat local service' }, { zh: '看板・票號・claim・交接・任務鏈', en: 'board · tickets · claims · hand-offs · chains' }, 'mine'),
    node('gate', 520, 540, 250, 140, { zh: 'merge 閘門', en: 'Merge gate' }, { zh: 'CI＋QA PASS', en: 'CI + QA PASS' }, 'mine'),
    node('guard', 810, 540, 250, 140, { zh: '記憶體守門', en: 'Memory guard' }, { zh: '暫停・休眠', en: 'pause · park' }, 'mine'),
    node('github', 1220, 190, 300, 110, 'GitHub', { zh: 'PR・CI', en: 'PRs · CI' }, 'grey'),
    node('tracker', 1220, 340, 300, 110, { zh: '票務系統', en: 'Ticket tracker' }, undefined, 'grey'),
    node('share', 1220, 490, 300, 110, { zh: '雲端分享', en: 'Cloud sharing' }, 'Workers + R2', 'grey', 'cloud'),
    node('win', 1220, 640, 300, 110, { zh: 'Windows QA runner', en: 'Windows QA runner' }, undefined, 'grey'),
  ],
  edges: [
    { from: 'claude-a', to: 'hub', label: 'MCP', flow: true },
    { from: 'claude-b', to: 'hub', flow: true },
    { from: 'codex', to: 'hub', flow: true },
    { from: 'hub', to: 'gate' },
    { from: 'hub', to: 'guard' },
    { from: 'gate', to: 'github', flow: true },
    { from: 'hub', to: 'tracker' },
    { from: 'hub', to: 'share' },
    { from: 'hub', to: 'win', tone: 'grey' },
  ],
}

export const archSpecs: Record<string, ArchSpec> = {
  'cadasu-pro': cadasuPro,
  'cadasu-saas': cadasuSaas,
  ghost,
  'ceg-community': cegCommunity,
  shangliu,
  laushu,
  virsody,
  'window-seat': windowSeat,
}
