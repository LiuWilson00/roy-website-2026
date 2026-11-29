/**
 * featured 專案的架構圖（依 src/content/projects/<slug>.ts 的 story.architecture 畫）。
 * hypelink 沒有 architecture 描述，不畫。座標在 1600×1000 的畫布上，底部 80px 留給圖例。
 */
import { node, type ArchSpec } from './arch'

const cadasuPro: ArchSpec = {
  groups: [
    { x: 40, y: 80, w: 600, h: 800, label: { zh: '使用者電腦（檔案只在這裡）', en: "User's PC (files stay here)" } },
    { x: 680, y: 80, w: 420, h: 800, label: { zh: '雲端 API', en: 'Cloud API' } },
    { x: 1140, y: 80, w: 420, h: 800, label: { zh: '第三方', en: 'Third-party' } },
  ],
  nodes: [
    node('renderer', 80, 160, 240, 120, 'Renderer', 'React UI', 'mine'),
    node('main', 80, 400, 240, 120, 'Electron main', { zh: '視窗・IPC', en: 'windows · IPC' }, 'mine'),
    node('sidecar', 370, 400, 240, 120, 'Python sidecar', { zh: 'OCR・分類・向量', en: 'OCR · classify · embed' }, 'mine'),
    node('folders', 80, 660, 240, 120, { zh: '本機資料夾', en: 'Local folders' }, { zh: '圖面・報價單', en: 'drawings · quotes' }),
    node('index', 370, 660, 240, 120, { zh: '加密索引庫', en: 'Encrypted index' }, 'SQLCipher'),
    node('auth', 720, 160, 340, 120, { zh: '認證・公司設定', en: 'Auth · company config' }, 'FastAPI', 'mine'),
    node('proxy', 720, 400, 340, 120, { zh: 'LLM 代理', en: 'LLM proxy' }, { zh: '金鑰・計量・換模型', en: 'keys · metering · routing' }, 'mine'),
    node('pg', 720, 660, 340, 120, 'PostgreSQL', { zh: '業務資料', en: 'business data' }),
    node('models', 1190, 300, 320, 120, { zh: '模型', en: 'Models' }, 'LLM', 'grey'),
    node('ocr', 1190, 520, 320, 120, 'OCR', undefined, 'grey'),
  ],
  edges: [
    { from: 'renderer', to: 'auth', label: 'REST' },
    { from: 'renderer', to: 'main', label: 'IPC' },
    { from: 'main', to: 'sidecar' },
    { from: 'folders', to: 'sidecar', label: { zh: '掃描', en: 'scan' }, flow: true },
    { from: 'sidecar', to: 'index' },
    { from: 'sidecar', to: 'proxy', label: { zh: '只送文字', en: 'text only' }, flow: true },
    { from: 'auth', to: 'proxy' },
    { from: 'proxy', to: 'pg' },
    { from: 'proxy', to: 'models', flow: true },
    { from: 'proxy', to: 'ocr', flow: true },
  ],
}

const cadasuSaas: ArchSpec = {
  nodes: [
    node('s3', 60, 120, 260, 110, 'S3', { zh: '圖檔', en: 'drawing files' }),
    node('browser', 60, 400, 260, 130, { zh: '瀏覽器', en: 'Browser' }, 'React + Konva'),
    node('email', 440, 120, 340, 110, { zh: 'Email 進件', en: 'Email intake' }, 'SES → Lambda → webhook', 'mine'),
    node('django', 440, 400, 340, 130, 'Django API', 'REST · WebSocket · SSE'),
    node('perm', 440, 680, 160, 110, { zh: '權限層', en: 'Permissions' }, 'Tier → Modules', 'mine'),
    node('orders', 620, 680, 160, 110, { zh: '訂單模組', en: 'Orders' }, undefined, 'mine'),
    node('llm', 900, 120, 260, 110, 'LLM', 'OpenAI / Gemini', 'grey'),
    node('queue', 900, 400, 260, 130, 'Redis / SQS', { zh: '佇列', en: 'queues' }),
    node('pg', 900, 680, 260, 110, 'PostgreSQL', 'pgvector'),
    node('img', 1260, 400, 290, 130, { zh: '影像處理服務', en: 'Image service' }, { zh: '轉檔 → YOLO → CLIP', en: 'convert → YOLO → CLIP' }),
  ],
  edges: [
    { from: 'browser', to: 's3', label: 'presigned URL' },
    { from: 'browser', to: 'django', flow: true },
    { from: 'email', to: 'django', label: 'webhook', flow: true },
    { from: 'django', to: 'perm' },
    { from: 'django', to: 'orders' },
    { from: 'django', to: 'queue', flow: true },
    { from: 'queue', to: 'img', flow: true },
    { from: 'queue', to: 'llm', label: 'Celery' },
    { from: 'queue', to: 'pg' },
    { from: 'img', to: 'pg', label: { zh: '回呼', en: 'callback' } },
  ],
}

const ghost: ArchSpec = {
  groups: [{ x: 860, y: 340, w: 680, h: 500, label: { zh: '套件管理器（每個套件一個 OS 沙盒）', en: 'Add-on manager (one OS sandbox each)' } }],
  nodes: [
    node('gateway', 420, 70, 340, 170, { zh: '雲端閘道', en: 'Cloud gateway' }, { zh: '帳號・模型・計量', en: 'accounts · models · metering' }, 'normal', 'cloud'),
    node('local', 880, 100, 360, 120, { zh: '本機版閘道與 worker', en: 'Local gateway + workers' }, { zh: '開發用替身', en: 'dev stand-ins' }, 'mine'),
    node('ui', 60, 500, 300, 140, { zh: '桌面介面', en: 'Desktop interface' }, { zh: 'Electron・不持有金鑰', en: 'Electron · no model keys' }),
    node('agent', 440, 500, 300, 140, { zh: 'Agent 工作迴圈', en: 'Agent loop' }, { zh: '背景工作・操作確認', en: 'background jobs · approvals' }),
    node('native', 900, 420, 290, 120, { zh: '原生 runtime', en: 'Native runtime' }, { zh: '打包・簽章', en: 'packaging · signing' }, 'mine'),
    node('addon-a', 1220, 420, 290, 120, { zh: '套件 A', en: 'Add-on A' }, 'native'),
    node('addon-b', 900, 660, 290, 120, { zh: '套件 B', en: 'Add-on B' }, 'node'),
    node('addon-c', 1220, 660, 290, 120, { zh: '套件 C', en: 'Add-on C' }, 'signed package'),
  ],
  edges: [
    { from: 'ui', to: 'agent', flow: true },
    { from: 'agent', to: 'gateway', label: 'model', flow: true },
    { from: 'local', to: 'gateway', label: { zh: '替身', en: 'stand-in' } },
    { from: 'agent', to: 'native', label: 'MCP stdio', flow: true },
    { from: 'native', to: 'addon-a' },
    { from: 'native', to: 'addon-b' },
    { from: 'addon-a', to: 'addon-c' },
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

export const archSpecs: Record<string, ArchSpec> = {
  'cadasu-pro': cadasuPro,
  'cadasu-saas': cadasuSaas,
  ghost,
  'ceg-community': cegCommunity,
  shangliu,
  laushu,
  virsody,
}
