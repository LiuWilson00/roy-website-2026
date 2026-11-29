/**
 * EduCraft 數位教科書編輯平台 — 素材擷取（MW-2）
 *
 * 怎麼把服務起起來（不動原 repo）：
 *   git clone --local /Users/weiliu/Desktop/Projects/educraft \
 *     /Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources/educraft     # dev 分支 b40420e（2026-03-28）
 *   cd …/_sources/educraft && pnpm i --frozen-lockfile
 *   pnpm exec next dev -p 4810            # basePath 是 /view → http://localhost:4810/view
 *   node tools/capture/projects/educraft.mjs          # 全部；或帶參數 shots / video
 *   做完把 next dev 關掉（lsof -ti :4810 | xargs kill）
 *
 * Mock／假資料：
 *   - 後端不在本機。前端打的是 `/api/**`（不含 basePath），本腳本用 Playwright `page.route`
 *     把 `/api/**` 全部攔下來回假資料（登入狀態直接寫 localStorage，不走登入頁）。
 *   - repo 內建的 `src/data/mock/**` 與 `public/media/**` **沒有用**：裡面是真實出版社的課本名稱、
 *     課文與掃描圖，不能出現在作品集。
 *   - 這裡的教科書、單元、頁面內容（月相單元）、封面（腳本產的 SVG）全部是為截圖寫的假資料；
 *     版本名「青禾版／木棉版」、老師「示範老師」都是虛構。
 *   - 畫布文字字型用系統的 PingFang TC（產品預設的 jf-openhuninn 字型檔不在 repo 裡，headless 會退成襯線體）。
 *   - 產品只有淺色主題。
 *   - 頁面縮圖（previewImage）：先用 /preview 頁把每一頁截成小圖，再塞回頁面列表的假資料。
 */
import { openPage, shot, record, finish } from '../lib.mjs'

const SLUG = 'educraft'
const ORIGIN = process.env.EDUCRAFT_ORIGIN || 'http://localhost:4810'
const B = `${ORIGIN}/view`
const FONT = 'PingFang TC'
const NOW = '2026-03-20T02:30:00.000Z'

// ───────────────────────── 假資料：使用者 ─────────────────────────
const USER = {
  id: 'user_demo', email: 'demo@example.com', nickname: '示範老師', userType: 'TEACHER',
  schoolId: 'school_demo', createdAt: NOW, updatedAt: NOW,
}
const SCHOOL = { id: 'school_demo', name: '示範國小', createdAt: NOW, updatedAt: NOW }

// ───────────────────────── 假資料：封面（SVG data URI） ─────────────────────────
const svgUri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
const MOTIF = {
  SCIENCE: (c) => `<circle cx="300" cy="330" r="120" fill="${c}" opacity=".9"/><circle cx="345" cy="300" r="105" fill="#fff" opacity=".22"/><circle cx="140" cy="200" r="8" fill="#fff"/><circle cx="470" cy="170" r="6" fill="#fff"/><circle cx="500" cy="420" r="9" fill="#fff"/><circle cx="110" cy="450" r="5" fill="#fff"/>`,
  MATH: (c) => `<rect x="150" y="210" width="170" height="170" rx="18" fill="${c}"/><circle cx="400" cy="300" r="95" fill="#fff" opacity=".3"/><path d="M250 470 L450 470 L350 320 Z" fill="#fff" opacity=".55"/>`,
  ENGLISH: (c) => `<rect x="130" y="210" width="340" height="210" rx="40" fill="${c}"/><path d="M210 420 L190 490 L280 420 Z" fill="${c}"/><text x="300" y="350" font-size="120" font-weight="700" text-anchor="middle" fill="#fff" font-family="Helvetica, Arial">Abc</text>`,
  CHINESE: (c) => `<rect x="180" y="190" width="240" height="290" rx="14" fill="${c}"/><rect x="215" y="235" width="170" height="14" rx="7" fill="#fff" opacity=".7"/><rect x="215" y="280" width="170" height="14" rx="7" fill="#fff" opacity=".7"/><rect x="215" y="325" width="110" height="14" rx="7" fill="#fff" opacity=".7"/>`,
  SOCIAL: (c) => `<circle cx="300" cy="330" r="135" fill="${c}"/><ellipse cx="300" cy="330" rx="60" ry="135" fill="none" stroke="#fff" stroke-width="8" opacity=".7"/><path d="M165 330 H435 M190 260 H410 M190 400 H410" stroke="#fff" stroke-width="8" opacity=".7"/>`,
}
function cover(subject, title, sub, [c1, c2, c3]) {
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
<rect width="600" height="800" fill="url(#g)"/>
<circle cx="520" cy="90" r="170" fill="#fff" opacity=".1"/><circle cx="60" cy="720" r="210" fill="#fff" opacity=".08"/>
${MOTIF[subject](c3)}
<rect x="0" y="560" width="600" height="240" fill="#fff" opacity=".94"/>
<text x="48" y="652" font-size="62" font-weight="700" fill="#22313f" font-family="'PingFang TC','Noto Sans TC',sans-serif">${title}</text>
<text x="50" y="718" font-size="32" fill="#6b7a88" font-family="'PingFang TC','Noto Sans TC',sans-serif">${sub}</text>
</svg>`)
}
const PAL = {
  SCIENCE: [['#1f3b73', '#3f7fbf', '#f6d776'], ['#17624f', '#4bb38a', '#ffe08a'], ['#33336b', '#7a6fd1', '#ffd3a1']],
  MATH: [['#c9521f', '#f29a4a', '#fff1c9'], ['#8a3d8f', '#d07cc0', '#ffe3f4'], ['#1d6a8a', '#58b7c9', '#e6fbff']],
  ENGLISH: [['#d1466c', '#f58aa0', '#7a2545'], ['#2f7d5b', '#7ccf9b', '#1d5a40'], ['#3157a6', '#7fa5ee', '#1f3a78']],
  CHINESE: [['#8c5a2b', '#d6a56a', '#5c3716'], ['#a03b3b', '#e58a7a', '#6e2020']],
  SOCIAL: [['#2a7a8c', '#7fcbd6', '#1c5562'], ['#6a7a2a', '#bccf6a', '#48551a']],
}
let seq = 0
function book(type, subject, name, sub, { publisher, mine = false, isPublic = false } = {}) {
  const pal = PAL[subject][seq % PAL[subject].length]
  seq += 1
  return {
    id: `tb_${String(seq).padStart(3, '0')}`, name, type, subject,
    description: `${name}（示範資料）`, coverImage: cover(subject, name, sub, pal),
    academicYear: '114 學年', publisher: publisher ?? null, isPublic,
    creatorId: mine ? USER.id : 'user_system', creator: mine ? USER : { ...USER, id: 'user_system', nickname: '教材中心' },
    createdAt: NOW, updatedAt: NOW,
  }
}
const group = (list) => list.reduce((g, t) => ((g[t.subject] ||= []).push(t), g), {})
const DEFAULT_BOOKS = [
  book('DEFAULT', 'ENGLISH', 'English Explorer 6', '國小五年級 下學期', { publisher: '青禾版' }),
  book('DEFAULT', 'ENGLISH', 'English Explorer 5', '國小五年級 上學期', { publisher: '青禾版' }),
  book('DEFAULT', 'ENGLISH', 'Hello Sunny 4', '國小四年級 下學期', { publisher: '木棉版' }),
  book('DEFAULT', 'SCIENCE', '自然科學 五下', '國小五年級 下學期', { publisher: '木棉版' }),
  book('DEFAULT', 'SCIENCE', '自然科學 五上', '國小五年級 上學期', { publisher: '木棉版' }),
  book('DEFAULT', 'SCIENCE', '自然科學 四下', '國小四年級 下學期', { publisher: '青禾版' }),
  book('DEFAULT', 'SCIENCE', '自然科學 六上', '國小六年級 上學期', { publisher: '青禾版' }),
  book('DEFAULT', 'MATH', '數學 五下', '國小五年級 下學期', { publisher: '青禾版' }),
  book('DEFAULT', 'MATH', '數學 五上', '國小五年級 上學期', { publisher: '青禾版' }),
  book('DEFAULT', 'MATH', '數學 六上', '國小六年級 上學期', { publisher: '木棉版' }),
  book('DEFAULT', 'CHINESE', '國語 五下', '國小五年級 下學期', { publisher: '木棉版' }),
  book('DEFAULT', 'SOCIAL', '社會 五下', '國小五年級 下學期', { publisher: '青禾版' }),
]
const CUSTOM_BOOKS = [
  book('CUSTOM', 'SCIENCE', '月亮觀察筆記', '五年級 自編教材', { mine: true, isPublic: true }),
  book('CUSTOM', 'SCIENCE', '校園植物地圖', '四年級 自編教材', { mine: true }),
  book('CUSTOM', 'MATH', '分數加減練功房', '五年級 自編教材', { mine: true }),
  book('CUSTOM', 'ENGLISH', 'My Town 單字卡', '五年級 自編教材', { mine: true }),
]
const SHARED_BOOKS = [CUSTOM_BOOKS[0]]
const BOOK = CUSTOM_BOOKS[0]
const ALL_BOOKS = [...DEFAULT_BOOKS, ...CUSTOM_BOOKS]

// ───────────────────────── 假資料：單元樹 ─────────────────────────
const unit = (id, name, parentId, order, children = []) => ({
  id, name, description: '', textbookId: BOOK.id, parentId, order, createdAt: NOW, updatedAt: NOW,
  nodeType: parentId ? 'node' : 'group', children,
})
const UNIT_ID = 'unit_moon_1'
const TREE = [
  unit('ch_moon', '單元 2　月亮的圓缺', null, 0, [
    unit(UNIT_ID, '活動 1　月相的變化', 'ch_moon', 0),
    unit('unit_moon_2', '活動 2　月亮的位置', 'ch_moon', 1),
    unit('unit_moon_3', '活動 3　農曆與月相', 'ch_moon', 2),
  ]),
  unit('ch_star', '單元 3　星空的秘密', null, 1, [unit('unit_star_1', '活動 1　認識星座', 'ch_star', 0)]),
]

// ───────────────────────── 假資料：畫布內容（fabric 6 JSON） ─────────────────────────
const base = { originX: 'left', originY: 'top', scaleX: 1, scaleY: 1, angle: 0, opacity: 1, visible: true, strokeWidth: 0, stroke: null }
const rect = (left, top, width, height, fill, o = {}) => ({ ...base, type: 'Rect', left, top, width, height, fill, rx: 0, ry: 0, ...o })
const circle = (cx, cy, radius, fill, o = {}) => ({ ...base, type: 'Circle', left: cx - radius, top: cy - radius, radius, width: radius * 2, height: radius * 2, fill, ...o })
const text = (str, left, top, fontSize, fill, o = {}) => ({
  ...base, type: 'Textbox', text: str, left, top, width: o.width ?? Math.ceil(str.length * fontSize * 1.05), fontSize, fill,
  fontFamily: FONT, fontWeight: 'normal', fontStyle: 'normal', lineHeight: 1.4, charSpacing: 0, textAlign: 'left',
  styles: [], splitByGrapheme: true, strokeWidth: 1, ...o,
})
/** 右半邊受光的月亮（太陽在畫面右邊）。lit：0 新月、0.5 弦月、1 滿月；waxing 決定亮的是哪一側（從地球看） */
function moon(cx, cy, r, { dark = '#2b3654', light = '#f6ecc4' } = {}) {
  return [
    circle(cx, cy, r, dark),
    { ...base, type: 'Path', left: cx, top: cy - r, width: r, height: r * 2, fill: light,
      path: [['M', 0, -r], ['A', r, r, 0, 0, 1, 0, r], ['Z']] },
  ]
}
const canvasContent = (objects, bg = '#FFFFFF') => ({
  version: '1.0', fabricVersion: '6.9.0', background: { type: 'color', value: bg }, objects,
  metadata: { createdAt: NOW, updatedAt: NOW },
})
const pageContent = (canvasContents) => ({
  layout: { type: 'flex', gap: 0, padding: 50 }, regions: [], metadata: { version: '1.0' }, canvasContents,
})

// 第 2 頁（主角）：月相成因圖。BLANK 版型的邏輯尺寸 2400 × 1350（16:9）
function moonDiagramPage() {
  const o = []
  o.push(rect(110, 96, 22, 150, '#F5A03C', { rx: 11, ry: 11 }))
  o.push(text('月相是怎麼形成的？', 164, 84, 92, '#22395e', { fontWeight: 'bold' }))
  o.push(text('單元 2　月亮的圓缺 ・ 活動 1　月相的變化', 168, 204, 38, '#7b8a99'))
  // 左：太空示意圖
  o.push(rect(110, 290, 1400, 980, '#111d38', { rx: 44, ry: 44 }))
  for (const [x, y, r] of [[220, 370, 5], [420, 1200, 4], [300, 700, 3], [1080, 360, 4], [1250, 1210, 5], [610, 400, 3], [200, 1050, 4], [1010, 1220, 3], [1180, 640, 3]]) o.push(circle(x, y, r, '#c9d6f2'))
  const ex = 740, ey = 790, R = 320
  o.push(circle(ex, ey, R, 'rgba(0,0,0,0)', { stroke: '#5b6f9a', strokeWidth: 4, strokeDashArray: [18, 16] }))
  o.push(circle(ex, ey, 90, '#3d86c8', { stroke: '#9fd0f5', strokeWidth: 12 }))
  o.push(text('地球', ex - 42, ey + 112, 42, '#dbe6fb'))
  const names = ['新月', '眉月', '上弦月', '盈凸月', '滿月', '虧凸月', '下弦月', '殘月']
  names.forEach((n, i) => {
    const a = (i * Math.PI) / 4
    const mx = ex + R * Math.cos(a), my = ey - R * Math.sin(a)
    o.push(...moon(mx, my, 48))
    const lx = ex + (R + 128) * Math.cos(a), ly = ey - (R + 100) * Math.sin(a)
    o.push(text(n, lx - n.length * 19, ly - 26, 38, '#f6ecc4', { fontWeight: 'bold' }))
  })
  // 太陽光
  o.push(text('太陽光', 1340, 366, 40, '#ffd27a', { fontWeight: 'bold' }))
  for (const y of [490, 640, 790, 940, 1090]) {
    o.push(rect(1370, y, 96, 8, '#ffd27a', { rx: 4, ry: 4 }))
    o.push({ ...base, type: 'Triangle', left: 1340, top: y + 28, width: 48, height: 40, fill: '#ffd27a', angle: -90 })
  }
  // 右上：想一想
  o.push(rect(1570, 290, 720, 480, '#FFF4E2', { rx: 36, ry: 36 }))
  o.push(circle(1650, 370, 34, '#F5A03C'))
  o.push(text('?', 1637, 336, 48, '#ffffff', { fontWeight: 'bold', width: 40 }))
  o.push(text('想一想', 1708, 334, 54, '#c96a12', { fontWeight: 'bold' }))
  o.push(text('月亮本身不會發光，我們看到的亮面，是它反射的太陽光。\n\n月亮繞著地球公轉，從地球看過去，亮面的範圍每天都不一樣，這就是月相。', 1624, 440, 36, '#3b4654', { width: 620 }))
  // 右下：觀察任務
  o.push(rect(1570, 800, 720, 470, '#E8F2FB', { rx: 36, ry: 36 }))
  o.push(text('觀察任務', 1624, 842, 54, '#1f5f99', { fontWeight: 'bold' }))
  ;['連續兩週、每天同一時間看月亮', '畫下月亮的形狀，記錄方位', '對照農曆日期，找出規律'].forEach((t, i) => {
    const y = 950 + i * 98
    o.push(rect(1624, y, 52, 52, '#ffffff', { rx: 12, ry: 12, stroke: '#5b9bd5', strokeWidth: 4 }))
    o.push(text(t, 1700, y + 2, 36, '#3b4654', { width: 560 }))
  })
  return { templateKey: 'BLANK', content: pageContent({ 'canvas-main': canvasContent(o) }) }
}

// 第 1 頁：單元扉頁
function coverPage() {
  const o = [rect(0, 0, 2400, 1350, '#111d38')]
  for (const [x, y, r] of [[300, 240, 6], [620, 1180, 5], [1900, 300, 6], [2140, 980, 4], [1300, 180, 4], [900, 380, 3], [2000, 1280, 5], [420, 760, 4]]) o.push(circle(x, y, r, '#c9d6f2'))
  o.push(circle(1720, 690, 330, '#f6ecc4'))
  o.push(circle(1600, 620, 330, '#111d38'))
  o.push(text('單元 2', 240, 400, 64, '#ffd27a', { fontWeight: 'bold' }))
  o.push(text('月亮的圓缺', 232, 500, 190, '#ffffff', { fontWeight: 'bold' }))
  o.push(text('為什麼月亮每天看起來都不一樣？', 244, 780, 56, '#c9d6f2'))
  return { templateKey: 'BLANK', content: pageContent({ 'canvas-main': canvasContent(o) }) }
}

// 第 3 頁：兩欄（觀察紀錄表＋說明）。每欄 1200 × 1350
function recordPage() {
  const l = [text('我的月亮觀察紀錄', 90, 90, 72, '#22395e', { fontWeight: 'bold' }), rect(90, 220, 1020, 96, '#22395e', { rx: 18, ry: 18 })]
  ;['農曆日期', '時間', '方位', '月亮形狀'].forEach((h, i) => l.push(text(h, 130 + i * 250, 244, 36, '#ffffff', { fontWeight: 'bold' })))
  const rows = [['初三', '18:30', '西南', 0.2], ['初七', '18:30', '南', 0.5], ['十一', '18:30', '東南', 0.8], ['十五', '18:30', '東', 1]]
  rows.forEach((r, i) => {
    const y = 340 + i * 200
    l.push(rect(90, y, 1020, 180, i % 2 ? '#F4F7FB' : '#EAF0F8', { rx: 18, ry: 18 }))
    r.slice(0, 3).forEach((c, j) => l.push(text(c, 140 + j * 250, y + 60, 44, '#3b4654')))
    l.push(circle(960, y + 90, 64, '#2b3654'))
    l.push(circle(960 + (1 - r[3]) * 60, y + 90, 64 * (0.55 + r[3] * 0.45), '#f6ecc4', r[3] < 1 ? { opacity: 0.95 } : {}))
  })
  const rr = [rect(70, 90, 1040, 1150, '#FFF4E2', { rx: 40, ry: 40 }), text('觀察小提醒', 140, 160, 60, '#c96a12', { fontWeight: 'bold' }),
    text('1. 每次站在同一個地點，面向同一個方向。\n\n2. 用指北針確認方位，用拳頭數估計高度角。\n\n3. 天氣不好看不到月亮時，在表格寫下「陰天」。\n\n4. 兩週後把紀錄排在一起，說說看你發現了什麼。', 140, 290, 42, '#3b4654', { width: 900 })]
  return { templateKey: 'TWO_COLUMN', content: pageContent({ 'canvas-left': canvasContent(l), 'canvas-right': canvasContent(rr) }) }
}

// 第 4 頁：三欄。每欄 800 × 1350
function threePage() {
  const col = (title, date, desc, lit) => {
    const o = [rect(50, 90, 700, 1150, '#111d38', { rx: 40, ry: 40 }), circle(400, 420, 200, '#2b3654')]
    if (lit === 1) o.push(circle(400, 420, 200, '#f6ecc4'))
    else if (lit === 0.5) o.push({ ...base, type: 'Path', left: 400, top: 220, width: 200, height: 400, fill: '#f6ecc4', path: [['M', 0, -200], ['A', 200, 200, 0, 0, 1, 0, 200], ['Z']] })
    o.push(text(title, 110, 700, 84, '#ffffff', { fontWeight: 'bold' }), text(date, 114, 826, 40, '#ffd27a'), text(desc, 114, 920, 38, '#c9d6f2', { width: 580 }))
    return canvasContent(o)
  }
  return { templateKey: 'THREE_COLUMN', content: pageContent({
    'canvas-1': col('新月', '農曆初一', '月亮在地球和太陽之間，亮面背對地球，幾乎看不見。', 0),
    'canvas-2': col('上弦月', '農曆初七、初八', '傍晚出現在南方天空，右半邊是亮的。', 0.5),
    'canvas-3': col('滿月', '農曆十五、十六', '地球在月亮和太陽之間，整個亮面朝向地球。', 1),
  }) }
}

// 第 5 頁：小試身手
function quizPage() {
  const o = [rect(0, 0, 2400, 1350, '#F7FAFD'), rect(110, 96, 22, 150, '#5b9bd5', { rx: 11, ry: 11 }),
    text('小試身手', 164, 84, 92, '#22395e', { fontWeight: 'bold' }), text('把月相和農曆日期連起來', 168, 204, 38, '#7b8a99')]
  ;['初一', '初七', '十五', '廿二'].forEach((d, i) => {
    const x = 200 + i * 540
    o.push(rect(x, 380, 420, 420, '#111d38', { rx: 36, ry: 36 }), ...moon(x + 210, 590, 120))
    o.push(rect(x + 60, 980, 300, 130, '#ffffff', { rx: 28, ry: 28, stroke: '#5b9bd5', strokeWidth: 5 }), text(d, x + 150, 1012, 60, '#1f5f99', { fontWeight: 'bold' }))
  })
  return { templateKey: 'BLANK', content: pageContent({ 'canvas-main': canvasContent(o) }) }
}

const PAGES = [coverPage(), moonDiagramPage(), recordPage(), threePage(), quizPage()].map((p, i) => ({
  id: `page_moon_${i + 1}`, unitId: UNIT_ID, order: i, previewImage: null, createdAt: NOW, updatedAt: NOW, ...p,
}))
const MAIN = PAGES[1]
const editUrl = (p) => `${B}/textbooks/${BOOK.id}/units/${UNIT_ID}/pages/${p.id}/edit`
const previewUrl = (p) => `${B}/textbooks/${BOOK.id}/units/${UNIT_ID}/pages/${p.id}/preview`

// ───────────────────────── mock API ─────────────────────────
const ok = (data) => ({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) })
async function mockApi(page) {
  await page.route((u) => u.pathname.startsWith('/api/') || u.pathname.startsWith('/view/api/'), async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const p = url.pathname.replace(/^\/view/, '')
    const m = req.method()
    let mm
    if (p === '/api/auth/me') return route.fulfill(ok({ user: USER, school: SCHOOL }))
    if (p.startsWith('/api/auth/')) return route.fulfill(ok({ accessToken: 'demo-access', refreshToken: 'demo-refresh', user: USER, school: SCHOOL }))
    if (p === '/api/textbooks/shared') return route.fulfill(ok({ textbooks: SHARED_BOOKS, total: SHARED_BOOKS.length }))
    if (p === '/api/textbooks') {
      const list = url.searchParams.get('type') === 'CUSTOM' ? CUSTOM_BOOKS : DEFAULT_BOOKS
      return route.fulfill(ok({ grouped: group(list), textbooks: list, total: list.length }))
    }
    if ((mm = p.match(/^\/api\/textbooks\/([^/]+)\/units$/))) return route.fulfill(ok({ tree: TREE, total: 6 }))
    if ((mm = p.match(/^\/api\/textbooks\/([^/]+)$/))) return route.fulfill(ok(ALL_BOOKS.find((b) => b.id === mm[1]) ?? BOOK))
    if ((mm = p.match(/^\/api\/units\/([^/]+)\/pages$/)) && m === 'GET') {
      const pages = mm[1] === UNIT_ID ? PAGES : []
      return route.fulfill(ok({ pages, total: pages.length }))
    }
    if ((mm = p.match(/^\/api\/pages\/([^/]+)$/)) && m === 'GET') {
      const pg = PAGES.find((x) => x.id === mm[1]) ?? MAIN
      return route.fulfill(ok({ page: pg, unit: { id: UNIT_ID, name: '活動 1　月相的變化', textbookId: BOOK.id },
        textbook: { id: BOOK.id, name: BOOK.name, creatorId: USER.id, isPublic: true } }))
    }
    if (p.startsWith('/api/favorites')) return route.fulfill(ok({ ids: [], favorites: [], items: [], total: 0 }))
    if (p.startsWith('/api/media')) return route.fulfill(ok({ media: [], items: [], total: 0 }))
    // 其餘（儲存、縮圖上傳、排序…）一律回成功，不落地
    return route.fulfill(ok({}))
  })
}
async function prime(page) {
  await page.addInitScript(([user, school]) => {
    localStorage.setItem('accessToken', 'demo-access')
    localStorage.setItem('refreshToken', 'demo-refresh')
    localStorage.setItem('user', JSON.stringify({ ...user, school }))
    localStorage.setItem('school', JSON.stringify(school))
  }, [USER, SCHOOL])
  // 藏掉 Next dev 的浮動指示器
  page.on('load', () => page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }).catch(() => {}))
  await mockApi(page)
}

/** 用 /preview 頁替每一頁產縮圖，塞回 PAGES[].previewImage */
async function buildThumbnails() {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 1, locale: 'zh-TW' })
  const page = await ctx.newPage()
  await prime(page)
  for (const p of PAGES) {
    await page.goto(previewUrl(p))
    await page.waitForSelector('canvas', { timeout: 60000 })
    await page.waitForTimeout(2500)
    const buf = await page.screenshot({ type: 'jpeg', quality: 70 })
    p.previewImage = 'data:image/jpeg;base64,' + buf.toString('base64')
  }
  await browser.close()
}

async function openEditor(page, p = MAIN) {
  await page.goto(editUrl(p))
  await page.waitForSelector('canvas', { timeout: 90000 })
  await page.waitForTimeout(3500)
}

/** 用產品自己的縮放控制（右下角下拉裡的「−」）縮到整張畫布進畫面 */
async function fitZoom(page, target = Number(process.env.EDUCRAFT_ZOOM || 85)) {
  const ctl = page.locator('button[class*="zoomControl"]').first()
  await ctl.click()
  await page.waitForTimeout(500)
  const minus = page.locator('.ant-dropdown:visible button').first()
  for (let i = 0; i < 20; i++) {
    const cur = Number((await ctl.textContent()).replace(/[^0-9]/g, ''))
    if (cur <= target) break
    await minus.click()
    await page.waitForTimeout(150)
  }
  await page.mouse.click(700, 60)
  await page.waitForTimeout(800)
}

/** 畫布邏輯座標（2400 × 1350）→ 視窗座標 */
async function at(page, x, y) {
  const box = await page.locator('canvas.upper-canvas').first().boundingBox()
  return [box.x + (x / 2400) * box.width, box.y + (y / 1350) * box.height]
}

async function shots() {
  const { browser, page } = await openPage({ kind: 'web', colorScheme: 'light' })
  await prime(page)

  // 02 書櫃（瀏覽器縮放 80%，一次看到兩排科目）
  await page.goto(`${B}/textbooks`)
  await page.waitForSelector('img[alt="自然科學 五下"]', { timeout: 60000 })
  await page.evaluate(() => { document.documentElement.style.zoom = '0.8' })
  await page.waitForTimeout(1500)
  await shot(page, SLUG, 2, 'bookshelf')

  // 01 畫布編輯器：選取地球（帶出物件工具列與左側屬性抽屜），再縮到整張畫布進畫面
  await openEditor(page)
  await fitZoom(page, 80)
  await page.mouse.click(...(await at(page, 810, 850)))
  await page.waitForTimeout(1000)
  await fitZoom(page, 66)
  await shot(page, SLUG, 1, 'editor-canvas')

  // 03 版型選擇
  await openEditor(page)
  await fitZoom(page, 80)
  await page.getByText('版型', { exact: true }).first().click()
  await page.waitForTimeout(1500)
  await shot(page, SLUG, 3, 'editor-templates')

  // 04 預覽（閱讀模式）
  await page.goto(previewUrl(MAIN))
  await page.waitForSelector('canvas', { timeout: 60000 })
  await page.waitForTimeout(3000)
  await shot(page, SLUG, 4, 'preview')

  await finish(browser)
}

/** 錄影：選取「地球」，拖一圈再回原位（頭尾畫面接近，可循環） */
async function video() {
  await record({ kind: 'web' }, SLUG, 5, 'flow-drag', async (page) => {
    const [x0, y0] = await at(page, 810, 850)
    const glide = async (x1, y1, x2, y2, steps = 45) => {
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, e = t * t * (3 - 2 * t)
        await page.mouse.move(x1 + (x2 - x1) * e, y1 + (y2 - y1) * e)
        await page.waitForTimeout(22)
      }
    }
    await page.mouse.move(x0 + 160, y0 + 120)
    await page.waitForTimeout(500)
    await glide(x0 + 160, y0 + 120, x0, y0, 25)
    // 一次按住拖一圈再回原位（不放開：放開會觸發自動儲存，mock 後端回的空資料會讓畫面重排）
    await page.mouse.down()
    await glide(x0, y0, x0 - 150, y0 - 70)
    await page.waitForTimeout(500)
    await glide(x0 - 150, y0 - 70, x0 + 130, y0 - 90, 55)
    await page.waitForTimeout(500)
    await glide(x0 + 130, y0 - 90, x0, y0)
    await page.waitForTimeout(700)
  }, {
    colorScheme: 'light',
    prepare: async (page) => {
      await prime(page)
      await openEditor(page)
      await fitZoom(page, 80)
      await page.mouse.click(...(await at(page, 810, 850)))
      await page.waitForTimeout(800)
      await fitZoom(page, 66)
      await page.waitForTimeout(600)
    },
    trimStart: 0.2,
  })
}

const mode = process.argv[2] || 'all'
await buildThumbnails()
if (mode === 'all' || mode === 'shots') await shots()
if (mode === 'all' || mode === 'video') await video()
