/**
 * CADASU Pro（slug: cadasu-pro）素材擷取腳本 —— MW-2
 *
 * 跑法：
 *   node tools/capture/projects/cadasu-pro.mjs
 *
 * 前置：
 *   1. 原始碼副本在 worktrees/_sources/kame-taro-pro（`git clone` 自 ~/Desktop/Projects/remotenc/kame-taro-pro，
 *      擷取當下是 upstream/dev df94a148d7，2026-11-29）。可用 KAME_ROOT 指到別處。
 *   2. 副本裡要有 node_modules（本次是符號連結指回原 repo 的 node_modules；也可以在副本裡 `corepack pnpm install`）。
 *
 * 這支腳本自己會做的事：
 *   - 只起 **renderer**（React UI）的 vite dev server，埠 4100（設定檔寫到 _raw/cadasu-pro/vite.config.mjs），
 *     跑完自動關掉。**不啟動** Electron main、Python sidecar、cloud-api、postgres，也不連 test／prod。
 *   - `window.kameTaro`（preload 的 IPC bridge）用 Proxy 整包 mock：登入身分、sidecar port／token、cloud base url 等。
 *   - sidecar HTTP（假位址 127.0.0.1:4101）與 cloud-api（假位址 127.0.0.1:4102）全部用 Playwright `page.route` 攔下回假資料；
 *     這兩個埠上沒有任何東西在聽，沒攔到的路徑一律回 404。
 *   - 瀏覽器時鐘固定在 2026-11-29（`context.clock.install`），重跑畫面一致。
 *
 * 假資料（全部虛構）：
 *   - 公司「示範精密工業」、使用者「林工程師」、demo@example.com；客戶名（北辰自動化、澄宇精機…）、報價編號、單價都是編的。
 *   - 工程圖：8 張由本檔的 SVG 產生器畫的合成圖（標題欄印 CADASU DEMO），加上 repo 內 `e2e/fixtures/drawing/` 的 2 張測試圖。
 *   - AI 員工名稱／職稱／頭像取自 repo（sidecar `agent/employees.py`、`assets/employee-avatars/`），是產品內建內容。
 *
 * 產品只有淺色主題（tailwind 有 darkMode: 'class' 但 UI 沒有切換入口），所以截淺色。
 * 右下角的環境／版本小標（「本地 · v3.0.0」）截圖前會從 DOM 藏掉。
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { openPage, shot, record, finish, RAW_ROOT } from '../lib.mjs'

const SLUG = 'cadasu-pro'
const KAME = process.env.KAME_ROOT || '/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources/kame-taro-pro'
const RAW = join(RAW_ROOT, SLUG)
const PORT = 4100
const APP = `http://127.0.0.1:${PORT}/`

// ───────────────────────── 假資料與 mock ─────────────────────────
const emp = (slug, name, role, tagline) => ({ slug, name, role, tagline, persona: null, model: 'claude', model_fast: null, tools_allowed: [], avatar_dir: slug, avatar_moods: ['normal', 'happy', 'think', 'proud'], is_builtin: true, custom_prompt: null, seats: 1, enabled: true })
const EMPLOYEES = [
  emp('kame_taro', '龜太郎', '業務助理', '幫你找檔案、找關聯、追案件進度'),
  emp('fofo', '佛佛', '品保工程師', '幫你做品檢表、看圖面尺寸、判讀量測'),
  emp('piranha', '漢尼拔', '圖檔比對專員', '兩張圖丟過來，我啃出差異給你'),
  emp('kubrick', '庫柏力克', 'ERP 數據分析師', '接上 ERP，幫你把數字看成問題：趨勢、成本、交期、庫存'),
  emp('chae', '采采', '客服專員', '教你怎麼用 CADASU、新手 onboarding 都問我'),
]
const UID = '7b1f6c1e-0c6a-4f0e-9a51-2f5f1f6f0a01'
const WS = '3f0a9d52-51a4-4a07-8d0b-6f1f0e7b1c02'
const CO = '9c2b7e10-6a0f-4d0c-b1f7-0a4e5d3c2b03'
const D = 'D:\\工程資料\\'
const f = (id, rel, no, document_type, size, daysAgo) => ({ id, path: D + rel, ext: rel.slice(rel.lastIndexOf('.')), status: 'indexed', error: null, indexed_at: 1764300000 - daysAgo * 86400, mtime: 1764300000 - daysAgo * 86400 - 3600, size, document_type, document_types: [document_type], origin: 'local', display_name: null, cost_usd_total: 0, _no: no })
const FILES = [
  f(101, '圖面\\治具\\P-581 對刀座墊塊.pdf', 'P-581', 'drawing_2d', 184320, 1),
  f(102, '圖面\\傳動\\D-2041 法蘭盤.pdf', 'D-2041', 'drawing_2d', 96212, 2),
  f(103, '圖面\\傳動\\S-1187 傳動軸.pdf', 'S-1187', 'drawing_2d', 88410, 2),
  f(104, '圖面\\治具\\P-0733 固定底板.pdf', 'P-0733', 'drawing_2d', 79330, 3),
  f(105, '圖面\\鈑金\\PRT-TM-1003-A1 側護板金.pdf', 'PRT-TM-1003-A1', 'drawing_2d', 142880, 4),
  f(106, '圖面\\治具\\B-0312 L 型支架.pdf', 'B-0312', 'drawing_2d', 91876, 5),
  f(107, '圖面\\傳動\\D-2042 軸承座端蓋.pdf', 'D-2042', 'drawing_2d', 90544, 6),
  f(108, '圖面\\傳動\\S-1190 導桿.pdf', 'S-1190', 'drawing_2d', 84102, 8),
  f(109, '圖面\\鈑金\\P-0741 滑台蓋板.pdf', 'P-0741', 'drawing_2d', 80211, 9),
  f(110, '圖面\\治具\\B-0318 感測器固定座.pdf', 'B-0318', 'drawing_2d', 86020, 12),
]
const T0 = 1795916000 // 2026-11-29 15:33 (+08)，畫面時間固定在這一刻
const conv = (id, title, slug, preview, hoursAgo, n = 6) => ({ id, title, created_at: T0 - hoursAgo * 3600 - 600, updated_at: T0 - hoursAgo * 3600, message_count: n, employee_slug: slug, last_message_preview: preview, unread_count: 0, project_uuid: null, uuid: `c0000000-0000-4000-8000-00000000000${id}`, kind: 'conv' })
const CONVOS = [
  conv(1, '法蘭盤圖面與上次報價', 'kame_taro', '找到 3 份相關檔案，最新版是 D-2041…', 0, 2),
  conv(2, 'SUS304 側護板金的加工紀錄', 'kame_taro', '這張圖去年做過兩批，交期分別是…', 5),
  conv(3, '傳動軸 S-1187 交期確認', 'kame_taro', '目前排在 12/08 出貨，熱處理外包…', 26),
  conv(4, '出貨檢查作業標準書', 'kame_taro', '最新版是 2026-10 修訂，重點在…', 50),
  conv(5, '導桿硬鉻電鍍的外包廠商', 'kame_taro', '過去三次都是同一家，單價落在…', 98),
]
const MESSAGES = [
  { id: 1, role: 'user', text: '幫我找法蘭盤 D-2041 的最新圖面，還有上次報價的單價', text_segments: [], tool_uses: [], files: [], elapsed_ms: null, created_at: T0 - 120 },
  { id: 2, role: 'assistant', emotion: 'happy', elapsed_ms: 8400, created_at: T0 - 100,
    text: '找到了，**D-2041 法蘭盤**目前最新的是這一版（S45C、發黑處理），和上次報價用的是同一張圖。\n\n| 項目 | 內容 |\n|---|---|\n| 圖號／料號 | D-2041／FL-125-06 |\n| 材質 | S45C，外徑 Ø125、厚 18 |\n| 上次報價 | 2026-10-14，數量 20 件 |\n| 單價 | NT$ 1,280（含發黑處理） |\n| 交期 | 下單後 12 個工作天 |\n\n重點尺寸是內孔 **Ø45 H7** 和 6 個 Ø11 的螺栓孔（PCD 90）。同系列的 D-2042 軸承座端蓋當時是一起報的，要一併看嗎？',
    text_segments: [], tool_uses: [
      { id: 't1', name: 'search_files', input: { query: 'D-2041 法蘭盤' }, output: '3 筆', started_at: T0 - 108, ended_at: T0 - 106, duration_ms: 1800 },
      { id: 't2', name: 'find_related_records', input: { path: 'D-2041 法蘭盤.pdf' }, output: '2 筆', started_at: T0 - 106, ended_at: T0 - 103, duration_ms: 2600 },
    ],
    files: [
      { path: D + '圖面\\傳動\\D-2041 法蘭盤.pdf', kind: 'drawing', note: '最新版圖面' },
      { path: D + '圖面\\傳動\\D-2042 軸承座端蓋.pdf', kind: 'related', note: '同批報價' },
    ],
    sources: [{ path: D + '圖面\\傳動\\D-2041 法蘭盤.pdf', page: 1 }],
    followups: ['把 D-2042 的圖也打開', '用這張圖做一份品檢表', '這個單價跟去年比差多少？'],
  },
]
const iso = (daysAgo) => new Date((T0 - daysAgo * 86400) * 1000).toISOString()
const due = (days) => new Date((T0 + days * 86400) * 1000).toISOString().slice(0, 10)
const MEMBERS = [
  { user_id: UID, email: 'demo@example.com', username: 'demo', display_name: '林工程師', role: 'admin' },
  { user_id: '7b1f6c1e-0c6a-4f0e-9a51-2f5f1f6f0a02', email: 'sales1@example.com', username: 'sales1', display_name: '業務 周', role: 'member' },
  { user_id: '7b1f6c1e-0c6a-4f0e-9a51-2f5f1f6f0a03', email: 'sales2@example.com', username: 'sales2', display_name: '業務 黃', role: 'member' },
]
const proj = (n, code, title, counterparty, contact, status, daysAgo, dueIn, files, extra = {}) => ({ uuid: `a0000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`, company_id: CO, code, title, description: null, role: 'as_seller', counterparty_name: counterparty, customer_hint: counterparty, contact_name: contact, status, priority: 0, due_date: due(dueIn), currency: 'TWD', tax_rate: 0.05, source: n % 2 ? 'email' : 'manual', board_position: n, attention_items: [], ai_processing_log: {}, notes: null, review_status: 'idle', unverified_reply_count: 0, assignee_id: MEMBERS[n % 3].user_id, verified_at: iso(daysAgo), last_verified_at: iso(daysAgo), created_at: iso(daysAgo + 3), updated_at: iso(daysAgo), file_count: files, ...extra })
const PROJECTS = [
  proj(1, 'Q-2611-018', '法蘭盤與軸承座端蓋 2 項詢價', '北辰自動化', '採購 陳小姐', 'quoting', 0.1, 5, 4),
  proj(2, 'Q-2611-017', '傳動軸 S-1187 追加 12 支', '澄宇精機', '採購 吳先生', 'waiting', 1, 9, 3),
  proj(3, 'Q-2611-016', '滑台蓋板與側護板金（鈑金 4 項）', '曜石光電', '研發 許工程師', 'evaluating', 1.4, 12, 6),
  proj(4, 'Q-2611-015', 'L 型支架粉體烤漆 50 件', '嵐山機械', '採購 蔡小姐', 'new', 2, 14, 2),
  proj(5, 'Q-2611-012', '治具底板 P-0733 改版報價', '北辰自動化', '採購 陳小姐', 'signing', 4, 3, 5),
  proj(6, 'Q-2611-009', '導桿硬鉻電鍍 30 支', '禾沐科技', '採購 林先生', 'converted', 7, 20, 3),
  proj(7, 'Q-2610-031', '感測器固定座 60 件', '曜石光電', '研發 許工程師', 'converted', 16, 2, 2),
  proj(8, 'Q-2610-027', '對刀座墊塊試作 2 件', '澄宇精機', '採購 吳先生', 'lost', 21, -5, 1),
]
const part = (n, pn, name, material, finish, qty, price, dueIn) => ({ uuid: `b0000000-0000-4000-8000-00000000000${n}`, project_uuid: PROJECTS[0].uuid, order_index: n, customer_part_number: pn, product_name: name, material, surface_finish: finish, version: 'A', quantity: qty, unit_price: price, due_date: due(dueIn), notes: null, grouped_by_ai: true, grouping_hint: null, created_at: iso(1), updated_at: iso(0.1) })
const PARTS = [
  part(1, 'FL-125-06', '法蘭盤', 'S45C', '發黑處理', 20, 1280, 18),
  part(2, 'BC-105-04', '軸承座端蓋', 'AL6061-T6', '陽極處理（黑）', 40, 860, 18),
]
const FIX = { 'P-581': KAME + '/e2e/fixtures/drawing/球標測試圖-對刀座墊塊.png', 'PRT-TM-1003-A1': KAME + '/e2e/fixtures/drawing/標註測試圖-側護板.png' }
function fileFor(url) {
  const q = url.searchParams
  const key = decodeURIComponent(url.pathname) + ' ' + (q.get('path') || '') + ' id=' + (q.get('file_id') || q.get('id') || '')
  return FILES.find((x) => key.includes(x._no + ' ') || key.includes('id=' + x.id) || new RegExp('/files/' + x.id + '(/|$)').test(key)) || FILES[0]
}
const png = (x) => ({ __raw: { status: 200, contentType: 'image/png', body: readFileSync(FIX[x._no] || join(RAW, 'drawings', `${x._no}.png`)) } })
const pdf = (x) => ({ __raw: { status: 200, contentType: 'application/pdf', body: readFileSync(join(RAW, 'drawings', `${x._no}.pdf`)) } })
const SIDECAR = 'http://127.0.0.1:4101'
const CLOUD = 'http://127.0.0.1:4102'

async function installMocks(page, { onUnhandled = () => {}, sidecar = {}, cloud = {} } = {}) {
  await page.addInitScript(({ UID, WS, CO, CLOUD }) => {
    const identity = {
      signed_in: true, cloud_user_id: UID, email: 'demo@example.com', username: 'demo',
      display_name: '林工程師', company_id: CO, company_name: '示範精密工業', company_role: 'admin',
      company_known: true, is_superuser: false, erp_pull_enabled: false,
    }
    const known = {
      getSidecarPort: () => 4101,
      getSidecarToken: () => 'mock-token',
      getSidecarLiveness: () => ({ healthyAgeMs: 100 }),
      loadCjkFonts: () => [],
      loadCjkFontForPdf: () => null,
      cloudMe: () => ({ kind: 'ok', identity }),
      cloudLogin: () => ({ ok: true, token: 'mock' }),
      getCloudBaseUrl: () => CLOUD,
      getCloudToken: () => 'mock-jwt',
      getCloudWorkspaceId: () => WS,
      refreshCloudToken: () => 'mock-jwt',
      refreshCloudWorkspaceId: () => WS,
      partitionRelaunch: () => ({ outcome: 'noop' }),
      partitionPreSwitch: () => ({ outcome: 'noop' }),
      getRepairState: () => ({ broken: false, missing: 0, repairSupported: false, repair: { phase: 'idle' } }),
      getLocale: () => 'zh-TW',
      getAlwaysOnTop: () => false,
      getFullscreen: () => false,
      getUpdateState: () => ({ status: 'idle' }),
      getAboutInfo: () => ({ version: '3.0.0', env: 'prod', commit: 'demo' }),
      getPlatform: () => 'win32',
      platform: 'win32',
    }
    window.__ipcLog = []
    window.kameTaro = new Proxy({}, {
      get(_t, prop) {
        if (typeof prop !== 'string') return undefined
        if (prop in known) {
          const v = known[prop]
          return typeof v === 'function' ? (...a) => Promise.resolve(v(...a)) : v
        }
        if (/^on[A-Z]/.test(prop)) return () => () => {}
        return (...a) => { window.__ipcLog.push(prop); return Promise.resolve(null) }
      },
    })
    try {
      localStorage.setItem('kame-taro:theme', 'dark')
      localStorage.setItem('kame_taro.last_cloud_user_id', UID)
    } catch {}
  }, { UID, WS, CO, CLOUD })

  const S = {
    'GET /api/cloud/status': { signed_in: true, bootstrapped_cloud_user_id: UID, build_commit: 'demo', partition_relaunch_required: false, email: 'demo@example.com' },
    'GET /api/health': { ok: true },
    'GET /api/healthz': { ok: true },
    'GET /api/auth/me': { id: 1, username: 'demo@example.com', user_company: '示範精密工業', user_name: '林工程師', user_role: 'engineer', onboarding_completed: true, last_login_at: 1764300000 },
    'GET /api/employees': { employees: EMPLOYEES, company_id: CO },
    'GET /api/employees/*/capabilities': ({ url }) => ({ employee_slug: url.pathname.split('/')[3], declared: [], effective: [], harness: 'sdk' }),
    'GET /api/events/stream': { __raw: { status: 200, contentType: 'text/event-stream', body: ': ok\n\n' } },
    'GET /api/index/counts': { total: 12846, indexed: 12846, pending: 0, failed: 0, needs_ocr: 0 },
    'GET /api/index/status': { state: 'done', total: 12846, done: 12846, scanned: 12846, scan_active: false, paused: false, current: null, started_at: 1764290000, finished_at: 1764293600, error: null, by_status: { indexed: 12846 } },
    'GET /api/workspace': { user_folder: 'D:\\工程資料', user_folders: ['D:\\工程資料'], user_company: '示範精密工業', user_name: '林工程師', user_role: 'engineer', onboarding_completed: true, app_data: 'C:\\CADASU', has_anthropic_key: true, has_voyage_key: true, has_mistral_key: true, has_google_vision_key: true, has_gemini_key: true, has_metalpriceapi_key: true, claude_cli_available: true, claude_cli_path: null, chat_available: true, ocr_available: true, index_progress_visible: false },
    'GET /api/employees/*/avatar': ({ url }) => {
      const slug = url.pathname.split('/')[3]; const mood = url.searchParams.get('mood') || 'normal'
      let f = `${KAME}/assets/employee-avatars/${slug}/${mood}.png`
      if (!existsSync(f)) f = `${KAME}/assets/employee-avatars/${slug}/normal.png`
      return { __raw: { status: 200, contentType: 'image/png', body: readFileSync(f) } }
    },
    'GET /api/files': ({ url }) => { const q = (url.searchParams.get('q') || '').toLowerCase(); const items = FILES.filter((x) => !q || x.path.toLowerCase().includes(q)); return { total: items.length, items } },
    'GET /api/files/type-counts': { total: 12846, by_type: { drawing_2d: 4218, drawing_3d: 1764, quote: 1312, inspection: 986, sop: 432, order: 2051, email: 1420, other: 663 } },
    'GET /api/files/thumb': ({ url }) => png(fileFor(url)),
    'GET /api/files/pdf-render': ({ url }) => png(fileFor(url)),
    'GET /api/files/raw': ({ url }) => pdf(fileFor(url)),
    'GET /api/conversations': CONVOS,
    'GET /api/conversations/*/messages': ({ url }) => (url.pathname.split('/')[3] === '1' ? MESSAGES : []),
    'POST /api/conversations/*/mark-read': { last_seen_message_id: 2 },
    'GET /api/conversations/*/generated-files': [],
    'GET /api/conversations/*/support-mode': { enabled: false },
    'GET /api/admin/employees': { employees: EMPLOYEES.map((e) => ({ ...e, system_prompt: null, memory: null, linked_to_company: true })), company_id: CO },
    'POST /api/conversations/*/artifacts/touch': {},
    'POST /api/markup/prerender': {},
    'GET /api/files/document-type': { document_type: 'drawing_2d' },
    'POST /api/files/shared-id-if-exists': { shared_id: null },
    'POST /api/file-activity': {},
    'GET /api/files/related-drawings': { revision: null, formats: [], revisions: [] },
    'GET /api/files/*/page-rotation': { rotations: {}, baseline: {} },
    'GET /api/chat/runs': [],
    'GET /api/line-channels': [],
    'GET /api/managed-tools/reminders': [],
    'GET /api/foba/job-reports/pending': [],
    'GET /api/workbench/intents/pending': [],
    'GET /api/remote/identity': {},
    'GET /api/disk-status': { ok: true, free_bytes: 256e9, total_bytes: 512e9, low: false },
    'POST /api/foba/voice/reset': {},
    'POST /api/ui-state': {},
    'POST /telemetry/track': {},
    ...sidecar,
  }
  const C = {
    'GET /v1/system-settings': {},
    'GET /v1/cloud/projects': PROJECTS,
    'GET /v1/cloud/projects/*': ({ url }) => PROJECTS.find((x) => url.pathname.endsWith(x.uuid)) || PROJECTS[0],
    'GET /v1/cloud/projects/*/parts': PARTS,
    'GET /v1/cloud/projects/*/files': [],
    'GET /v1/cloud/projects/*/emails': [],
    'GET /v1/cloud/projects/*/comments': [],
    'GET /v1/cloud/partners': [],
    'GET /v1/companies/*/members': MEMBERS,
    'GET /v1/cloud/projects/*/parts/*/files': [],
    'GET /v1/cloud/cadasu-document-templates': [],
    'GET /v1/cloud/quests': [],
    'GET /v1/cloud/workbench-templates': [],
    'GET /v1/cloud/preferences': {
      company_id: CO, payment_terms: '月結 30 天', markup_rate: 0.18, rush_surcharge_rate: 0.15, packaging_default: null,
      shipping_default: null, quote_validity_days: 30, notes: null, module_visibility: { projects: true, files: true },
      toolbox_tools: {}, feature_flags: { workbench: true, cloud_folder: true }, updated_at: '2026-11-20T02:00:00Z',
    },
    ...cloud,
  }

  const handler = (table, base) => async (route) => {
    const req = route.request()
    const u = new URL(req.url())
    const key = `${req.method()} ${u.pathname}`
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    let hit = table[key]
    if (hit === undefined) {
      for (const k of Object.keys(table)) {
        if (!k.includes('*')) continue
        const re = new RegExp('^' + k.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]+') + '$')
        if (re.test(key)) { hit = table[k]; break }
      }
    }
    if (hit === undefined) {
      onUnhandled(`${base} ${key}${u.search ? ' ?' + u.search.slice(1, 80) : ''}`)
      return route.fulfill({ status: 404, headers: { ...cors, 'content-type': 'application/json' }, body: '{"detail":"mock: not found"}' })
    }
    if (typeof hit === 'function') hit = await hit({ url: u, req, route })
    if (hit && hit.__raw) return route.fulfill({ headers: cors, ...hit.__raw, headers: { ...cors, ...(hit.__raw.headers || {}) } })
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(hit) })
  }
  await page.route(SIDECAR + '/**', handler(S, 'S'))
  await page.route(CLOUD + '/**', handler(C, 'C'))
}
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }

// ───────────────────────── 合成工程圖 ─────────────────────────
const W = 1800, H = 1273
const dimH = (x1, x2, y, t) => `<g class="d"><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" marker-start="url(#a)" marker-end="url(#a)"/><line x1="${x1}" y1="${y - 14}" x2="${x1}" y2="${y + 14}"/><line x1="${x2}" y1="${y - 14}" x2="${x2}" y2="${y + 14}"/><text x="${(x1 + x2) / 2}" y="${y - 8}" text-anchor="middle">${t}</text></g>`
const dimV = (x, y1, y2, t) => `<g class="d"><line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" marker-start="url(#a)" marker-end="url(#a)"/><line x1="${x - 14}" y1="${y1}" x2="${x + 14}" y2="${y1}"/><line x1="${x - 14}" y1="${y2}" x2="${x + 14}" y2="${y2}"/><text x="${x - 10}" y="${(y1 + y2) / 2}" text-anchor="middle" transform="rotate(-90 ${x - 10} ${(y1 + y2) / 2})">${t}</text></g>`
const lead = (x, y, x2, y2, t) => `<g class="d"><polyline points="${x},${y} ${x2},${y2} ${x2 + 90},${y2}" fill="none" marker-start="url(#a)"/><text x="${x2 + 6}" y="${y2 - 8}">${t}</text></g>`
const cl = (x1, y1, x2, y2) => `<line class="c" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`
const parts = {
  flange: (p) => { const cx = 520, cy = 600, R = p.R, r = p.r, pcd = (R + r) / 2 + 10; let s = `<circle cx="${cx}" cy="${cy}" r="${R}"/><circle cx="${cx}" cy="${cy}" r="${r}"/><circle class="c" cx="${cx}" cy="${cy}" r="${pcd}" fill="none"/>`
    for (let i = 0; i < p.n; i++) { const a = (i / p.n) * Math.PI * 2 + 0.4; s += `<circle cx="${cx + pcd * Math.cos(a)}" cy="${cy + pcd * Math.sin(a)}" r="${p.h}"/>` }
    s += cl(cx - R - 40, cy, cx + R + 40, cy) + cl(cx, cy - R - 40, cx, cy + R + 40)
    const sx = 1050, t = p.t; s += `<rect x="${sx}" y="${cy - R}" width="${t}" height="${2 * R}"/><rect class="h" x="${sx}" y="${cy - R}" width="${t}" height="${R - r}"/><rect class="h" x="${sx}" y="${cy + r}" width="${t}" height="${R - r}"/><line x1="${sx}" y1="${cy - r}" x2="${sx + t}" y2="${cy - r}"/><line x1="${sx}" y1="${cy + r}" x2="${sx + t}" y2="${cy + r}"/>` + cl(sx - 40, cy, sx + t + 40, cy)
    s += dimV(sx + t + 70, cy - R, cy + R, `Ø${R / 2}`) + dimV(sx - 60, cy - r, cy + r, `Ø${r / 2} H7`) + dimH(sx, sx + t, cy + R + 60, `${t / 4}`) + lead(cx + pcd * Math.cos(0.4), cy + pcd * Math.sin(0.4), cx + R + 30, cy + R - 10, `${p.n} - Ø${p.h / 2 * 1}`) + lead(cx - pcd * 0.7, cy - pcd * 0.72, cx - R - 150, cy - R - 20, `PCD ${pcd / 2}`)
    return s },
  shaft: (p) => { const y = 600, x0 = 260; let x = x0, s = ''; const segs = p.segs
    for (const [l, d] of segs) { s += `<rect x="${x}" y="${y - d}" width="${l}" height="${2 * d}"/>`; s += dimH(x, x + l, y + 190 , `${l / 4}`); s += dimV(x + l / 2, y - d, y + d, `Ø${d / 2}${d === p.fit ? ' h6' : ''}`); x += l }
    s += cl(x0 - 50, y, x + 50, y) + dimH(x0, x, y + 260, `${(x - x0) / 4}`)
    s += `<rect x="${x0 + segs[0][0] + 60}" y="${y - 12}" width="${p.key}" height="24" rx="12"/>` + lead(x0 + segs[0][0] + 80, y - 12, x0 + segs[0][0] + 120, y - 250, `鍵槽 ${p.key / 4}×6`) + lead(x0 + 4, y - segs[0][1], x0 - 30, y - 220, `C1`)
    return s },
  plate: (p) => { const x = 300, y = 330, w = p.w, h = p.h; let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${p.rx}"/>`
    for (const [hx, hy] of [[60, 60], [w - 60, 60], [60, h - 60], [w - 60, h - 60]]) s += `<circle cx="${x + hx}" cy="${y + hy}" r="${p.hole}"/>` + cl(x + hx - 30, y + hy, x + hx + 30, y + hy) + cl(x + hx, y + hy - 30, x + hx, y + hy + 30)
    s += `<rect x="${x + w / 2 - p.sw / 2}" y="${y + h / 2 - p.sh / 2}" width="${p.sw}" height="${p.sh}" rx="${p.sh / 2}"/>`
    s += dimH(x, x + w, y + h + 80, `${w / 4}`) + dimV(x - 80, y, y + h, `${h / 4}`) + dimH(x + 60, x + w - 60, y - 50, `${(w - 120) / 4} ±0.05`) + lead(x + w - 60, y + 60, x + w + 60, y - 20, `4 - Ø${p.hole / 2} 貫穿`) + lead(x + w / 2 + p.sw / 2, y + h / 2, x + w + 60, y + h / 2 + 60, `長孔 ${p.sw / 4}×${p.sh / 4}`)
    const sx = x + w + 330; s += `<rect x="${sx}" y="${y}" width="${p.t}" height="${h}"/>` + dimH(sx, sx + p.t, y + h + 80, `t=${p.t / 4}`)
    return s },
  bracket: (p) => { const x = 360, y = 880, a = p.a, b = p.b, t = p.t; let s = `<polygon points="${x},${y} ${x + a},${y} ${x + a},${y - t} ${x + t},${y - t} ${x + t},${y - b} ${x},${y - b}"/><polygon class="h" points="${x},${y} ${x + a},${y} ${x + a},${y - t} ${x + t},${y - t} ${x + t},${y - b} ${x},${y - b}"/>`
    s += `<line x1="${x + t}" y1="${y - t - p.g}" x2="${x + t + p.g}" y2="${y - t}"/>`
    s += dimH(x, x + a, y + 70, `${a / 4}`) + dimV(x - 70, y - b, y, `${b / 4}`) + dimH(x, x + t, y - b - 50, `${t / 4}`) + lead(x + t + p.g / 2, y - t - p.g / 2, x + t + 200, y - b + 60, `補強肋 t=${t / 8}`)
    const tx = 1000, ty = 420; s += `<rect x="${tx}" y="${ty}" width="${p.w}" height="${a}"/><circle cx="${tx + p.w * 0.25}" cy="${ty + a * 0.6}" r="${p.hole}"/><circle cx="${tx + p.w * 0.75}" cy="${ty + a * 0.6}" r="${p.hole}"/><line x1="${tx}" y1="${ty + t}" x2="${tx + p.w}" y2="${ty + t}"/>` + dimH(tx, tx + p.w, ty + a + 70, `${p.w / 4}`) + dimH(tx + p.w * 0.25, tx + p.w * 0.75, ty - 40, `${p.w / 8} ±0.1`) + lead(tx + p.w * 0.75, ty + a * 0.6, tx + p.w + 40, ty + a * 0.3, `2 - M${p.hole / 2}`)
    return s },
}
const sheet = (body, tb) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Helvetica, 'PingFang TC', sans-serif">
<defs><marker id="a" viewBox="0 0 12 8" refX="11" refY="4" markerWidth="12" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L12,4 L0,8 z" fill="#111"/></marker>
<pattern id="hp" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="14" stroke="#111" stroke-width="1"/></pattern>
<style>svg>rect,svg>circle,svg>polygon,svg>line,svg>polyline{fill:none;stroke:#111;stroke-width:2.6}.h{fill:url(#hp)!important;stroke:none!important}.c{stroke:#111!important;stroke-width:1!important;stroke-dasharray:22 5 4 5}.d line,.d polyline{stroke:#111;stroke-width:1.1;fill:none}.d text{font-size:21px;fill:#111}.tb text{fill:#111}.tb .k{font-size:11px}.tb .v{font-size:17px}.fr{stroke-width:1.4!important}</style></defs>
<rect x="0" y="0" width="${W}" height="${H}" style="fill:#fff;stroke:none"/>
<rect class="fr" x="86" y="44" width="1670" height="1186"/>
${[1, 2, 3, 4, 5, 6, 7, 8].map((n, i) => `<text x="${170 + i * 214}" y="38" font-size="14">${n}</text><text x="${170 + i * 214}" y="1250" font-size="14">${n}</text>`).join('')}
${['A', 'B', 'C', 'D', 'E', 'F'].map((n, i) => `<text x="68" y="${130 + i * 205}" font-size="14">${n}</text><text x="1762" y="${130 + i * 205}" font-size="14">${n}</text>`).join('')}
${body}
<g class="tb"><rect x="986" y="1030" width="770" height="200" style="fill:#fff;stroke:#111;stroke-width:1.4"/><line x1="1234" y1="1030" x2="1234" y2="1230" stroke="#111"/><line x1="1496" y1="1030" x2="1496" y2="1188" stroke="#111"/><line x1="986" y1="1072" x2="1756" y2="1072" stroke="#111"/><line x1="1234" y1="1114" x2="1756" y2="1114" stroke="#111"/><line x1="1234" y1="1188" x2="1756" y2="1188" stroke="#111"/><line x1="1088" y1="1030" x2="1088" y2="1072" stroke="#111"/>
<text class="k" x="991" y="1043">材質</text><text class="v" x="991" y="1063">${tb.mat}</text><text class="k" x="1096" y="1043">質量</text><text class="v" x="1096" y="1063">${tb.kg}</text>
<text class="k" x="1240" y="1043">設計</text><text class="v" x="1240" y="1063">CADASU DEMO</text><text class="k" x="1500" y="1043">圖號</text><text class="v" x="1500" y="1063">${tb.no}</text>
<text class="k" x="1240" y="1085">品名</text><text class="v" x="1240" y="1105">${tb.name}</text><text class="k" x="1500" y="1085">料號</text><text class="v" x="1500" y="1105">${tb.pn}</text>
<text class="k" x="1240" y="1127">表面處理</text><text class="v" x="1240" y="1152">${tb.fin}</text><text class="k" x="1500" y="1127">數量</text><text class="v" x="1500" y="1152">${tb.qty}</text>
<text class="k" x="1240" y="1201">比例</text><text class="v" x="1240" y="1221">1:1</text><text class="k" x="1500" y="1201">單位</text><text class="v" x="1500" y="1221">mm</text>
<text x="1020" y="1165" font-size="34" font-weight="700">CADASU</text><text x="1022" y="1190" font-size="12">DEMO DRAWING</text></g>
<text x="250" y="1010" font-size="26">未標示公差處依 IT7 標準公差</text><text x="250" y="1046" font-size="26">${tb.note}</text></svg>`
const DRAWINGS = [
  ['D-2041 法蘭盤', 'flange', { R: 250, r: 90, n: 6, h: 22, t: 72 }, { mat: 'S45C', kg: '2.84kg', no: 'D-2041', name: '法蘭盤', pn: 'FL-125-06', fin: '發黑處理', qty: 20, note: '銳角倒角 C0.5' }],
  ['D-2042 軸承座端蓋', 'flange', { R: 210, r: 120, n: 4, h: 18, t: 48 }, { mat: 'AL6061-T6', kg: '0.62kg', no: 'D-2042', name: '軸承座端蓋', pn: 'BC-105-04', fin: '陽極處理（黑）', qty: 40, note: '內孔表面粗糙度 Ra1.6' }],
  ['S-1187 傳動軸', 'shaft', { segs: [[220, 70], [360, 100], [180, 130], [300, 100], [160, 60]], fit: 100, key: 160 }, { mat: 'SCM440', kg: '3.12kg', no: 'S-1187', name: '傳動軸', pn: 'SH-050-305', fin: '調質 HRC28-32', qty: 12, note: '兩端中心孔 A2.5' }],
  ['S-1190 導桿', 'shaft', { segs: [[160, 50], [620, 80], [260, 110], [180, 50]], fit: 80, key: 120 }, { mat: 'SUJ2', kg: '1.48kg', no: 'S-1190', name: '導桿', pn: 'GR-040-305', fin: '硬鉻電鍍', qty: 30, note: '真直度 0.02 以內' }],
  ['P-0733 固定底板', 'plate', { w: 640, h: 440, rx: 24, hole: 22, sw: 240, sh: 56, t: 48 }, { mat: 'A5052', kg: '1.21kg', no: 'P-0733', name: '固定底板', pn: 'BP-160-110', fin: '陽極處理（本色）', qty: 16, note: '平面度 0.05 以內' }],
  ['P-0741 滑台蓋板', 'plate', { w: 720, h: 360, rx: 8, hole: 16, sw: 320, sh: 40, t: 32 }, { mat: 'SUS304', kg: '0.94kg', no: 'P-0741', name: '滑台蓋板', pn: 'CP-180-090', fin: '髮絲紋', qty: 24, note: '去毛邊、不得有刮痕' }],
  ['B-0312 L 型支架', 'bracket', { a: 420, b: 520, t: 60, g: 150, w: 480, hole: 20 }, { mat: 'SS400', kg: '1.86kg', no: 'B-0312', name: 'L 型支架', pn: 'LB-105-130', fin: '粉體烤漆（黑）', qty: 50, note: '焊道需研磨平整' }],
  ['B-0318 感測器固定座', 'bracket', { a: 300, b: 380, t: 40, g: 100, w: 360, hole: 12 }, { mat: 'AL6061-T6', kg: '0.33kg', no: 'B-0318', name: '感測器固定座', pn: 'SB-075-095', fin: '陽極處理（黑）', qty: 60, note: '孔位公差 ±0.05' }],
]

async function generateDrawings() {
  const dir = join(RAW, 'drawings')
  mkdirSync(dir, { recursive: true })
  if (DRAWINGS.every(([, , , tb]) => existsSync(join(dir, `${tb.no}.pdf`))) && Object.keys(FIX).every((no) => existsSync(join(dir, `${no}.pdf`)))) return
  const b = await chromium.launch()
  const pg = await b.newPage({ viewport: { width: W, height: H } })
  for (const [, kind, p, tb] of DRAWINGS) {
    await pg.setContent(`<body style="margin:0">${sheet(parts[kind](p), tb)}</body>`)
    await pg.screenshot({ path: join(dir, `${tb.no}.png`) })
    await pg.pdf({ path: join(dir, `${tb.no}.pdf`), width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' })
  }
  // repo 內的 2 張測試圖是 PNG，包成單頁 PDF（產品的預覽走 pdf.js）
  for (const [no, src] of Object.entries(FIX)) {
    await pg.setContent(`<body style="margin:0"><img style="display:block;width:${W}px;height:${H}px" src="data:image/png;base64,${readFileSync(src).toString('base64')}"></body>`)
    await pg.pdf({ path: join(dir, `${no}.pdf`), width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' })
  }
  await b.close()
}

// ───────────────────────── renderer dev server ─────────────────────────
async function startRenderer() {
  mkdirSync(RAW, { recursive: true })
  const cfg = join(RAW, 'vite.config.mjs')
  writeFileSync(cfg, `import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
const ROOT = process.env.KAME_ROOT
export default defineConfig({
  root: resolve(ROOT, 'src/renderer'),
  cacheDir: resolve(ROOT, '.mw2-vite-cache'),
  worker: { format: 'es' },
  plugins: [react()],
  resolve: { alias: { '@': resolve(ROOT, 'src/renderer/src') } },
  server: { port: ${PORT}, strictPort: true, host: '127.0.0.1' },
})
`)
  const up = async () => { try { return (await fetch(APP)).ok } catch { return false } }
  if (await up()) return null // 已經有人起了（重跑時），不重複起、也不負責關
  const child = spawn(join(KAME, 'node_modules/.bin/vite'), ['--config', cfg], { cwd: KAME, env: { ...process.env, KAME_ROOT: KAME }, stdio: 'ignore' })
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500))
  if (!(await up())) { child.kill(); throw new Error('renderer vite 起不來') }
  return child
}

// ───────────────────────── 擷取 ─────────────────────────
const HIDE = () => {
  let best = null
  for (const el of document.querySelectorAll('body *')) {
    if (/本地.*v3\.0\.0/.test(el.textContent || '') && (el.textContent || '').length < 30) best = el // 最深的那一層
  }
  if (best) (best.parentElement && best.parentElement.textContent === best.textContent ? best.parentElement : best).style.visibility = 'hidden'
}
async function prep(page, context) {
  await context.clock.install({ time: new Date(T0 * 1000) })
  await installMocks(page)
}
async function go(page, hash, waitText) {
  await page.goto(APP + hash)
  await page.getByText(waitText).first().waitFor({ timeout: 30000 })
  await page.waitForTimeout(1500)
  await page.evaluate(HIDE)
}

const only = process.argv[2]
const want = (k) => !only || only === k
const vite = await startRenderer()
try {
  await generateDrawings()
  const { browser, context, page } = await openPage({ kind: 'desktop', colorScheme: 'light' })
  await prep(page, context)

  if (want('shots')) {
    // 01 對話主畫面：問一句 → AI 回答（表格＋來源）＋右側開啟工程圖預覽
    await go(page, '#/main', '找到了')
    await page.getByRole('button', { name: 'D-2041 法蘭盤.pdf' }).first().click()
    await page.getByText(/第 1/).first().waitFor({ timeout: 20000 })
    await page.waitForTimeout(2500)
    await page.evaluate(HIDE)
    await shot(page, SLUG, 1, 'chat-drawing', { kind: 'desktop' })

    // 02 檔案管理：工程圖縮圖牆＋側邊預覽
    await go(page, '#/drawings', 'P-581 對刀座墊塊.pdf')
    await page.getByText('P-581 對刀座墊塊.pdf').first().click()
    await page.waitForTimeout(3500)
    await page.evaluate(HIDE)
    await shot(page, SLUG, 2, 'drawing-library', { kind: 'desktop' })

    // 03 報價專案列表
    await go(page, '#/projects/quote', 'Q-2611-018')
    await shot(page, SLUG, 3, 'quote-list', { kind: 'desktop' })

    // 04 報價專案明細（AI 從來信整理出的品項）
    await go(page, `#/projects/${PROJECTS[0].uuid}`, 'FL-125-06')
    await shot(page, SLUG, 4, 'quote-detail', { kind: 'desktop' })
  }
  await finish(browser)

  if (want('video')) {
    // 05 錄影：在檔案管理搜尋「法蘭」→ 點開圖面預覽 → 關閉、清空（頭尾畫面接近，可循環）
    await record({}, SLUG, 5, 'flow-find-drawing', async (p) => {
      const box = p.getByPlaceholder(/搜尋檔名/)
      await p.waitForTimeout(700)
      await box.click()
      await box.pressSequentially('法蘭', { delay: 260 })
      await p.waitForTimeout(1500)
      await p.getByText('D-2041 法蘭盤.pdf').first().click()
      await p.waitForTimeout(3600)
      await p.keyboard.press('Escape')
      await box.fill('')
      await p.waitForTimeout(1600)
    }, {
      colorScheme: 'light', maxSeconds: 10,
      prepare: async (p) => {
        await p.context().clock.install({ time: new Date(T0 * 1000) })
        await installMocks(p)
        await p.goto(APP + '#/drawings')
        await p.getByText('P-581 對刀座墊塊.pdf').first().waitFor({ timeout: 30000 })
        await p.waitForTimeout(1500)
        await p.evaluate(HIDE)
      },
    })
  }
} finally {
  if (vite) vite.kill()
}
