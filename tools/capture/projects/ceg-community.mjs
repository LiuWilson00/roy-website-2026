/**
 * 全社區（ceg-community）素材擷取。
 *
 * 產品＝住戶端 mobile-first Web（Next.js 16），正式環境包在 Expo WebView 殼裡 → 全部用 phone 尺寸截。
 * 管理後台不在這個 repo（別的團隊成員的 repo），所以沒有後台畫面。
 *
 * 怎麼起服務（只在副本裡做，不動原 repo）：
 *   git clone --local ~/CEG-Community/CEG-web  <座位>/worktrees/_sources/CEG-web && cd 進去
 *   git remote set-url origin git@github.com:BearDBT/CEG-web.git && git pull --ff-only   # 擷取版本 67dace6（2026-11-28）
 *   npm ci --ignore-scripts
 *   寫 .env.local（重點：API 前綴指到「不存在的同源路徑」，絕不會打到正式後端）：
 *     NEXT_PUBLIC_REAL_API_URL=/mockapi
 *     NEXT_PUBLIC_API_BASE_URL=/mockapi
 *     NEXT_PUBLIC_DIRECT_API_URL=
 *     NEXT_PUBLIC_API_MOCKING=false
 *     NEXT_PUBLIC_INTERCOM_SIGNALING=ws
 *     NEXT_PUBLIC_INTERCOM_WS_URL=ws://127.0.0.1:4498
 *   npx next dev -p 4400
 *   cd tools/capture && node projects/ceg-community.mjs        # 做完記得關 dev server
 *
 * Mock／假資料：
 *   - 沒有登入任何帳號：localStorage 塞假 token＋user 快照，/auth/me 由 page.route 回假住戶。
 *   - 所有 /mockapi/** 由本檔 page.route 回假資料（形狀照 src/lib/api/* 的真實後端 envelope）；
 *     沒列到的路徑回空清單；localhost 以外的請求一律 abort。
 *   - 社區「青禾苑」、住戶「林雅婷」、戶號、包裹、帳單、公告全部虛構。
 *   - 介面只有淺色主題（產品沒有深色）。
 */
import { chromium } from 'playwright'
import { rmSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { openPage, shot, finish, toMp4, RAW_ROOT, MEDIA_ROOT } from '../lib.mjs'

const SLUG = 'ceg-community'
const BASE = process.env.CEG_BASE || 'http://localhost:4400'
const ONLY = process.argv[2] // 'shots' | 'video' | undefined

const household = { building: 'A', floor: '12', unit: '3', display: 'A棟 12樓之3' }
const user = {
  id: 1024, account: null, phone: '0900000000', name: '林雅婷', role: 'resident',
  activation_state: 'active', community_id: 1, community_name: '青禾苑',
  community_address: '示範市青禾路 1 號', unit_id: 123, unit_number: 'A棟 12樓之3',
  resident_type: 'owner', current_membership_id: 1, household,
  memberships: [{ membership_id: 1, role: 'resident', status: 'active', community_id: 1, community_name: '青禾苑',
    community_address: '示範市青禾路 1 號', unit_id: 123, unit_number: 'A棟 12樓之3', resident_type: 'owner', household, is_current: true }],
  intercom: null, avatar_url: null, permissions: [], is_notification_enabled: true,
  last_login_at: '2026-11-27T08:10:00+08:00', activated_at: '2026-06-01T10:00:00+08:00', created_at: '2026-06-01T10:00:00+08:00',
}

const tag = (id, name, color) => ({ id, name, color })
const T = { general: tag(1, '一般通知', '#3B82F6'), urgent: tag(2, '停水停電', '#EF4444'), event: tag(3, '活動公告', '#F59E0B'), meeting: tag(4, '會議記錄', '#10B981') }
const bulletin = (id, title, summary, tags, date, extra = {}) => ({
  id, title, summary, tags, importance: 'normal', start_date: date, end_date: '2026-12-31', is_pinned: false,
  has_attachments: false, published_at: `${date}T09:30:00+08:00`, ...extra, // 真實後端 list 不回 published_by
})
const bulletins = [
  bulletin(41, '12/05（六）水塔清洗暫停供水通知', '當日 09:00–15:00 全棟暫停供水，請住戶提前儲水備用，造成不便敬請見諒。', [T.urgent], '2026-11-27', { is_pinned: true, importance: 'important', has_attachments: true }),
  bulletin(40, '歲末聯歡晚會開放報名', '12/20 晚間於一樓交誼廳舉辦，備有餐點與摸彩，每戶最多四位，額滿為止。', [T.event], '2026-11-25'),
  bulletin(39, '11 月份區分所有權人會議記錄', '本次會議通過電梯汰換案與明年度預算，完整記錄請見附件。', [T.meeting], '2026-11-21', { has_attachments: true }),
  bulletin(38, '地下停車場地坪整修時程', 'B2 車道將於 12/08–12/12 分區施工，施工期間請依現場人員指示改道。', [T.general], '2026-11-18'),
  bulletin(37, '健身房新增兩台跑步機', '新設備已安裝完成並開放預約使用，使用前請先閱讀安全須知。', [T.general], '2026-11-14'),
  bulletin(36, '冬季消防安全檢查', '消防設備廠商將於 12/02 進行逐戶偵煙器檢測，請留意到府時段。', [T.general], '2026-11-10'),
]

const ev = (value, name) => ({ value, name })
const parcel = (id, no, types, company, loc, arrived, extra = {}) => ({
  id, parcel_no: no, types, delivery_company: company, recipient: '林雅婷', current_recipient: '林雅婷', quantity: 1,
  storage_location: loc, status: ev('pending_pickup', '待領取'), is_new: false, arrived_at: arrived, picked_up_at: null, ...extra,
})
const C = { tcat: ev('tcat', '黑貓宅急便'), post: ev('chunghwa_post', '中華郵政'), hct: ev('hct', '新竹物流'), sf: ev('sf_express', '順豐速運') }
const L = { office: ev('management_office', '管理室'), fridge: ev('refrigerator', '冷藏櫃'), freezer: ev('freezer', '冷凍櫃') }
const P = { general: ev('general', '一般'), cold: ev('refrigerated', '冷藏'), frozen: ev('frozen', '冷凍'), large: ev('large', '大型'), reg: ev('registered', '掛號'), fragile: ev('fragile', '易碎') }
const parcelsPending = [
  parcel(5012, 'P20261128-0012', [P.cold], C.tcat, L.fridge, '2026-11-28T14:20:00+08:00', { is_new: true }),
  parcel(5009, 'P20261127-0031', [P.general], C.hct, L.office, '2026-11-27T17:45:00+08:00', { quantity: 2, is_new: true }),
  parcel(5004, 'P20261126-0008', [P.reg], C.post, L.office, '2026-11-26T11:05:00+08:00'),
  parcel(4998, 'P20261125-0019', [P.large, P.fragile], C.sf, L.office, '2026-11-25T16:30:00+08:00'),
]
const parcelsDone = [
  parcel(4971, 'P20261120-0004', [P.general], C.tcat, L.office, '2026-11-20T10:12:00+08:00', { status: ev('picked_up', '已領取'), picked_up_at: '2026-11-20T19:40:00+08:00' }),
  parcel(4950, 'P20261117-0022', [P.frozen], C.tcat, L.freezer, '2026-11-17T13:02:00+08:00', { status: ev('picked_up', '已領取'), picked_up_at: '2026-11-17T18:15:00+08:00' }),
  parcel(4933, 'P20261112-0015', [P.general], C.hct, L.office, '2026-11-12T15:48:00+08:00', { status: ev('picked_up', '已領取'), picked_up_at: '2026-11-13T08:05:00+08:00' }),
]

const fee = (pid, name, deadline, due, status, paid = 0) => ({ periodId: pid, periodItemId: pid * 10 + 1, periodName: name, paymentDeadline: deadline, amountDue: due, amountPaid: paid, status })
const fees = [
  fee(12, '2026 年 12 月管理費', '2026-12-10', 3680, 'unpaid'),
  fee(11, '2026 年 11 月管理費', '2026-11-10', 3680, 'completed', 3680),
  fee(10, '2026 年 10 月管理費', '2026-10-10', 3680, 'completed', 3680),
  fee(9, '2026 年 9 月管理費', '2026-09-10', 3680, 'completed', 3680),
  fee(8, '2026 年 8 月管理費', '2026-08-10', 3920, 'completed', 3920),
]
const feeDetail = (f) => ({
  ...f, householdNumber: 'A棟 12樓之3',
  paymentAccount: { bankCode: '000', bankName: '示範商業銀行', bankBranchName: '青禾分行', accountNumber: '0000-1234-567890', accountName: '青禾苑管理委員會' },
  last5Digits: f.status === 'completed' ? '67890' : null,
  transferred_at: f.status === 'completed' ? `${f.paymentDeadline}T10:00:00+08:00` : null,
  reported_at: f.status === 'completed' ? `${f.paymentDeadline}T10:05:00+08:00` : null,
  reconciled_at: f.status === 'completed' ? `${f.paymentDeadline}T15:00:00+08:00` : null,
  note: null,
  feeItems: [{ id: 1, name: '管理費', amount: 2880 }, { id: 2, name: '汽車位清潔費', amount: 500 }, { id: 3, name: '公共水電分攤', amount: f.amountDue - 3380 }],
})

const facility = (id, name, hours, status = 'open', bookableNow = true) => ({ id, name, imageUrl: null, operatingHours: hours, status, bookableNow })
const facilities = [
  facility(1, '健身房', '06:00–22:00'), facility(2, '多功能交誼廳', '09:00–21:00'), facility(3, 'KTV 視聽室', '10:00–22:00'),
  facility(4, '兒童遊戲室', '09:00–18:00'), facility(5, '頂樓空中花園 BBQ 區', '11:00–21:00', 'maintenance', false), facility(6, '閱覽室', '08:00–22:00'),
]
const bookings = [
  { id: 801, facilityName: '健身房', booker: '林雅婷', pointsCost: 2, date: '2026-11-30', startTime: '19:00', endTime: '20:00', status: 'booked' },
  { id: 795, facilityName: 'KTV 視聽室', booker: '林雅婷', pointsCost: 6, date: '2026-11-22', startTime: '14:00', endTime: '16:00', status: 'completed' },
]

const noti = (id, type, title, body, at, is_read = false) => ({ id, type, title, body, is_read, resource: null, action: { kind: 'none', target: null, params: {} }, created_at: at })
const notifications = [
  noti(9105, 'parcel', '包裹到件通知', '您有一件黑貓宅急便冷藏包裹已送達，請至管理室冷藏櫃領取。', '2026-11-28T14:21:00+08:00'),
  noti(9101, 'bulletin', '新公告：水塔清洗暫停供水', '12/05（六）09:00–15:00 全棟暫停供水，請提前儲水。', '2026-11-27T09:31:00+08:00'),
  noti(9093, 'fee_reminder', '管理費繳費提醒', '2026 年 12 月管理費 NT$3,680 已出帳，繳費期限 12/10。', '2026-11-26T09:00:00+08:00'),
  noti(9080, 'facility_booking', '公設預約成功', '健身房 11/30 19:00–20:00 預約成功，已扣 2 點。', '2026-11-25T20:12:00+08:00', true),
  noti(9071, 'repair_update', '報修進度更新', '「B2 車道感應燈不亮」已派工，廠商預計 11/26 到場。', '2026-11-24T16:40:00+08:00', true),
  noti(9060, 'visitor_arrival', '訪客到訪通知', '您預約的訪客已於 18:32 抵達大廳。', '2026-11-22T18:32:00+08:00', true),
]

const ok = (data) => ({ status: 200, json: { success: true, data, error: null } })
const page1 = (n, per = 20) => ({ page: 1, per_page: per, total: n, total_pages: 1 })

function respond(method, path, q) {
  if (path === '/auth/me') return ok(user)
  if (path === '/app/bulletins') {
    const per = Number(q.get('per_page') || 20)
    const tags = Object.values(T).map((t) => ({ ...t, bulletin_count: bulletins.filter((b) => b.tags.some((x) => x.id === t.id)).length }))
    return ok({ pinned: bulletins.filter((b) => b.is_pinned), tags, items: bulletins.slice(0, per), pagination: page1(bulletins.length, per) })
  }
  if (path === '/app/parcels') {
    const list = q.get('status') === 'pending_pickup' ? parcelsPending : q.get('status') ? parcelsDone : [...parcelsPending, ...parcelsDone]
    return ok({ parcels: list, pagination: page1(list.length), counts: { pending_pickup: parcelsPending.length, picked_up: parcelsDone.length } })
  }
  if (path === '/app/fees') {
    const s = q.get('status')
    const list = s === 'unpaid' ? fees.filter((f) => f.status === 'unpaid') : s === 'paid' ? fees.filter((f) => f.status !== 'unpaid') : fees
    return ok({ fees: list, page: 1, perPage: 50, total: list.length, totalPages: 1 })
  }
  let m
  if ((m = path.match(/^\/app\/fees\/items\/(\d+)$/))) return ok(feeDetail(fees.find((f) => f.periodItemId === Number(m[1])) || fees[0]))
  if (path === '/app/facilities') return ok({ items: facilities })
  if (path === '/app/facilities/points-summary') return ok({ monthlyLimit: 30, usedPoints: 8, remainingPoints: 22 })
  if (path === '/app/bookings') return ok({ items: bookings, data: bookings, pagination: page1(bookings.length) })
  if (path === '/app/notifications') {
    return ok({ data: notifications, meta: { unread_count: notifications.filter((n) => !n.is_read).length }, pagination: page1(notifications.length) })
  }
  if (method !== 'GET') return ok({})
  console.warn('[unmocked]', method, path + (q.toString() ? '?' + q : ''))
  return ok({ items: [], data: [], pagination: page1(0) })
}

async function wire(context) {
  await context.addInitScript((u) => {
    localStorage.setItem('ceg_access_token', 'demo-token')
    localStorage.setItem('ceg_refresh_token', 'demo-refresh')
    localStorage.setItem('ceg_user_snapshot', JSON.stringify(u))
  }, user)
  await context.route((u) => !u.href.startsWith(BASE), (r) => r.abort())
  await context.route('**/mockapi/**', (r) => {
    const u = new URL(r.request().url())
    r.fulfill(respond(r.request().method(), u.pathname.replace(/^\/mockapi/, ''), u.searchParams))
  })
}
// Next dev 指示器、toast 不入鏡
const HIDE = 'nextjs-portal,[data-nextjs-toast],[data-next-badge-root]{display:none!important}'
async function go(page, path) {
  await page.goto(BASE + path, { waitUntil: 'networkidle' })
  await page.addStyleTag({ content: HIDE })
  await page.waitForTimeout(900)
}

if (ONLY !== 'video') {
  const { browser, context, page } = await openPage({ kind: 'phone', colorScheme: 'light' })
  await wire(context)
  const P1 = { kind: 'phone' }
  await go(page, '/')
  await page.getByText('今日不再提醒').click().catch(() => {}) // 繳費提醒浮層會蓋住公告，先收掉
  await shot(page, SLUG, 1, 'home', P1)
  await go(page, '/community'); await shot(page, SLUG, 2, 'community-hub', P1)
  await go(page, '/features/parcels'); await shot(page, SLUG, 3, 'parcels', P1)
  await go(page, '/features/fees')
  await page.getByText('全部', { exact: true }).click(); await shot(page, SLUG, 4, 'fees', P1)
  await go(page, '/community/announcements'); await shot(page, SLUG, 5, 'announcements', P1)
  await go(page, '/notifications'); await shot(page, SLUG, 6, 'notifications', P1)
  await finish(browser)
}

if (ONLY !== 'shots') {
  // 錄影：app 是直式，直接拉成 1600 寬會變形。改成四個 390×1000 的手機畫面並排（中間約 13px 深色間隔＝1600×1000），
  // 各跑一條住戶流程（首頁→包裹／社區→公告／繳費分頁／通知中心），頭尾都回到起點畫面，可循環。
  const PANE = { width: 390, height: 1000 }
  const SECONDS = 10
  const pause = (page, ms) => page.waitForTimeout(ms)
  const panes = [
    { start: '/', prepare: (page) => page.getByText('今日不再提醒').click().catch(() => {}),
      act: async (page) => {
        await pause(page, 1800)
        await page.getByText('我的包裹').first().click(); await pause(page, 2600)
        await page.getByText('已領取', { exact: true }).click(); await pause(page, 2400)
        await page.goBack(); await pause(page, 3600)
      } },
    { start: '/community',
      act: async (page) => {
        await pause(page, 2800)
        await page.getByLabel('社區公告').click(); await pause(page, 2000)
        await page.mouse.move(195, 700); await page.mouse.wheel(0, 420); await pause(page, 2200)
        await page.goBack(); await pause(page, 3400)
      } },
    { start: '/features/fees',
      act: async (page) => {
        await pause(page, 2200)
        await page.getByText('全部', { exact: true }).click(); await pause(page, 2600)
        await page.getByText('已繳', { exact: true }).click(); await pause(page, 2200)
        await page.getByText('未繳', { exact: true }).click(); await pause(page, 3400)
      } },
    { start: '/notifications',
      act: async (page) => {
        await pause(page, 3400)
        await page.mouse.move(195, 600); await page.mouse.wheel(0, 300); await pause(page, 2600)
        await page.mouse.wheel(0, -300); await pause(page, 4400)
      } },
  ]
  const clips = []
  for (const [i, pane] of panes.entries()) {
    const dir = join(RAW_ROOT, SLUG, `video-pane-${i}`)
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
    const browser = await chromium.launch()
    const context = await browser.newContext({
      viewport: PANE, deviceScaleFactor: 1, colorScheme: 'light', locale: 'zh-TW', timezoneId: 'Asia/Taipei',
      isMobile: true, hasTouch: false, recordVideo: { dir, size: PANE },
    })
    await wire(context)
    const page = await context.newPage()
    const t0 = Date.now()
    await go(page, pane.start)
    if (pane.prepare) { await pane.prepare(page); await pause(page, 500) }
    const lead = (Date.now() - t0) / 1000
    await pane.act(page)
    await context.close(); await browser.close()
    const webm = join(dir, readdirSync(dir).find((f) => f.endsWith('.webm')))
    clips.push({ webm, lead })
  }
  const raw = join(RAW_ROOT, SLUG, '07-flow-tour.raw.mp4')
  const inputs = clips.flatMap((c) => ['-ss', String(c.lead), '-t', String(SECONDS), '-i', c.webm])
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex',
    '[0:v]fps=30,pad=403:1000:0:0:color=0x0A0E1A[a];[1:v]fps=30,pad=403:1000:0:0:color=0x0A0E1A[b];[2:v]fps=30,pad=404:1000:0:0:color=0x0A0E1A[c];[3:v]fps=30[d];[a][b][c][d]hstack=inputs=4[v]',
    '-map', '[v]', '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', '-an', raw])
  const res = toMp4(raw, join(MEDIA_ROOT, SLUG, '07-flow-tour.mp4'), { t: SECONDS })
  console.log('[record]', res)
}
