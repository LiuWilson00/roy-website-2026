/**
 * 五個 featured 專案的架構圖（依 src/content/projects/<slug>.ts 的 story.architecture 畫）。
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

export const archSpecs: Record<string, ArchSpec> = {
  'cadasu-pro': cadasuPro,
  'cadasu-saas': cadasuSaas,
  ghost,
  'ceg-community': cegCommunity,
  shangliu,
}
