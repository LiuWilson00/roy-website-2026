/**
 * hypelink — 擷取腳本（MW-2）
 *
 * 來源：~/Desktop/Projects/hypelink-frontend（remote mypstom/hypelink-frontend），分支 ton2024 @ 19e2b62（2024-06-02）。
 * 這是 2023-11～2024-06 的第一代前端（Next.js 13 + React Three Fiber），含 TON 黑客松用的 Telegram mini app 路由。
 *
 * 怎麼把服務起起來（不動原 repo，只在副本裡跑）：
 *   S=/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources
 *   git clone --local ~/Desktop/Projects/hypelink-frontend $S/hypelink-frontend      # 預設就是 ton2024
 *   ln -s ~/Desktop/Projects/hypelink-frontend/node_modules $S/hypelink-frontend/node_modules   # 或在副本裡 yarn install
 *   cd $S/hypelink-frontend && NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_AUTH_STATE=1 ./node_modules/.bin/next dev -p 4600
 *   node tools/capture/projects/hypelink.mjs            # 全部
 *   ONLY=space-spin node tools/capture/projects/hypelink.mjs   # 只跑某幾個 id（逗號分隔）
 *   做完記得關掉 4600 的 dev server。
 *
 * Mock／假資料（全部在這支腳本裡，沒有連後端、沒有登入、沒有真錢包）：
 *   - https://api.hypelink.app/**        → page.route 回假資料（虛構品牌「浮島共享空間」@floating_isle、宇宙列表、使用者資料）
 *   - https://cdn.hypelink.app/models/** → 原本的 house.glb／house4.glb 已經 404，改回 repo 自帶的
 *                                           public/model/space/Room_Y2Krabbit.glb（同一個產品的房間模型）
 *   - https://picsum.photos/**           → 回腳本產生的漸層 SVG 票券圖
 *   - https://ton.hypelink.app/**        → tonconnect manifest 假資料（沒有連任何錢包、沒有送交易）
 *   - Google Analytics 等其他外部請求一律擋掉；只放行 drei 的 HDRI 環境貼圖與 TonConnect 的公開錢包清單
 *   - mini app 的「現場訪客」原始碼裡是寫死的 mock（含真人姓名）→ 截圖前用 page.evaluate 換成虛構名字；
 *     商品說明、餘額等寫死的 demo 文案也在截圖前整理過
 *   - mini app 用 localStorage.memberData 假裝已開卡
 *
 * WebGL：headless Chromium 要加 --use-angle=metal（見 launch()），不然 canvas 是黑的。
 */
import { chromium } from 'playwright'
import { readFileSync, mkdirSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { SPEC, RAW_ROOT, MEDIA_ROOT, toWebp, toMp4 } from '../lib.mjs'

const SLUG = 'hypelink'
const BASE = process.env.HYPELINK_URL || 'http://localhost:4600'
const SRC = process.env.HYPELINK_SRC || '/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources/hypelink-frontend'
const ROOM_GLB = join(SRC, 'public/model/space/Room_Y2Krabbit.glb')
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null
const want = (id) => !ONLY || ONLY.includes(id)
const pad = (n) => String(n).padStart(2, '0')

const LINK_ID = 'floating_isle'

// ───────────── 假資料 ─────────────
const svg = (s) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`
const avatar = (glyph, a, b) => svg(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="240" height="240" fill="url(#g)"/><text x="120" y="156" font-size="110" font-family="PingFang TC, sans-serif" font-weight="700" text-anchor="middle" fill="#fff">${glyph}</text></svg>`)
const ticket = (a, b) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="310" cy="90" r="120" fill="#fff" opacity=".18"/><circle cx="80" cy="340" r="150" fill="#fff" opacity=".12"/><rect x="90" y="150" width="220" height="110" rx="18" fill="#fff" opacity=".92"/><circle cx="90" cy="205" r="16" fill="url(#g)"/><circle cx="310" cy="205" r="16" fill="url(#g)"/><path d="M230 165v80" stroke="${b}" stroke-width="4" stroke-dasharray="8 8"/></svg>`
const TICKETS = [['#7C3AED', '#22D3EE'], ['#F472B6', '#7C3AED'], ['#38BDF8', '#6366F1'], ['#FB923C', '#F472B6'], ['#34D399', '#38BDF8'], ['#A78BFA', '#F472B6']]

const bentoCube = (id, text, image, type = 1) => ({
  id, delete: false, type, eventData1: text, eventData2: 'https://example.com/', eventData3: 'https://example.com/',
  blur: false, bgType: 2, defaultImg: id % 3, image, color: '#004F69', text,
})
const VERSE = {
  id: 'verse-demo-001',
  linkId: LINK_ID,
  title: '浮島共享空間',
  image: avatar('浮', '#7C3AED', '#F472B6'),
  public: true,
  view: 2846,
  description: '',
  theme: JSON.stringify({
    description: '河岸邊的共享工作空間與創作者聚落。線上逛逛我們的 3D 空間，找到今天的座位、活動與會員方案。',
    type: 0, backgroundImage: '/images/identity/theme-background.jpg', color: '#000000',
  }),
  quickActions: JSON.stringify([5, 11, 19, 2, 27].map((icon, id) => ({ id, icon, url: 'https://example.com/', display: true, highlight: id === 4 }))),
  space: JSON.stringify({ data: { items: [], env: {} }, selectItemList: [] }),
  bento: JSON.stringify([
    { id: 0, type: 0, layout: 1, child: [bentoCube(0, '創作者之夜', '/images/bento/bento-default-1.png'), bentoCube(1, '空間導覽與租借', '/images/bento/bento-default-2.png')] },
    { ...bentoCube(1, '加入會員，首月體驗 9 折', '/images/bento/bento-default-3.png'), layout: 0 },
  ]),
}
const VERSE_LIST = [
  { id: 'verse-demo-001', linkId: LINK_ID, title: '浮島共享空間', image: avatar('浮', '#7C3AED', '#F472B6'), view: 2846 },
  { id: 'verse-demo-002', linkId: 'mori_studio', title: '森森插畫工作室', image: avatar('森', '#34D399', '#38BDF8'), view: 1203 },
  { id: 'verse-demo-003', linkId: 'night_owl_coffee', title: '夜貓咖啡', image: avatar('貓', '#FB923C', '#F472B6'), view: 857 },
]
const PROFILE = { id: 'user-demo-001', email: 'hello@floating-isle.example', username: '浮島小編', avatar: avatar('編', '#38BDF8', '#6366F1'), hypePoint: 320, theme: null }
const VISITORS = [['林可晴', '插畫接案中，今天坐靠窗 A3'], ['Aki Chen', '獨立遊戲開發，歡迎聊 Shader'], ['阿哲', '咖啡豆烘焙師，週五有分享會']]

// ───────────── 瀏覽器與 mock ─────────────
const launch = () => chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] })

const CLEAN_CSS = `
  *::-webkit-scrollbar { display: none !important; }
  * { scrollbar-width: none !important; caret-color: transparent !important; }
  nextjs-portal, #__next-build-watcher { display: none !important; }
`
const ALLOW = [/raw\.githack\.com/, /raw\.githubusercontent\.com/, /market-assets\.fra1\.cdn\.digitaloceanspaces\.com/, /pmnd\.rs/, /dl\.polyhaven\.org/, /jsdelivr\.net/, /gstatic\.com\/draco/]

async function mock(context, { desktopBg } = {}) {
  let n = 0
  await context.route('**/*', async (route) => {
    const url = route.request().url()
    const u = new URL(url)
    if (u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue()
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
    if (u.hostname === 'api.hypelink.app') {
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } })
      if (u.pathname === '/users/profile') return json(PROFILE)
      if (u.pathname === '/hypelinks') return json(VERSE_LIST)
      if (u.pathname.startsWith('/hypelinks/')) return json(VERSE)
      return json({})
    }
    if (u.hostname === 'cdn.hypelink.app' && u.pathname.endsWith('.glb')) {
      return route.fulfill({ status: 200, contentType: 'model/gltf-binary', headers: { 'access-control-allow-origin': '*' }, body: readFileSync(ROOM_GLB) })
    }
    if (u.hostname === 'picsum.photos') {
      const [a, b] = TICKETS[n++ % TICKETS.length]
      return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: ticket(a, b) })
    }
    if (u.hostname === 'ton.hypelink.app') return json({ url: 'https://example.com', name: 'floating_isle_store', iconUrl: 'https://example.com/icon.png' })
    if (ALLOW.some((re) => re.test(u.hostname + u.pathname))) return route.continue()
    if (process.env.DEBUG) console.log('[blocked]', url)
    return route.abort()
  })
  await context.addInitScript(() => {
    try {
      localStorage.setItem('auth', JSON.stringify({ access_token: 'demo', refresh_token: 'demo' }))
      localStorage.setItem('memberData', JSON.stringify({ id: 'demo-member', membershipLevel: 'Gold', points: 1500 }))
    } catch {}
  })
  if (desktopBg) {
    // 桌面版的背景是 meshgrad 每次隨機產生的漸層；固定成一組，重跑才會一致
    await context.addInitScript(() => {
      const css = 'body{background-color:#f5d0fe !important;background-image:radial-gradient(at 12% 18%,#c4b5fd 0,transparent 55%),radial-gradient(at 88% 12%,#f9a8d4 0,transparent 50%),radial-gradient(at 78% 88%,#7dd3fc 0,transparent 55%),radial-gradient(at 15% 85%,#fbcfe8 0,transparent 50%),radial-gradient(at 50% 50%,#ddd6fe 0,transparent 60%) !important;}'
      const add = () => { const s = document.createElement('style'); s.textContent = css; document.documentElement.appendChild(s) }
      if (document.documentElement) add(); else document.addEventListener('DOMContentLoaded', add)
    })
  }
}

async function newPage(browser, kind, extra = {}) {
  const spec = SPEC[kind]
  const context = await browser.newContext({
    viewport: spec.viewport, deviceScaleFactor: spec.dpr ?? 1, colorScheme: 'light', locale: 'zh-TW', timezoneId: 'Asia/Taipei',
    isMobile: kind === 'phone', hasTouch: kind === 'phone', ...extra,
  })
  await mock(context, { desktopBg: kind !== 'phone' })
  const page = await context.newPage()
  page.setDefaultNavigationTimeout(180000)
  page.on('load', () => page.addStyleTag({ content: CLEAN_CSS }).catch(() => {}))
  if (process.env.DEBUG) page.on('console', (m) => m.type() === 'error' && console.log('[console]', m.text().slice(0, 200)))
  return { context, page }
}

/** 等 3D 場景：canvas 出現、模型抓完、再多轉幾格 */
async function scene(page, ms = 3500) {
  await page.waitForSelector('canvas', { timeout: 60000 })
  await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {})
  await page.waitForTimeout(ms)
}

/**
 * 3D 空間是 OrbitControls autoRotate（每格轉固定角度，速度跟 fps 走，無法用固定秒數對角度）。
 * 所以用畫面算分：canvas 區域裡「不是天空藍、也不是白牆」的彩色像素越多 = 房間開口越朝鏡頭。
 */
async function angleScore(page, clip) {
  const b64 = (await page.screenshot({ clip, scale: 'css', type: 'png' })).toString('base64')
  return page.evaluate(async (b64) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + b64
    await img.decode()
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i], gg = d[i + 1], b = d[i + 2]
      const sky = Math.abs(r - 135) + Math.abs(gg - 206) + Math.abs(b - 235) < 60
      if (!sky && Math.max(r, gg, b) - Math.min(r, gg, b) > 22) n++
    }
    return n / (d.length / 16)
  }, b64)
}
/** 取樣一整圈，回傳 [{t, score}]（t 是 Date.now()） */
async function sampleOrbit(page, clip, seconds = 70, everyMs = 1000) {
  const out = []
  const end = Date.now() + seconds * 1000
  while (Date.now() < end) {
    out.push({ t: Date.now(), score: await angleScore(page, clip) })
    await page.waitForTimeout(everyMs)
  }
  return out
}
/** 等到角度分數回到這一圈最高分附近 */
async function waitBestAngle(page, clip) {
  const samples = await sampleOrbit(page, clip, 45, 700)
  const max = Math.max(...samples.map((s) => s.score))
  for (let i = 0; i < 200; i++) {
    const sc = await angleScore(page, clip)
    if (sc >= max * 0.94) return
    await page.waitForTimeout(300)
  }
}

async function save(page, n, id, kind) {
  await page.addStyleTag({ content: CLEAN_CSS }).catch(() => {})
  const raw = join(RAW_ROOT, SLUG, `${pad(n)}-${id}.png`)
  mkdirSync(join(RAW_ROOT, SLUG), { recursive: true })
  await page.screenshot({ path: raw })
  const res = toWebp(raw, join(MEDIA_ROOT, SLUG, `${pad(n)}-${id}.webp`), kind)
  console.log(`[shot] ${SLUG}/${pad(n)}-${id}.webp ${res.width}x${res.height} ${res.kb}KB q${res.quality}`)
}

/** mini app「現場」頁：把寫死的訪客（真人姓名）換成虛構的。React 重繪會把字換回去，所以截圖前一刻再呼叫一次，並驗證。 */
async function fixVisitors(page) {
  await page.waitForFunction(() => document.querySelectorAll('div.text-lg.font-bold').length >= 3, null, { timeout: 30000 })
  const left = await page.evaluate((visitors) => {
    // 場景上的場館名牌是黑客松 demo 用的名稱，拿掉
    document.querySelectorAll('img[src*="tempo-house"]').forEach((el) => { el.style.display = 'none' })
    const names = [...document.querySelectorAll('div.text-lg.font-bold')].filter((el) => el.nextElementSibling)
    names.forEach((el, i) => {
      const v = visitors[i % visitors.length]
      el.textContent = v[0]
      el.nextElementSibling.textContent = v[1]
    })
    return names.length ? document.body.innerText : ''
  }, VISITORS)
  if (!left || /個人介紹|wei liu|David Lin|Haha Wei/i.test(left)) throw new Error('訪客名單沒有換成假資料，不能截：' + page.url() + ' / ' + left.slice(0, 200))
}

/** 購買頁：寫死的 demo 文案整理成像樣的商品說明 */
const fixBuy = (page) => page.evaluate(() => {
  for (const el of document.querySelectorAll('div')) {
    if (el.children.length) continue
    const t = el.textContent || ''
    if (t.includes('Tempo House')) el.textContent = '購買後 24 小時內可不限次數進出浮島共享空間，含自由座、茶水與高速 Wi-Fi。'
    if (t.trim() === '一日暢遊卷') el.textContent = '一日暢遊券'
  }
})

// ───────────── 擷取 ─────────────
const browser = await launch()
try {
  // 01 封面：桌面瀏覽器看品牌頁（手機版面置中卡片＋3D 空間預覽）
  if (want('brand-page')) {
    const { context, page } = await newPage(browser, 'web')
    await page.goto(`${BASE}/${LINK_ID}`)
    await scene(page)
    await save(page, 1, 'brand-page', 'web')
    await context.close()
  }
  // 02 手機：品牌頁下半（3D 空間預覽、bento 連結方塊、瀏覽數）
  if (want('brand-page-mobile')) {
    const { context, page } = await newPage(browser, 'phone')
    await page.goto(`${BASE}/${LINK_ID}`)
    await scene(page)
    // 捲到底：3D 空間預覽＋bento 連結方塊完整露出（頁首已經在封面那張）
    await page.evaluate(() => {
      const sc = [...document.querySelectorAll('.overflow-auto')].find((el) => el.scrollHeight > el.clientHeight + 5)
      if (sc) { sc.style.scrollBehavior = 'auto'; sc.scrollTop = sc.scrollHeight }
    })
    await page.waitForTimeout(800)
    await save(page, 2, 'brand-page-mobile', 'phone')
    await context.close()
  }
  // 03 手機：Telegram mini app 會員商城（TON 計價）
  if (want('miniapp-store')) {
    const { context, page } = await newPage(browser, 'phone')
    await page.goto(`${BASE}/miniapp/${LINK_ID}`)
    await scene(page)
    await page.evaluate((imgs) => {
      // 商品圖原本是同一個 picsum 網址（瀏覽器只抓一次）→ 每個商品換一張不同配色的票券圖
      document.querySelectorAll('img.product-item-image').forEach((el, i) => { el.src = imgs[i % imgs.length] })
      const sc = document.querySelector('#miniapp .overflow-auto')
      sc.style.scrollBehavior = 'auto'
      sc.scrollTop = 770
    }, TICKETS.map(([a, b]) => svg(ticket(a, b))))
    await page.waitForTimeout(800)
    await save(page, 3, 'miniapp-store', 'phone')
    await context.close()
  }
  // 04 手機：mini app 現場頁（可旋轉的 3D 空間＋現場服務＋現場訪客）
  if (want('miniapp-space')) {
    const { context, page } = await newPage(browser, 'phone')
    await page.goto(`${BASE}/miniapp/${LINK_ID}/inVirtualSpace`)
    await scene(page, 2000)
    await fixVisitors(page)
    await waitBestAngle(page, { x: 0, y: 0, width: 390, height: 360 })
    await fixVisitors(page)
    await save(page, 4, 'miniapp-space', 'phone')
    await context.close()
  }
  // 05 手機：用 Toncoin 購買票券
  if (want('miniapp-buy')) {
    const { context, page } = await newPage(browser, 'phone')
    await page.goto(`${BASE}/miniapp/${LINK_ID}/buy/1?backURL=/miniapp/${LINK_ID}`)
    await page.waitForSelector('text=Buy with Toncoin')
    await page.waitForTimeout(2500)
    await fixBuy(page)
    await save(page, 5, 'miniapp-buy', 'phone')
    await context.close()
  }
  // 06 手機：後台「宇宙列表」
  if (want('verse-list')) {
    const { context, page } = await newPage(browser, 'phone')
    await page.goto(`${BASE}/admin/identity`)
    await page.waitForSelector('text=浮島共享空間')
    await page.waitForTimeout(1500)
    await save(page, 6, 'verse-list', 'phone')
    await context.close()
  }
  // 07 錄影：mini app 現場頁的 3D 空間自動環繞。
  // 版面是 mobile-first（<768px 滿版），用 760×475 @2x 的橫向視窗，3D 空間才會佔滿畫面。
  // Playwright 的 recordVideo 只抓 CSS 像素（760×475 會糊），整頁 zoom 又會讓 R3F 的 canvas 尺寸算錯，
  // 所以改成：page.clock 接管 requestAnimationFrame，一格一格推進（每格 1/30 秒）＋ @2x 截圖，再用 ffmpeg 組成影片。
  // 轉速與真實 60fps 下相同（1/30 秒推進 = 2 個 rAF；實測這個場景每個 rAF 會 update 3 次 → 300 格剛好轉一圈，
  // 所以 10 秒的成品頭尾相接、可無縫循環）。
  if (want('space-spin')) {
    const dir = join(RAW_ROOT, SLUG, 'frames-07')
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    const viewport = { width: 760, height: 475 }
    const { context, page } = await newPage(browser, 'video', { viewport, deviceScaleFactor: 2 })
    await page.goto(`${BASE}/miniapp/${LINK_ID}/inVirtualSpace`)
    await scene(page, 2000)
    await fixVisitors(page)
    // 先取樣一圈多，找出兩次最佳角度的間隔（= 一圈的秒數），等到下一次最佳角度前 4 秒
    const clip = { x: 0, y: 0, width: 760, height: 360 }
    const samples = await sampleOrbit(page, clip, 70, 1000)
    const max = Math.max(...samples.map((s) => s.score))
    const peaks = []
    for (const s of samples) {
      if (s.score < max * 0.9) continue
      const last = peaks[peaks.length - 1]
      if (last && s.t - last.end < 5000) { last.end = s.t; if (s.score > last.score) { last.score = s.score; last.t = s.t } } else peaks.push({ t: s.t, end: s.t, score: s.score })
    }
    const period = peaks.length >= 2 ? peaks[1].t - peaks[0].t : 30000
    let next = peaks[peaks.length - 1].t + period
    while (next - 4000 < Date.now() + 500) next += period
    console.log(`[spin] period ${(period / 1000).toFixed(1)}s, peaks ${peaks.length}`)
    await page.waitForTimeout(next - 4000 - Date.now())
    await fixVisitors(page)
    await page.addStyleTag({ content: CLEAN_CSS })
    await page.clock.install()
    const FRAMES = 300
    for (let i = 0; i < FRAMES; i++) {
      await page.clock.runFor(1000 / 30)
      await page.screenshot({ path: join(dir, `f-${String(i).padStart(4, '0')}.png`) })
    }
    await context.close()
    const raw = join(RAW_ROOT, SLUG, '07-space-spin.raw.mp4')
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f-%04d.png'), '-c:v', 'libx264', '-crf', '10', '-pix_fmt', 'yuv420p', raw])
    rmSync(dir, { recursive: true, force: true })
    const res = toMp4(raw, join(MEDIA_ROOT, SLUG, '07-space-spin.mp4'), { t: 10 })
    console.log(`[record] ${SLUG}/07-space-spin.mp4 ${res.seconds}s ${res.kb}KB crf${res.crf}`)
  }
} finally {
  await browser.close()
}
