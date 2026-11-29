#!/usr/bin/env node
/**
 * 上流物業 UpperClass（slug: shangliu）素材擷取。
 *
 * ── 怎麼把服務起起來（都在副本裡做，不動 ~/UpperClass 原 repo）─────────────────
 *   S=/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources
 *   git clone --local ~/UpperClass/upperclass-web   $S/upperclass-web     # 0bba710（2026-08-18）
 *   git clone --local ~/UpperClass/upperclass-admin $S/upperclass-admin   # 5abcc0e（2026-08-11）
 *   (cd $S/upperclass-web && pnpm install --frozen-lockfile)
 *   (cd $S/upperclass-admin && pnpm install --frozen-lockfile)
 *   mkdir -p $S/_raw/shangliu/static/seed/properties
 *   cp ~/UpperClass/upperclass-api/public/seed/properties/*.jpg $S/_raw/shangliu/static/seed/properties/
 *
 *   # 前台（4500）：production build，才不會有 Next dev 指示器與「資料:混合」開發徽章
 *   cd $S/upperclass-web
 *   export NEXT_PUBLIC_DEMO=1 NEXT_PUBLIC_API_BASE_URL=http://localhost:4590/v1 \
 *          NEXT_PUBLIC_API_IMAGE_HOST=http://localhost:4590 NEXT_PUBLIC_SITE_URL=http://localhost:4500
 *   npx next build && npx next start -p 4500 &
 *
 *   # 後台（4501）：API base 指到沒人聽的 4591，全部由本腳本的 page.route 回假資料
 *   cd $S/upperclass-admin
 *   NEXT_PUBLIC_API_BASE_URL=http://localhost:4591/v1 npx next build
 *   NEXT_PUBLIC_API_BASE_URL=http://localhost:4591/v1 npx next start -p 4501 &
 *
 *   node tools/capture/projects/shangliu.mjs            # 全部；或帶 id：home listing detail admin landlord payments video
 *   做完：kill $(lsof -tiTCP:4500 -sTCP:LISTEN) $(lsof -tiTCP:4501 -sTCP:LISTEN)
 *
 * ── mock／假資料 ───────────────────────────────────────────────────────────────
 *   - 完全沒連正式後端、沒起 Java API／DB。
 *   - 公開端點（物件搜尋／詳情／精選）：本腳本啟動 shangliu-mock-api.mjs（4590），
 *     資料改寫自 upperclass-api/prisma/seed.ts 的開發 seed（虛構物件、地址、租金），照片是 seed 圖。
 *   - 登入後（租客／房東 app 畫面、下訂精靈）：upperclass-web 內建的 demo fixture
 *     （NEXT_PUBLIC_DEMO=1 → src/lib/api/mocks/），session 由 addInitScript 寫進 localStorage。
 *   - 後台：page.route 攔 http://localhost:4591/** 回下面 ADMIN 的假資料。
 *   - 截圖前 polish()：把 fixture 的「範例物件／範例房東／範例路」等字樣換成像真的假名；
 *     人名、電話、地址、金額全部虛構。
 *   - 物件詳情頁會載 Google Maps embed（座標是 seed 的假座標）——已用 route 擋掉外部請求。
 */
import { openPage, shot, record, finish } from '../lib.mjs'
import { startMockApi } from './shangliu-mock-api.mjs'

const SLUG = 'shangliu'
const WEB = 'http://localhost:4500'
const ADMIN = 'http://localhost:4501'
const only = process.argv.slice(2)
const want = (id) => only.length === 0 || only.includes(id)

// ───────── 前台 session（demo fixture 的假登入；refresh 也被 fixture 攔下）─────────
const WEB_SESSION = JSON.stringify({
  state: {
    refreshToken: 'demo-refresh-token',
    user: { id: 'UM-2026-000001', userId: 'UM-2026-000001', name: '陳家豪', phone: '0912345678', email: 'jiahao.chen@example.com' },
    roles: ['resident', 'landlord'],
  },
  version: 0,
})
const ADMIN_SESSION = JSON.stringify({
  state: { refreshToken: 'demo-admin-refresh', user: { id: 'AD-0001', name: '營運管理員', email: 'ops@example.com' }, roles: ['admin'] },
  version: 0,
})

async function prep(context) {
  await context.addInitScript(([web, admin]) => {
    if (location.port === '4500') localStorage.setItem('uc.session', web)
    if (location.port === '4501') localStorage.setItem('uca.session', admin)
  }, [WEB_SESSION, ADMIN_SESSION])
  // 只准打本機；外部（Google Maps embed 等）一律擋掉
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (r) => r.abort())
}

// ───────── 把 fixture 的示範字樣換成像真的假資料（文字節點＋input 值）─────────
const REPLACE = [
  ['範例物件 · ', ''], ['範例物件・', ''], ['範例物件 ・ ', ''], ['【範例物件 · ', '【'],
  ['範例代管公司', '安居代管'], ['範例房東', '林雅婷'], ['範例房客', '王柏翰'],
  ['範例租客二', '張語彤'], ['範例租客三', '吳承恩'], ['範例租客', '王柏翰'],
  ['示範房東', '林雅婷'],
  ['台北市內湖區範例路 1 號', '台北市內湖區瑞光路 188 號 6F'],
  ['0900000000', '0912345678'], ['0900000001', '0928765432'],
  ['demo@upperclass.com.tw', 'jiahao.chen@example.com'],
  ['family', '家人'],
]
async function polish(page) {
  await page.evaluate((pairs) => {
    const fix = (s) => pairs.reduce((acc, [a, b]) => acc.split(a).join(b), s)
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const v = fix(n.nodeValue)
      if (v !== n.nodeValue) n.nodeValue = v
    }
    document.querySelectorAll('input').forEach((el) => {
      const v = fix(el.value)
      if (v !== el.value) el.value = v
    })
  }, REPLACE)
}
const settle = async (page, ms = 1200) => {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(ms)
}

// ───────── 後台假資料 ─────────
const months = ['2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']
const dailyTrend = [18, 22, 31, 26, 29, 35, 41, 52, 47, 38, 44, 49]
const monthlyTrend = [6, 8, 7, 11, 9, 12, 14, 17, 13, 15, 18, 16]
const novPoints = [38, 42, 61, 74, 55, 36, 40, 44, 58, 83, 91, 62, 41, 39, 47, 66, 88, 95, 71, 43, 45, 52, 69, 97, 104, 78, 49, 51, 57]
  .map((k, i) => ({ date: `2026-11-${String(i + 1).padStart(2, '0')}`, amount: k * 1000 }))
function adminData(path, q) {
  if (path === '/admin/auth/refresh') return { accessToken: 'demo.admin.token', refreshToken: 'demo-admin-refresh' }
  if (path === '/admin/dashboard/platform-stats') {
    return {
      properties: { total: 1286, newThisMonth: 47 },
      orders: {
        total: 3912, newThisMonth: { daily: 49, monthly: 16, total: 65 },
        trend: months.map((date, i) => ({ date, daily: dailyTrend[i], monthly: monthlyTrend[i] })),
      },
      members: { total: 8452, newThisMonth: 213 },
      agencies: { total: 24, newThisMonth: 2, agentTotal: 137, agentNewThisMonth: 9 },
    }
  }
  if (path === '/admin/dashboard/pending-properties') {
    return { propertyReview: { total: 1342, pending: 18, approved: 1286, rejected: 38 }, propertyAuthorization: { active: 412, pending: 7 } }
  }
  if (path === '/admin/dashboard/daily-rent-revenue') {
    return { startDate: '2026-11-01', endDate: '2026-11-29', totalAmount: novPoints.reduce((s, p) => s + p.amount, 0), points: novPoints }
  }
  if (path === '/admin/dashboard/monthly-rent-revenue') {
    return { startDate: '2026-11-01', endDate: '2026-11-29', dueAmount: 6840000, collected: { total: 5814000, orderAmount: 1296000, billAmount: 4518000 }, collectedRate: 85 }
  }
  return { items: [], pagination: { page: 1, perPage: 20, total: 0, totalPages: 0 } }
}
async function mockAdmin(context) {
  await context.route('http://localhost:4591/**', (route) => {
    const url = new URL(route.request().url())
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const path = url.pathname.replace(/^\/v1/, '')
    return route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ success: true, data: adminData(path, url.searchParams) }) })
  })
}

// ───────── 開始 ─────────
const api = await startMockApi(undefined, { quiet: false })
try {
  // 桌面：前台公開頁＋後台
  if (['home', 'listing', 'detail', 'admin'].some(want)) {
    const { browser, context, page } = await openPage({ kind: 'web', colorScheme: 'light' })
    await prep(context)
    await mockAdmin(context)

    if (want('home')) {
      await page.goto(`${WEB}/`)
      await settle(page)
      await shot(page, SLUG, 1, 'home')
    }
    if (want('listing')) {
      await page.goto(`${WEB}/properties?leaseType=monthly`)
      await settle(page)
      await page.evaluate(() => window.scrollTo(0, 470))
      await settle(page, 1500)
      await shot(page, SLUG, 2, 'listing')
    }
    if (want('detail')) {
      await page.goto(`${WEB}/properties/P000007?checkIn=2026-12-15&checkOut=2027-12-14`)
      await settle(page)
      await page.evaluate(() => window.scrollTo(0, 215))
      await settle(page, 1500)
      await shot(page, SLUG, 3, 'detail')
    }
    if (want('admin')) {
      await page.goto(`${ADMIN}/overview`)
      await settle(page, 2500)
      // 訂單趨勢圖的 Y 軸兩位數刻度會被 svg 邊界裁掉（產品本身的小瑕疵）→ 截圖時放開 overflow
      await page.addStyleTag({ content: '.recharts-surface, .recharts-wrapper { overflow: visible !important; }' })
      await page.waitForTimeout(300)
      await shot(page, SLUG, 4, 'admin-overview')
    }
    await finish(browser)
  }

  // 手機：房東／租客 app（同一個 Next 站，手機寬度就是 app UI）
  if (['landlord', 'payments'].some(want)) {
    const { browser, context, page } = await openPage({ kind: 'phone', colorScheme: 'light' })
    await prep(context)
    if (want('landlord')) {
      await page.goto(`${WEB}/landlord/dashboard`)
      await settle(page, 2500)
      await polish(page)
      await shot(page, SLUG, 5, 'landlord-dashboard', { kind: 'phone' })
    }
    if (want('payments')) {
      await page.goto(`${WEB}/payments`)
      await settle(page, 2000)
      await polish(page)
      await shot(page, SLUG, 6, 'tenant-payments', { kind: 'phone' })
    }
    await finish(browser)
  }

  // 錄影：日租列表 → 物件詳情 → 預訂 → 下訂精靈
  if (want('video')) {
    const Q = 'checkIn=2026-12-18&checkOut=2026-12-21&guests=2'
    const glide = async (page, to, ms) => {
      await page.evaluate(([to, ms]) => new Promise((done) => {
        const from = window.scrollY; const t0 = performance.now()
        const step = (t) => {
          const k = Math.min(1, (t - t0) / ms); const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
          window.scrollTo(0, from + (to - from) * e)
          k < 1 ? requestAnimationFrame(step) : done()
        }
        requestAnimationFrame(step)
      }), [to, ms])
    }
    await record({ kind: 'web' }, SLUG, 7, 'flow-booking', async (page) => {
      await page.waitForTimeout(700)
      await glide(page, 480, 1300)
      await page.waitForTimeout(900)
      await page.getByRole('link', { name: /中山雙連精品套房/ }).first().click()
      await page.waitForURL(/\/properties\/P000001/)
      await page.waitForTimeout(1500)
      await glide(page, 560, 1300)
      await page.waitForTimeout(900)
      await page.getByRole('button', { name: '預訂', exact: true }).click()
      await page.waitForURL(/\/booking\/P000001/)
      await page.waitForTimeout(900)
      await polish(page)
      await page.waitForTimeout(700)
      await glide(page, 260, 1000)
      await polish(page)
      await page.waitForTimeout(1600)
    }, {
      colorScheme: 'light',
      prepare: async (page) => {
        await prep(page.context())
        // 先把三頁都載過一次暖快取（圖片最佳化），錄的時候才不會看到圖片慢慢浮出來
        await page.goto(`${WEB}/properties/P000001?${Q}`)
        await settle(page, 1500)
        await page.goto(`${WEB}/properties?leaseType=daily&${Q}`)
        await settle(page, 1500)
      },
      maxSeconds: 12,
    })
  }
} finally {
  api.close()
}
