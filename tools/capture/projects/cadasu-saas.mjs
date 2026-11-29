/**
 * cadasu-saas（CADASU v2／SaaS，內部代號 OSLO）素材擷取腳本（MW-2）
 *
 * 產出：public/media/projects/cadasu-saas/01–06 六張截圖＋07 一支錄影（＋poster）。
 *
 * 怎麼起服務（只起前端，後端完全不起）：
 *   1. 原始碼副本：git clone --local ~/Desktop/Projects/remotenc/OSLO-frontend worktrees/_sources/OSLO-frontend
 *      （副本裡 fetch 原 repo 的 origin/dev → 分支 mw2，版本 f2bc9516，2026-10-20）
 *   2. 副本裡 `pnpm install --frozen-lockfile`
 *   3. 副本裡放三個擷取專用檔（不進任何 repo）：
 *        vite.mw2.config.ts  ＝ 原 vite.config.ts 拿掉 VitePWA（service worker 會擋掉 page.route）
 *        mw2-pwa-stub.ts     ＝ `export const registerSW = () => () => {}`
 *        .env.mw2            ＝ VITE_API_URL="http://localhost:4210/"、VITE_WS_URL="ws://localhost:4210/"、VITE_ENV=local
 *   4. `pnpm exec vite --config vite.mw2.config.ts --mode mw2 --port 4200 --strictPort --host 127.0.0.1`
 *   5. `node tools/capture/projects/cadasu-saas.mjs`（all｜shots｜video｜fixtures｜debug <path> <name>）
 *      做完把 vite 關掉。:4210 上沒有任何服務，只是讓 API 與前端不同源，方便整個攔掉。
 *
 * Mock／假資料（全部在這支檔裡）：
 *   - REST：Playwright `page.route('http://localhost:4210/**')`，HANDLERS 表逐條回假資料；沒列到的回 `{status:'success',data:{}}`。
 *   - WebSocket（智能助手）：`page.routeWebSocket`，收到使用者訊息後照腳本送 start_asking → reasoning → stream → complete_message。
 *   - 工程圖：下面的產生器畫的 13 張合成圖（PNG 存在 _raw/cadasu-saas/fixtures/），不是任何真實圖面。
 *   - 公司「示範精密工業」、人名、供應商、價格、email（.example 網域）全部是編的。
 *   - 產品只有淺色主題，所以用 colorScheme: 'light'。介面語言 zh-TW（localStorage i18nextLng）。
 */
import { mkdirSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { openPage, shot, record, finish, RAW_ROOT } from '../lib.mjs'

/**
 * cadasu-saas 的假工程圖產生器（MW-2）。
 *
 * 畫面上所有工程圖都是這支程式畫的合成圖（法蘭、階梯軸、座板、襯套四種參數化零件），
 * 不是任何真實客戶的圖面。圖框公司名一律「示範精密工業 DEMO PRECISION」。
 * 每張圖同時回傳尺寸標註的像素框（dims），mock API 拿來當「AI 辨識出的標註」，
 * 所以畫面上的標註框會剛好套在圖上的尺寸文字上。
 */

const SHEET = { w: 2000, h: 1414 }

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')

function ctx() {
  const o = []
  const dims = []
  const FONT = 26
  const tw = (t) => [...String(t)].reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? FONT : FONT * 0.6), 0)
  const line = (x1, y1, x2, y2, cls = 'v') => o.push(`<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`)
  const circle = (cx, cy, r, cls = 'v') => o.push(`<circle class="${cls}" cx="${cx}" cy="${cy}" r="${r}"/>`)
  const rect = (x, y, w, h, cls = 'v') => o.push(`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>`)
  const path = (d, cls = 'v') => o.push(`<path class="${cls}" d="${d}"/>`)
  const text = (x, y, t, { size = FONT, anchor = 'middle', rot = 0, cls = 't' } = {}) =>
    o.push(`<text class="${cls}" x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${esc(t)}</text>`)
  const arrow = (x, y, dir) => {
    // dir: 'l' | 'r' | 'u' | 'd'，箭頭尖端在 (x,y)
    const a = 16, b = 5
    const p = { l: [[a, -b], [a, b]], r: [[-a, -b], [-a, b]], u: [[-b, a], [b, a]], d: [[-b, -a], [b, -a]] }[dir]
    o.push(`<polygon class="a" points="${x},${y} ${x + p[0][0]},${y + p[0][1]} ${x + p[1][0]},${y + p[1][1]}"/>`)
  }
  const add = (t, x1, y1, x2, y2, type) => dims.push({ text: t, x1: Math.round(x1), y1: Math.round(y1), x2: Math.round(x2), y2: Math.round(y2), type })

  /** 水平尺寸：量 x1..x2，尺寸線在 y，延伸線從 yRef 拉過來 */
  const dimH = (x1, x2, y, yRef, t, type = 'linear') => {
    const s = y < yRef ? -1 : 1
    line(x1, yRef + s * 8, x1, y + s * 12, 'd'); line(x2, yRef + s * 8, x2, y + s * 12, 'd')
    line(x1, y, x2, y, 'd'); arrow(x1, y, 'l'); arrow(x2, y, 'r')
    const w = tw(t)
    const cx = w + 20 > Math.abs(x2 - x1) ? x1 - w / 2 - 24 : (x1 + x2) / 2
    if (cx < x1) line(cx - w / 2, y, x1, y, 'd')
    text(cx, y - 10, t)
    add(t, cx - w / 2 - 6, y - 10 - FONT, cx + w / 2 + 6, y - 2, type)
  }
  /** 垂直尺寸：量 y1..y2，尺寸線在 x，延伸線從 xRef 拉過來；文字轉 90° */
  const dimV = (y1, y2, x, xRef, t, type = 'linear') => {
    const s = x < xRef ? -1 : 1
    line(xRef + s * 8, y1, x + s * 12, y1, 'd'); line(xRef + s * 8, y2, x + s * 12, y2, 'd')
    line(x, y1, x, y2, 'd'); arrow(x, y1, 'u'); arrow(x, y2, 'd')
    const cy = (y1 + y2) / 2, w = tw(t)
    text(x - 10, cy, t, { rot: -90 })
    add(t, x - 10 - FONT, cy - w / 2 - 6, x - 2, cy + w / 2 + 6, type)
  }
  /** 引線標註：從 (x,y) 拉到 (tx,ty) 再接一段水平線，文字在水平線上 */
  const leader = (x, y, tx, ty, t, type = 'diameter') => {
    const w = tw(t), right = tx >= x
    line(x, y, tx, ty, 'd'); line(tx, ty, tx + (right ? w + 16 : -(w + 16)), ty, 'd')
    const ang = Math.atan2(ty - y, tx - x)
    o.push(`<polygon class="a" points="${x},${y} ${x + 16 * Math.cos(ang - 0.3)},${y + 16 * Math.sin(ang - 0.3)} ${x + 16 * Math.cos(ang + 0.3)},${y + 16 * Math.sin(ang + 0.3)}"/>`)
    const x0 = right ? tx + 8 : tx - w - 8
    text(x0, ty - 10, t, { anchor: 'start' })
    add(t, x0 - 6, ty - 10 - FONT, x0 + w + 6, ty - 2, type)
  }
  const center = (cx, cy, r) => { line(cx - r, cy, cx + r, cy, 'c'); line(cx, cy - r, cx, cy + r, 'c') }
  const hatch = (x, y, w, h, id) => {
    o.push(`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})">`)
    for (let k = -h; k < w + h; k += 14) line(x + k, y + h, x + k + h, y, 'h')
    o.push('</g>')
  }
  const note = (x, y, lines) => lines.forEach((l, i) => {
    text(x, y + i * 38, l, { anchor: 'start', size: 24 })
    if (i > 0) add(l, x - 6, y + i * 38 - 26, x + tw(l) * 0.93 + 6, y + i * 38 + 8, 'note')
  })
  const symbol = (x, y, t) => { // 表面粗糙度符號
    path(`M${x - 14},${y - 24} L${x},${y} L${x + 24},${y - 40} L${x + 70},${y - 40}`, 'd')
    text(x + 46, y - 46, t, { size: 20 })
    add(`Ra ${t}`, x - 18, y - 70, x + 74, y + 4, 'roughness')
  }
  return { o, dims, line, circle, rect, path, text, dimH, dimV, leader, center, hatch, note, symbol }
}

function frame(c, meta) {
  const { w, h } = SHEET
  c.rect(30, 30, w - 60, h - 60, 'f'); c.rect(60, 60, w - 120, h - 120, 'f2')
  for (let i = 1; i < 8; i++) { const x = 60 + ((w - 120) / 8) * i; c.line(x, 30, x, 60, 'd'); c.line(x, h - 60, x, h - 30, 'd') }
  for (let i = 0; i < 8; i++) { const x = 60 + ((w - 120) / 8) * (i + 0.5); c.text(x, 54, String(8 - i), { size: 18 }); c.text(x, h - 36, String(8 - i), { size: 18 }) }
  ;['D', 'C', 'B', 'A'].forEach((z, i) => { const y = 60 + ((h - 120) / 4) * (i + 0.5); c.text(45, y + 6, z, { size: 18 }); c.text(w - 45, y + 6, z, { size: 18 }) })
  // 標題欄
  const bx = w - 60 - 700, by = h - 60 - 230
  c.rect(bx, by, 700, 230, 'f2')
  const rows = [0, 58, 116, 174, 230]
  rows.slice(1, 4).forEach((r) => c.line(bx, by + r, bx + 700, by + r, 'd'))
  c.line(bx + 110, by, bx + 110, by + 230, 'd'); c.line(bx + 380, by + 58, bx + 380, by + 230, 'd'); c.line(bx + 480, by + 58, bx + 480, by + 230, 'd')
  const cell = (r, lab, val, lab2, val2) => {
    const y = by + rows[r] + 38
    c.text(bx + 55, y, lab, { size: 20, cls: 'tl' })
    c.text(bx + 126, y, val, { size: 24, anchor: 'start' })
    if (lab2) { c.text(bx + 430, y, lab2, { size: 20, cls: 'tl' }); c.text(bx + 496, y, val2, { size: 22, anchor: 'start' }) }
  }
  cell(0, '品名', `${meta.productName}　${meta.productNameEn}`)
  cell(1, '圖號', meta.drawingNumber, '材質', meta.material)
  cell(2, '表面處理', meta.surfaceTreatment, '比例', meta.scale)
  cell(3, '設計', meta.designer, '版次', `${meta.revision}　單位 mm`)
  c.text(bx + 350, by - 16, '示範精密工業 DEMO PRECISION　第三角法', { size: 20, cls: 'tl' })
  c.note(90, h - 60 - 200, ['注意事項：', '1. 未註明公差依 JIS B 0405-m', '2. 未註明倒角 C0.5', `3. ${meta.noteLine}`])
}

function flange(c, p) {
  const s = p.s, cx = 560, cy = 560
  const R = (p.D / 2) * s, r = (p.d / 2) * s, pr = (p.pcd / 2) * s, hr = (p.hole / 2) * s
  c.circle(cx, cy, R); c.circle(cx, cy, r); c.circle(cx, cy, pr, 'c'); c.circle(cx, cy, (p.hub / 2) * s, 'v2')
  c.center(cx, cy, R + 40)
  for (let i = 0; i < p.n; i++) {
    const a = (Math.PI * 2 * i) / p.n - Math.PI / 2 + (p.n % 2 ? 0 : Math.PI / p.n)
    const x = cx + pr * Math.cos(a), y = cy + pr * Math.sin(a)
    c.circle(x, y, hr); c.line(x - hr - 10, y, x + hr + 10, y, 'c'); c.line(x, y - hr - 10, x, y + hr + 10, 'c')
  }
  const a0 = -Math.PI / 2 + (p.n % 2 ? 0 : Math.PI / p.n)
  c.leader(cx + pr * Math.cos(a0) + hr * 0.7, cy + pr * Math.sin(a0) - hr * 0.7, cx + R * 0.72 + 40, cy - R - 60, `${p.n}-Ø${p.hole} 貫穿`, 'hole')
  c.leader(cx - pr * 0.72, cy + pr * 0.72, cx - R - 30, cy + R + 50, `PCD Ø${p.pcd}`, 'diameter')
  c.dimH(cx - R, cx + R, cy - R - 130, cy - R + R, `Ø${p.D}`, 'diameter')
  c.dimH(cx - r, cx + r, cy + R + 110, cy, `Ø${p.d} H7`, 'diameter')
  // 剖面（右）
  const sx = 1240, t = p.t * s, hh = p.hubH * s, hubR = (p.hub / 2) * s
  c.rect(sx, cy - R, t, 2 * R); c.rect(sx + t, cy - hubR, hh, 2 * hubR)
  c.hatch(sx, cy - R, t, R - r, 'h1'); c.hatch(sx, cy + r, t, R - r, 'h2')
  c.hatch(sx + t, cy - hubR, hh, hubR - r, 'h3'); c.hatch(sx + t, cy + r, hh, hubR - r, 'h4')
  c.line(sx, cy - r, sx + t + hh, cy - r); c.line(sx, cy + r, sx + t + hh, cy + r)
  c.line(sx - 40, cy, sx + t + hh + 40, cy, 'c')
  c.dimH(sx, sx + t, cy - R - 70, cy - R, `${p.t} ±0.05`, 'linear')
  c.dimH(sx, sx + t + hh, cy - R - 140, cy - R, `${p.t + p.hubH}`, 'linear')
  c.dimV(cy - hubR, cy + hubR, sx + t + hh + 110, sx + t + hh, `Ø${p.hub} h6`, 'diameter')
  c.dimV(cy - R, cy + R, sx - 90, sx, `Ø${p.D} -0.1`, 'diameter')
  c.symbol(sx + t + hh / 2, cy - hubR, '1.6')
  c.text(sx + (t + hh) / 2, cy + R + 70, 'SECTION A-A', { size: 24 })
}

function shaft(c, p) {
  const s = p.s, y0 = 520
  let x = 240
  const total = p.steps.reduce((a, b) => a + b.l, 0)
  const x0 = x
  p.steps.forEach((st, i) => {
    const w = st.l * s, hh = (st.d / 2) * s
    c.rect(x, y0 - hh, w, 2 * hh)
    if (i === 0) c.dimV(y0 - hh, y0 + hh, x - 80, x, `Ø${st.d}${st.fit || ''}`, 'diameter')
    else if (i === p.steps.length - 1) c.dimV(y0 - hh, y0 + hh, x + w + 90, x + w, `Ø${st.d}${st.fit || ''}`, 'diameter')
    else c.leader(x + w / 2, y0 - hh, x + w / 2 + 50, y0 - hh - 150 - (i % 4) * 30, `Ø${st.d}${st.fit || ''}`, 'diameter')
    c.dimH(x, x + w, y0 + 250 + 0, y0 + hh, `${st.l}`, 'linear')
    if (st.key) { // 鍵槽
      const kw = st.key.l * s, kh = st.key.w * s
      c.path(`M${x + w / 2 - kw / 2 + kh / 2},${y0 - kh / 2} h${kw - kh} a${kh / 2},${kh / 2} 0 0 1 0,${kh} h${-(kw - kh)} a${kh / 2},${kh / 2} 0 0 1 0,${-kh} z`)
      c.leader(x + w / 2 + kw / 4, y0 + kh / 2, x + w / 2 + 70, y0 + 170, `鍵槽 ${st.key.w}×${st.key.l} N9`, 'keyway')
    }
    x += w
  })
  c.line(x0 - 50, y0, x + 50, y0, 'c')
  c.dimH(x0, x, y0 + 340, y0 + 250, `${total} ±0.1`, 'linear')
  c.symbol(x0 + p.steps[0].l * s * 0.5, y0 - (p.steps[0].d / 2) * s, '0.8')
  // 端視圖
  const ex = 1640, er = (Math.max(...p.steps.map((q) => q.d)) / 2) * s * 1.0
  c.circle(ex, y0, er); c.circle(ex, y0, (p.steps[0].d / 2) * s, 'v2'); c.center(ex, y0, er + 40)
  c.leader(ex + er * 0.7, y0 - er * 0.7, ex + er * 0.7 + 50, y0 - er - 70, `C1`, 'chamfer')
  c.leader(ex - er * 0.2, y0, ex - er - 40, y0 + er + 60, `中心孔 A2`, 'note')
}

function plate(c, p) {
  const s = p.s, x0 = 300, y0 = 250, w = p.w * s, h = p.h * s
  c.rect(x0, y0, w, h)
  const m = p.margin * s, hr = (p.hole / 2) * s
  const pts = [[x0 + m, y0 + m], [x0 + w - m, y0 + m], [x0 + m, y0 + h - m], [x0 + w - m, y0 + h - m]]
  pts.forEach(([x, y]) => { c.circle(x, y, hr); c.circle(x, y, hr * 1.6, 'v2'); c.line(x - hr * 2.2, y, x + hr * 2.2, y, 'c'); c.line(x, y - hr * 2.2, x, y + hr * 2.2, 'c') })
  // 中央長孔 + 定位銷孔
  const sw = p.slot.l * s, sh = p.slot.w * s, cx = x0 + w / 2, cy = y0 + h / 2
  c.path(`M${cx - sw / 2 + sh / 2},${cy - sh / 2} h${sw - sh} a${sh / 2},${sh / 2} 0 0 1 0,${sh} h${-(sw - sh)} a${sh / 2},${sh / 2} 0 0 1 0,${-sh} z`)
  c.line(cx - sw / 2 - 30, cy, cx + sw / 2 + 30, cy, 'c'); c.line(cx, y0 - 30, cx, y0 + h + 30, 'c')
  const pr = (p.pin / 2) * s
  ;[[cx - sw / 2 - 60, cy - h / 4], [cx + sw / 2 + 60, cy + h / 4]].forEach(([x, y]) => { c.circle(x, y, pr); c.line(x - pr - 10, y, x + pr + 10, y, 'c'); c.line(x, y - pr - 10, x, y + pr + 10, 'c') })
  c.dimH(x0, x0 + w, y0 - 120, y0, `${p.w} ±0.1`, 'linear')
  c.dimH(x0 + m, x0 + w - m, y0 - 60, y0 + m, `${p.w - 2 * p.margin} ±0.02`, 'linear')
  c.dimV(y0, y0 + h, x0 - 130, x0, `${p.h} ±0.1`, 'linear')
  c.dimV(y0 + m, y0 + h - m, x0 - 65, x0 + m, `${p.h - 2 * p.margin} ±0.02`, 'linear')
  c.dimH(cx - sw / 2, cx + sw / 2, cy + sh / 2 + 70, cy + sh / 2, `${p.slot.l}`, 'linear')
  c.leader(pts[1][0] + hr * 0.7, pts[1][1] - hr * 0.7, pts[1][0] + 90, pts[1][1] - 120 + 40, `4-Ø${p.hole} 沉頭 Ø${Math.round(p.hole * 1.6)}`, 'hole')
  c.leader(cx + sw / 2 + 60 + pr * 0.7, cy + h / 4 + pr * 0.7, x0 + w + 70, cy + h / 4 + 90, `2-Ø${p.pin} H7 銷孔`, 'hole')
  c.leader(cx + sw / 4, cy - sh / 2, cx + sw / 4 + 60, cy - sh / 2 - 70, `R${p.slot.w / 2}`, 'radius')
  // 側視圖
  const sx = x0 + w + 420, t = p.t * s
  c.rect(sx, y0, t, h); c.hatch(sx, y0, t, h, 'h1')
  c.dimH(sx, sx + t, y0 - 60, y0, `${p.t}`, 'linear')
  c.symbol(sx + t, y0 + h / 2, '3.2')
  c.text(x0 + w / 2, y0 + h + 150, '⏥ 0.05', { size: 26 })
  c.rect(x0 + w / 2 - 70, y0 + h + 118, 140, 44, 'd')
}

function bushing(c, p) {
  const s = p.s, cx = 520, cy = 540
  const R = (p.D / 2) * s, r = (p.d / 2) * s, fr = (p.flange / 2) * s
  c.circle(cx, cy, fr); c.circle(cx, cy, R, 'v2'); c.circle(cx, cy, r); c.center(cx, cy, fr + 40)
  c.leader(cx + r * 0.7, cy - r * 0.7, cx + fr + 30, cy - fr - 40, `Ø${p.d} H7`, 'diameter')
  c.dimH(cx - fr, cx + fr, cy + fr + 110, cy, `Ø${p.flange}`, 'diameter')
  // 油溝
  c.path(`M${cx - r},${cy} q${r},${-r * 0.5} ${2 * r},0`, 'v2')
  const sx = 1180, L = p.L * s, ft = p.ft * s
  c.rect(sx, cy - fr, ft, 2 * fr); c.rect(sx + ft, cy - R, L - ft, 2 * R)
  c.hatch(sx, cy - fr, ft, fr - r, 'h1'); c.hatch(sx, cy + r, ft, fr - r, 'h2')
  c.hatch(sx + ft, cy - R, L - ft, R - r, 'h3'); c.hatch(sx + ft, cy + r, L - ft, R - r, 'h4')
  c.line(sx, cy - r, sx + L, cy - r); c.line(sx, cy + r, sx + L, cy + r); c.line(sx - 40, cy, sx + L + 40, cy, 'c')
  c.dimH(sx, sx + L, cy - fr - 130, cy - fr, `${p.L} ±0.1`, 'linear')
  c.dimH(sx, sx + ft, cy - fr - 65, cy - fr, `${p.ft}`, 'linear')
  c.dimV(cy - R, cy + R, sx + L + 100, sx + L, `Ø${p.D} r6`, 'diameter')
  c.dimV(cy - fr, cy + fr, sx - 90, sx, `Ø${p.flange}`, 'diameter')
  c.leader(sx + L, cy - R, sx + L + 60, cy - R - 90, 'C1', 'chamfer')
  c.symbol(sx + ft + (L - ft) / 2, cy - R, '0.8')
  c.text(sx + L / 2, cy + fr + 70, 'SECTION A-A', { size: 24 })
}

const KINDS = { flange, shaft, plate, bushing }

/** 回傳 { svg, dims }；dims 是像素座標（原點左上、整張圖 2000×1414） */
function drawSheet(meta) {
  const c = ctx()
  frame(c, meta)
  KINDS[meta.kind](c, meta.params)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET.w}" height="${SHEET.h}" viewBox="0 0 ${SHEET.w} ${SHEET.h}">
<style>
  .v{fill:none;stroke:#111;stroke-width:3.2}.v2{fill:none;stroke:#111;stroke-width:1.6}
  .d{fill:none;stroke:#222;stroke-width:1.3}.c{fill:none;stroke:#444;stroke-width:1.1;stroke-dasharray:22 6 4 6}
  .h{stroke:#555;stroke-width:1}.f{fill:none;stroke:#111;stroke-width:2}.f2{fill:none;stroke:#111;stroke-width:3.5}
  .a{fill:#111;stroke:none}
  text{font-family:"Helvetica Neue","PingFang TC","Noto Sans TC",Arial,sans-serif;fill:#111}.tl{fill:#444}
</style>
<rect width="100%" height="100%" fill="#fff"/>
${c.o.join('\n')}
</svg>`
  return { svg, dims: c.dims }
}

/** 12 張示範圖（品名、圖號、材質都是編的） */
const DRAWINGS = [
  { id: 2412, kind: 'flange', productName: '軸承座法蘭', productNameEn: 'BEARING FLANGE', drawingNumber: 'DP-FL-2408-A', partNumber: 'FL-2408', material: 'S45C', surfaceTreatment: '黑染', heatTreatment: '調質 HRC 28–32', scale: '1:1', revision: 'C', designer: '林書豪', weight: '2.84 kg', noteLine: '孔位位置度 Ø0.05', params: { s: 2.5, D: 240, d: 88, pcd: 176, n: 6, hole: 11, t: 18, hub: 130, hubH: 42 } },
  { id: 2411, kind: 'shaft', productName: '傳動主軸', productNameEn: 'DRIVE SHAFT', drawingNumber: 'DP-SH-3201-B', partNumber: 'SH-3201', material: 'SCM440', surfaceTreatment: '研磨', heatTreatment: '高週波 HRC 52–56', scale: '1:2', revision: 'B', designer: '陳怡君', weight: '6.12 kg', noteLine: '軸頸同心度 0.01', params: { s: 3.1, steps: [{ d: 30, l: 60, fit: ' k6' }, { d: 40, l: 45 }, { d: 55, l: 120, fit: ' h6', key: { w: 10, l: 70 } }, { d: 40, l: 45 }, { d: 30, l: 80, fit: ' k6' }] } },
  { id: 2410, kind: 'plate', productName: '馬達安裝座板', productNameEn: 'MOTOR MOUNT PLATE', drawingNumber: 'DP-PL-1105-A', partNumber: 'PL-1105', material: 'A6061-T6', surfaceTreatment: '白色陽極', heatTreatment: '—', scale: '1:1', revision: 'A', designer: '林書豪', weight: '0.96 kg', noteLine: '銳邊去毛邊 R0.2', params: { s: 3.4, w: 260, h: 180, t: 15, margin: 20, hole: 9, pin: 8, slot: { l: 90, w: 24 } } },
  { id: 2409, kind: 'bushing', productName: '導套', productNameEn: 'GUIDE BUSHING', drawingNumber: 'DP-BU-0612-A', partNumber: 'BU-0612', material: 'C3604', surfaceTreatment: '無', heatTreatment: '—', scale: '2:1', revision: 'A', designer: '王柏翰', weight: '0.21 kg', noteLine: '內孔真圓度 0.005', params: { s: 5.2, D: 60, d: 40, flange: 80, L: 70, ft: 10 } },
  { id: 2408, kind: 'flange', productName: '軸承端蓋', productNameEn: 'BEARING END CAP', drawingNumber: 'DP-FL-2396-B', partNumber: 'FL-2396', material: 'SUS304', surfaceTreatment: '噴砂', heatTreatment: '—', scale: '1:1', revision: 'B', designer: '陳怡君', weight: '1.37 kg', noteLine: '密封面 Ra 1.6', params: { s: 3.0, D: 200, d: 62, pcd: 160, n: 4, hole: 9, t: 14, hub: 100, hubH: 30 } },
  { id: 2407, kind: 'plate', productName: '滑塊底板', productNameEn: 'SLIDER BASE', drawingNumber: 'DP-PL-1098-C', partNumber: 'PL-1098', material: 'SS400', surfaceTreatment: '無電解鎳', heatTreatment: '—', scale: '1:1', revision: 'C', designer: '王柏翰', weight: '1.82 kg', noteLine: '底面平面度 0.03', params: { s: 3.0, w: 300, h: 200, t: 12, margin: 25, hole: 11, pin: 10, slot: { l: 120, w: 30 } } },
  { id: 2406, kind: 'shaft', productName: '導柱', productNameEn: 'GUIDE PILLAR', drawingNumber: 'DP-SH-3188-A', partNumber: 'SH-3188', material: 'SUJ2', surfaceTreatment: '硬鉻電鍍', heatTreatment: 'HRC 58–62', scale: '1:1', revision: 'A', designer: '林書豪', weight: '1.05 kg', noteLine: '表面硬鉻厚度 10μm', params: { s: 3.6, steps: [{ d: 25, l: 40, fit: ' m6' }, { d: 32, l: 20 }, { d: 25, l: 220, fit: ' g6', key: { w: 6, l: 50 } }, { d: 20, l: 30 }] } },
  { id: 2405, kind: 'bushing', productName: '定位環', productNameEn: 'LOCATING RING', drawingNumber: 'DP-BU-0598-B', partNumber: 'BU-0598', material: 'S45C', surfaceTreatment: '黑染', heatTreatment: 'HRC 40–45', scale: '1:1', revision: 'B', designer: '陳怡君', weight: '0.58 kg', noteLine: '外徑與內孔同心度 0.02', params: { s: 4.2, D: 70, d: 50, flange: 100, L: 60, ft: 14 } },
  { id: 2404, kind: 'flange', productName: '聯軸器法蘭', productNameEn: 'COUPLING FLANGE', drawingNumber: 'DP-FL-2371-A', partNumber: 'FL-2371', material: 'FCD450', surfaceTreatment: '防鏽塗裝', heatTreatment: '—', scale: '1:2', revision: 'A', designer: '王柏翰', weight: '4.40 kg', noteLine: '動平衡 G6.3', params: { s: 2.2, D: 280, d: 70, pcd: 220, n: 8, hole: 13, t: 22, hub: 120, hubH: 50 } },
  { id: 2403, kind: 'plate', productName: '感測器固定板', productNameEn: 'SENSOR BRACKET', drawingNumber: 'DP-PL-1077-A', partNumber: 'PL-1077', material: 'A5052', surfaceTreatment: '黑色陽極', heatTreatment: '—', scale: '2:1', revision: 'A', designer: '林書豪', weight: '0.18 kg', noteLine: '外觀面不得刮傷', params: { s: 4.0, w: 200, h: 140, t: 8, margin: 16, hole: 7, pin: 6, slot: { l: 70, w: 18 } } },
  { id: 2402, kind: 'shaft', productName: '滾輪心軸', productNameEn: 'ROLLER SPINDLE', drawingNumber: 'DP-SH-3160-C', partNumber: 'SH-3160', material: 'SCM415', surfaceTreatment: '研磨', heatTreatment: '滲碳 HRC 58–62', scale: '1:1', revision: 'C', designer: '陳怡君', weight: '2.30 kg', noteLine: '滲碳深度 0.8–1.2', params: { s: 3.3, steps: [{ d: 35, l: 50, fit: ' js6' }, { d: 50, l: 160, fit: ' h7', key: { w: 12, l: 80 } }, { d: 42, l: 40 }, { d: 35, l: 70, fit: ' js6' }] } },
  { id: 2399, kind: 'flange', productName: '軸承座法蘭', productNameEn: 'BEARING FLANGE', drawingNumber: 'DP-FL-2408-A', fileSuffix: '_revB', partNumber: 'FL-2408', material: 'S45C', surfaceTreatment: '黑染', heatTreatment: '調質 HRC 28–32', scale: '1:1', revision: 'B', designer: '林書豪', weight: '2.91 kg', noteLine: '孔位位置度 Ø0.1', params: { s: 2.5, D: 240, d: 85, pcd: 176, n: 6, hole: 9, t: 16, hub: 130, hubH: 42 } },
  { id: 2401, kind: 'bushing', productName: '軸套', productNameEn: 'SLEEVE', drawingNumber: 'DP-BU-0577-A', partNumber: 'BU-0577', material: 'SUS303', surfaceTreatment: '鈍化', heatTreatment: '—', scale: '2:1', revision: 'A', designer: '王柏翰', weight: '0.33 kg', noteLine: '內孔 Ra 0.8', params: { s: 5.0, D: 56, d: 38, flange: 76, L: 80, ft: 12 } },
]

// ═════════════════════════ 擷取腳本本體 ═════════════════════════


const SLUG = 'cadasu-saas'
const APP = process.env.CADASU_SAAS_URL || 'http://127.0.0.1:4200'
const API = 'http://localhost:4210' // 沒有東西在聽；全部由 page.route 回假資料
const FIX = join(RAW_ROOT, SLUG, 'fixtures')
const SHEETS = Object.fromEntries(DRAWINGS.map((d) => [d.id, { meta: d, ...drawSheet(d) }]))

async function buildFixtures() {
  mkdirSync(FIX, { recursive: true })
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: SHEET.w, height: SHEET.h } })
  for (const d of DRAWINGS) {
    await p.setContent(`<body style="margin:0">${SHEETS[d.id].svg}</body>`)
    await p.screenshot({ path: join(FIX, `${d.id}.png`) })
    await p.setViewportSize({ width: 500, height: 354 })
    await p.setContent(`<body style="margin:0"><div style="zoom:0.25">${SHEETS[d.id].svg}</div></body>`)
    await p.screenshot({ path: join(FIX, `${d.id}.thumb.png`) })
    await p.setViewportSize({ width: SHEET.w, height: SHEET.h })
  }
  await b.close()
}

// ───────────── 假資料 ─────────────

const BUSINESS = { id: 3, tier: 2, name: '示範精密工業', codeName: 'demo-precision', modulePriority: 'drawing', defaultCurrency: 'TWD', enable_watermark: false, quotas: null }
const USER = { id: 7, username: '林書豪', email: 'shuhao.lin@demo-precision.example', is_superuser: false, business: BUSINESS, watermark_exempt: true, screenshot_protection_enabled: false, blur_protection_enabled: false, has_submitted_contact_form: true }
const MODULES = ['chatbot-pro', 'toolbox', 'drawing', 'supplier_management', 'order_management', 'drawing_comparison', 'permission_management', 'balloon-auto', 'auto-annotation', 'similar_search']
const MODELS = ['api.view_chatroom', 'api.add_chatroom', 'api.add_drawing', 'api.view_drawing', 'api.change_drawing', 'api.delete_drawing', 'api.view_supplier', 'api.add_supplier', 'api.change_supplier', 'api.view_order', 'api.add_order', 'api.view_drawingcomparison', 'api.add_drawingcomparison', 'api.manage_settings', 'api.view_inquiryrecord', 'api.add_inquiryrecord', 'api.view_quoterecord']

const img = (id) => `${API}/media/demo/${id}.png`
const thumb = (id) => `${API}/media/demo/${id}.thumb.png`
const day = (n) => new Date(Date.UTC(2026, 9, 28 - n, 2, 30)).toISOString()

const drawingRow = (d, i) => ({
  id: d.id, uploader: 7, owner: 3, fileName: `${d.drawingNumber}${d.fileSuffix || ''}.pdf`, originalFile: `${API}/media/demo/${d.drawingNumber}.pdf`,
  image: img(d.id), thumbnail: thumb(d.id), removeWatermarkImage: img(d.id),
  drawingNumber: d.drawingNumber, productName: d.productName, partNumber: d.partNumber, material: d.material,
  treatment: d.surfaceTreatment, surfaceTreatment: d.surfaceTreatment, heatTreatment: d.heatTreatment, scale: d.scale, unit: 'mm',
  weight: d.weight, hardness: '', quantity: '1', designer: d.designer, revision: d.revision, remark: d.noteLine, manufacturer: '',
  specification: '', batchNumber: '', projection_method: '第三角法', generalTolerance: 'JIS B 0405-m',
  celeryTaskStatus: 'SUCCESS', convertImageTaskStatus: 2, segmentImageTaskStatus: 2, extractTableTaskStatus: 2, segmentAnnotationTaskStatus: 2, gridDetectionTaskStatus: 2,
  has_auto_annotation: true, has_auto_balloon: true, has_region_annotation: false, analysisGeneration: 1,
  createdAt: day(i * 2), updatedAt: day(i * 2), revisions: [], revisionChainId: `chain-${d.id}`, nextRevisionId: null, custom_fields: {},
  ownerLogo: null, ownerDefaultDrawingFrame: null, ownerFrameRenderMode: 'default',
})
const ROWS = DRAWINGS.map(drawingRow)
const rowById = (id) => ROWS.find((r) => String(r.id) === String(id)) || ROWS[0]

const FIELD_LABELS = { fileName: '檔名', partNumber: '料號', drawingNumber: '圖號', productName: '品名', revision: '版次', material: '材質', surfaceTreatment: '表面處理', heatTreatment: '熱處理', weight: '重量', designer: '設計者', scale: '比例', projection_method: '角法', unit: '單位', generalTolerance: '一般公差', remark: '備註' }
const FIELD_CONFIG = { fields: Object.entries(FIELD_LABELS).map(([name, label], i) => ({ name, label, visible: true, order: i + 1 })), visible_fields: Object.keys(FIELD_LABELS), field_labels: FIELD_LABELS }
const SESSIONS = [
  { id: 501, name: '軸承座法蘭相似件與歷史報價', last_active_at: day(0), preview: '找到 2 張相似的法蘭…' },
  { id: 502, name: '傳動主軸版次差異比對', last_active_at: day(1), preview: 'B 版把鍵槽長度由 60 改為 70…' },
  { id: 503, name: '導套品檢表', last_active_at: day(3), preview: '已產生 11 個球標…' },
  { id: 504, name: '馬達安裝座板翻譯成日文', last_active_at: day(6), preview: '已翻譯 13 處標註…' },
]
const listing = (ids) => ({ page: 'listing', items: ids.map((id) => { const r = rowById(id); return { type: 'drawing', data: { id: r.id, display_name: r.fileName, thumbnail: r.thumbnail, drawingNumber: r.drawingNumber, productName: r.productName } } }) })
const CHAT = [
  { id: 1, context: 'c1', sender: 'user', render: null, version: 'v2', metadata: null, tool_outputs: null, timestamp: day(0), files: {},
    content: '幫我找跟 DP-FL-2408-A 相似的工程圖，整理之前的詢價紀錄。' },
  { id: 2, context: 'c2', sender: 'bot', render: null, version: 'v2', metadata: null, timestamp: day(0), files: {},
    reasoning_history: [{ status: 'get_drawing_info', text: '辨識圖面：軸承座法蘭 DP-FL-2408-A，S45C，6-Ø11 孔' }, { status: 'get_similar_drawing', text: '以影像特徵＋規格比對圖庫 1,836 張圖' }, { status: 'query_price_record', text: '查詢相似件的詢價紀錄' }],
    tool_outputs: [{ tool: 'get_similar_drawing', should_open_action_panel: true, message: '找到 2 張相似工程圖', metadata: listing([2408, 2404, 2405]) }],
    content: '在圖庫裡找到 **2 張高度相似**的法蘭，另有 1 張外形接近的定位環可以參考：\n\n| 圖號 | 品名 | 材質 | 相似度 | 最近詢價（單價／數量） |\n|---|---|---|---|---|\n| DP-FL-2396-B | 軸承端蓋 | SUS304 | 94% | NT$1,180／50 件 |\n| DP-FL-2371-A | 聯軸器法蘭 | FCD450 | 88% | NT$960／100 件 |\n| DP-BU-0598-B | 定位環 | S45C | 71% | NT$1,420／20 件 |\n\n**差異重點**\n- DP-FL-2396-B 是 4 孔、厚度 14 mm，外徑小 40 mm，加工工序與這張幾乎相同。\n- DP-FL-2371-A 是鑄件（FCD450），單價不適合直接比。\n\n以 50 件估算，這張的合理單價區間約 **NT$1,250–1,400**。需要我把這三張並排比對尺寸差異嗎？' },
]
const perm = (attachment, price, access, download) => ({ attachment: { access: attachment }, price: { access: price }, drawing: { access, download } })
const ROLES = [
  { id: 1, name: '管理者', description: '全部功能與權限設定', isDefault: false, userCount: 2, permissions: perm('full', 'full', 'full', 'original') },
  { id: 2, name: '業務', description: '可看圖與報價，下載只給加浮水印的版本', isDefault: false, userCount: 4, permissions: perm('full', 'full', 'readonly', 'edited') },
  { id: 3, name: '品管', description: '製作品檢表、看圖，不看價格', isDefault: false, userCount: 3, permissions: perm('full', 'hidden', 'full', 'edited') },
  { id: 4, name: '現場', description: '只能看圖，不能下載、不看價格與附件', isDefault: true, userCount: 9, permissions: perm('hidden', 'hidden', 'readonly', 'disabled') },
  { id: 5, name: '外包協力廠', description: '只看被分享的圖面', isDefault: false, userCount: 2, permissions: perm('readonly', 'hidden', 'readonly', 'disabled') },
]
const flat = (r) => ({ attachment: r.permissions.attachment.access, price: r.permissions.price.access, drawing: r.permissions.drawing })
const SETTINGS_USERS = [
  ['林書豪', 'shuhao.lin', 1, true], ['陳怡君', 'yichun.chen', 1, true], ['王柏翰', 'bohan.wang', 2, false], ['張雅婷', 'yating.chang', 2, false], ['黃冠宇', 'kuanyu.huang', 2, false],
  ['吳佩珊', 'peishan.wu', 3, false], ['蔡承恩', 'chengen.tsai', 3, false], ['許家豪', 'chiahao.hsu', 4, false],
].map(([username, mail, role, isAdmin], i) => ({ id: 7 + i, username, email: `${mail}@demo-precision.example`, isAdmin, isPermissionManager: isAdmin, role: { id: role, name: ROLES[role - 1].name }, effectivePermissions: flat(ROLES[role - 1]) }))

/** 版次比對：拿兩張假圖的尺寸文字逐一對，文字不同的就是差異，框直接用產生器給的像素框 */
function diffOf(idA, idB) {
  const A = SHEETS[idA], B = SHEETS[idB]
  const box = (d) => ({ x: d.x1 - 8, y: d.y1 - 6, width: d.x2 - d.x1 + 16, height: d.y2 - d.y1 + 12 })
  const val = (d) => {
    const tol = d.text.match(/±\s*([\d.]+)/)
    const nominal = (d.text.match(/Ø[\d.]+/) || d.text.replace(/^\d+[.-]\s*/, '').match(/[\d.]+/) || [null])[0]
    return { text: d.text, nominal, upper_tolerance: tol ? `+${tol[1]}` : null, lower_tolerance: tol ? `-${tol[1]}` : null }
  }
  const differences = A.dims.map((d, i) => [d, B.dims[i]]).filter(([a, b]) => b && a.text !== b.text)
    .map(([a, b], i) => ({ id: i + 1, type: 'content_change', reason: '', image1_value: val(a), image2_value: val(b), image1_box: box(a), image2_box: box(b) }))
  return {
    is_structural_change: false, summary: `共 ${differences.length} 處尺寸變更：孔徑、內孔與厚度縮小，位置度公差放寬。外形與孔數不變。`, differences, total_differences: differences.length,
    image1_id: idA, image2_id: idB, image1_dimensions: { width: SHEET.w, height: SHEET.h }, image2_dimensions: { width: SHEET.w, height: SHEET.h },
    drawing1_info: { id: idA, fileName: rowById(idA).fileName }, drawing2_info: { id: idB, fileName: rowById(idB).fileName },
  }
}
const cmpInfo = (id) => { const r = rowById(id); return { id: r.id, fileName: r.fileName, drawingNumber: r.drawingNumber, originalFile: r.originalFile, image: r.image } }
const COMPARISONS = [[2399, 2412, 2, 0], [2408, 2404, 2, 3], [2411, 2402, 2, 5], [2410, 2407, 1, 0], [2409, 2405, 2, 9]].map(([a, b, status, d], i) => ({
  id: 300 - i, batch_id: `batch-${300 - i}`, source: 1, status, drawing1_info: cmpInfo(a), drawing2_info: cmpInfo(b), result: status === 2 ? diffOf(a, b) : null, error_message: null, createdAt: day(d), updatedAt: day(d),
}))
const similarOf = (id) => {
  const me = rowById(id), kind = SHEETS[me.id].meta.kind
  const same = ROWS.filter((r) => r.id !== me.id && SHEETS[r.id].meta.kind === kind)
  const others = ROWS.filter((r) => r.id !== me.id && SHEETS[r.id].meta.kind !== kind).slice(0, 2)
  return [...same, ...others].map((r, i) => ({
    id: 7000 + i, score: [0.94, 0.88, 0.71, 0.63][i] ?? 0.6, source: 'clip', llm_passed: i < same.length,
    drawing: { id: r.id, thumbnail: r.thumbnail, image: r.image, drawingNumber: r.drawingNumber, fileName: r.fileName, originalFile: r.originalFile, material: r.material, celeryTaskStatus: 'SUCCESS' },
    latestInquiry: i < 3 ? [{ id: 800 + i, supplier: { id: 40 + i, name: ['鉅昇精機', '立揚金屬加工', '宏達熱處理'][i] }, price: String([1180, 960, 1420][i]), currency: 'TWD', quantity: [50, 100, 20][i], date: day(20 + i * 31).slice(0, 10), isOrdered: i === 0, remark: '' }] : [],
  }))
}
const ok = (data) => ({ status: 'success', data, error: null })
const PAGE1 = (n) => ({ currentPage: 1, totalPages: 1, totalItems: n })

const TYPE_LABEL = { linear: '線性尺寸', diameter: '直徑', hole: '孔', radius: '半徑', chamfer: '倒角', keyway: '鍵槽', roughness: '表面粗糙度', note: '註記' }
/** 把假圖上的尺寸文字框轉成「AI 辨識出的標註」 */
function annotationsOf(id) {
  const sheet = SHEETS[id] || SHEETS[DRAWINGS[0].id]
  const T = { linear: 'length', hole: 'hole_annotation', keyway: 'other_annotation', roughness: 'Ra' }
  return sheet.dims.filter((d) => d.type !== 'note').map((d, i) => {
    const tol = d.text.match(/±\s*([\d.]+)/)
    const minus = d.text.match(/\s-([\d.]+)$/)
    const vertical = d.y2 - d.y1 > d.x2 - d.x1
    const num = d.text.match(/[\d.]+/)
    const value = d.text.replace(/\s*±\s*[\d.]+/, '').replace(/\s-[\d.]+$/, '')
    return {
      id: id * 100 + i, active: true, drawingSegment: id * 10, order_number: i + 1,
      annotation_type: T[d.type] || d.type, annotation_type_display: TYPE_LABEL[d.type] || d.type,
      text: d.text, dimension_value: value, value: num ? Number(num[0]) : null,
      tolerance_plus: tol ? `+${tol[1]}` : minus ? '0' : null, tolerance_minus: tol ? `-${tol[1]}` : minus ? `-${minus[1]}` : null, depth: null, quantity: (d.text.match(/^(\d+)-/) || [])[1] || '1',
      x1: String(d.x1), y1: String(d.y1), x2: String(d.x2), y2: String(d.y2),
      abs_x1: vertical ? Math.round((d.x1 + d.x2) / 2) + 14 : d.x1 - 16, abs_y1: vertical ? d.y1 - 36 : Math.round((d.y1 + d.y2) / 2) - 8, abs_x2: d.x2, abs_y2: d.y2,
      dim_x1: d.x1, dim_y1: d.y1, dim_x2: d.x2, dim_y2: d.y2, yolo_x1: d.x1, yolo_y1: d.y1, yolo_x2: d.x2, yolo_y2: d.y2,
      multidrawingsOrder: 0, is_balloon: true, balloon_order_number: i + 1, balloon_source: 'auto',
      metric_rotation: null, metric_width: null, metric_height: null,
    }
  })
}
const ZONE = (x, y) => 'DCBA'[Math.min(3, Math.floor(((y - 60) / (SHEET.h - 120)) * 4))] + String(8 - Math.min(7, Math.floor(((x - 60) / (SHEET.w - 120)) * 8)))
const balloonsOf = (id) => annotationsOf(id).filter((a) => a.is_balloon).map((a, i) => ({
  id: a.id, balloon_order_number: i + 1, balloon_source: 'auto', annotation_type: a.annotation_type, dimension_value: a.dimension_value, text: a.text,
  tolerance_plus: a.tolerance_plus, tolerance_minus: a.tolerance_minus, quantity: a.quantity, order_number: a.order_number, multidrawingsOrder: 0,
  abs_x1: a.abs_x1, abs_y1: a.abs_y1, location: ZONE(a.dim_x1, a.dim_y1),
}))

const SUPPLIERS = [
  ['鉅昇精機', 'JS-001', '車銑複合、研磨'], ['宏達熱處理', 'HD-014', '調質、高週波、滲碳'], ['永豐表面處理', 'YF-022', '陽極、無電解鎳、黑染'],
  ['立揚金屬加工', 'LY-031', 'CNC 銑削、線切割'], ['東興鑄造', 'DX-045', '球墨鑄鐵、灰口鑄鐵'], ['安捷量測', 'AJ-052', '三次元量測、校正'],
].map(([name, code, services], i) => ({ id: 40 + i, name, company_code: code, company_phone: '', contact_name: '', contact_phone: '', services: services.split('、'), custom_data: {}, is_active: true, registered_by_self: i === 3, business: 3, created_at: day(60 + i * 9), updated_at: day(10 + i) }))
const INQUIRIES = [
  [0, 1280, 50, 6, true, '含黑染，交期 14 天'], [3, 1350, 50, 6, false, '不含表面處理'], [0, 1420, 20, 96, true, '首批試作'], [3, 1190, 100, 130, false, '量產報價'],
].map(([s, price, quantity, d, isOrdered, remark], i) => ({ id: 900 + i, supplier: SUPPLIERS[s], price, currency: 'TWD', quantity, date: day(d).slice(0, 10), isOrdered, remark, confirmation_status: 'confirmed' }))
const QUOTES = [[1980, 50, 4, '客戶 A（示範）'], [2150, 20, 92, '客戶 A（示範）']].map(([price, quantity, d, customer], i) => ({ id: 950 + i, price, currency: 'TWD', quantity, date: day(d).slice(0, 10), isOrdered: i === 1, customer, remark: '', confirmation_status: 'confirmed' }))

/** method + path 正規式 → 回應。依序比對，第一個中的就用。 */
const HANDLERS = [
  ['GET', /\/auth\/checkAuthenticated$/, () => ({ isAuthenticated: true, user: USER })],
  ['GET', /\/auth\/module-permissions$/, () => ok({ module_permissions: MODULES, model_permissions: MODELS, download_permissions: { canDownloadOriginal: true, canDownloadEdited: true }, resource_permissions: { attachment: 'full', price: 'full', drawing: { access: 'full', download: 'original' } } })],
  ['GET', /\/auth\/get_CSRF$/, () => ({ csrfToken: 'demo' })],
  ['GET', /\/auth\/user_session\//, () => ok({ is_active: true })],
  ['GET', /\/quota\/\d+$/, () => ok({ id: 1, totalQuota: 5000, monthlyQuota: 600, usedMonthlyQuota: 214, usedTotalQuota: 1836, startDate: '2026-10-01T00:00:00Z' })],
  ['GET', /\/api\/v1\/drawing$/, (u) => {
    const q = (u.searchParams.get('search') || '').toLowerCase()
    const rows = q ? ROWS.filter((r) => [r.drawingNumber, r.productName, r.material, r.partNumber].join(' ').toLowerCase().includes(q)) : ROWS
    return ok({ drawing: rows, pagination: { currentPage: 1, totalItems: q ? rows.length : 1836, totalPages: q ? 1 : 31 } })
  }],
  ['GET', /\/api\/v1\/drawing\/(\d+)$/, (u, m) => ok(rowById(m[1]))],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/multidrawings$/, () => ok({ multidrawings: [], pagination: PAGE1(0) })],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/annotations$/, (u, m) => ok({ annotation: annotationsOf(m[1]), pagination: PAGE1(annotationsOf(m[1]).length) })],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/balloons$/, (u, m) => ok({ balloons: balloonsOf(m[1]) })],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/translations$/, () => ok({ translation: [], pagination: PAGE1(0) })],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/imageEditorJSON$/, () => ok({ imageeditorjson: [], pagination: PAGE1(0) })],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/drawingFrames$/, () => ok({ drawingframe: [], pagination: PAGE1(0) })],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/inquiries$/, () => ok({ inquiryrecord: INQUIRIES, pagination: PAGE1(INQUIRIES.length) })],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/quotes$/, () => ok({ quoterecord: QUOTES, pagination: PAGE1(QUOTES.length) })],
  ['GET', /\/api\/v1\/suppliers$/, () => ok({ supplier: SUPPLIERS, pagination: PAGE1(SUPPLIERS.length) })],
  ['GET', /\/api\/v1\/business\/me\/frames$/, () => ok([])],
  ['GET', /\/api\/v1\/settings\/users$/, () => ok({ users: SETTINGS_USERS })],
  ['GET', /\/api\/v1\/roles$/, () => ok({ roles: ROLES })],
  ['GET', /\/api\/v1\/drawing-comparison$/, () => ok({ drawingComparison: COMPARISONS, pagination: PAGE1(COMPARISONS.length) })],
  ['GET', /\/api\/v1\/drawing-comparison\/(\d+)$/, (u, m) => ok(COMPARISONS.find((c) => c.id === +m[1]) || COMPARISONS[0])],
  ['GET', /\/api\/v1\/pro-chat\/chatrooms$/, () => ok({ items: SESSIONS })],
  ['POST', /\/api\/v1\/pro-chat\/chatrooms$/, () => ok(SESSIONS[0])],
  ['GET', /\/api\/v1\/pro-chat\/chatrooms\/(\d+)\/messages$/, (u) => ({ status: 'success', data: Number(u.searchParams.get('offset') || 0) === 0 ? chatState : [] })],
  ['GET', /\/api\/v1\/business\/\d+\/drawing-field-config$/, () => ok(FIELD_CONFIG)],
  ['GET', /\/api\/v2\/drawing\/(\d+)\/similar-drawing$/, (u, m) => ok(similarOf(m[1]))],
  ['GET', /\/api\/v1\/suppliers\/(\d+)$/, (u, m) => ok(SUPPLIERS.find((x) => x.id === +m[1]) || SUPPLIERS[0])],
  ['GET', /\/api\/v1\/drawing\/(\d+)\/similar_drawing$/, () => ok([])],
]

/** ProChat 目前這個 session 的歷史訊息；錄影時先清空，串流演完再補上 */
let chatState = CHAT
const unhandled = new Set()
async function mockApi(page, opts = {}) {
  await page.addInitScript(() => {
    localStorage.setItem('i18nextLng', 'zh-TW')
    localStorage.setItem('deviceId', 'demo-device')
    localStorage.setItem('userId', '7')
    for (const k of ['OSLO_BALLOON_TOOLTIP_GLOBAL_DISMISS', 'OSLO_BALLOON_MULTISELECT_HINT_GLOBAL_DISMISS']) localStorage.setItem(k, '1')
  })
  await page.route(`${API}/**`, async (route) => {
    const req = route.request()
    const u = new URL(req.url())
    const p = u.pathname.replace(/\/{2,}/g, '/')
    const cors = { 'access-control-allow-origin': new URL(APP).origin, 'access-control-allow-credentials': 'true', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    if (p.startsWith('/media/demo/')) {
      const f = join(FIX, p.split('/').pop())
      if (existsSync(f)) return route.fulfill({ body: readFileSync(f), contentType: 'image/png', headers: cors })
      return route.fulfill({ status: 404, headers: cors })
    }
    for (const [method, re, fn] of HANDLERS) {
      if (method !== req.method()) continue
      const m = p.replace(/\/$/, '').match(re)
      if (m) return route.fulfill({ json: fn(u, m, req), headers: cors })
    }
    const key = `${req.method()} ${p}`
    if (!unhandled.has(key)) { unhandled.add(key); if (process.env.DEBUG) console.log('[unmocked]', key, u.search.replace(/fields%5B%5D=[A-Za-z_0-9]+&?/g, '').slice(0, 120), (req.postData() || '').slice(0, 160)) }
    return route.fulfill({ json: ok({}), headers: cors })
  })
  // ProChat 的 WebSocket：連得上、ping 不回；收到使用者訊息就照 wsScript 演一段串流回覆
  await page.routeWebSocket(/localhost:4210/, (ws) => {
    ws.onMessage(async (raw) => {
      let msg; try { msg = JSON.parse(raw) } catch { return }
      if (msg.type !== 'message' || !opts.wsScript) return
      await opts.wsScript(msg, (o) => ws.send(JSON.stringify({ chatRoom: msg.chatRoom, ...o })))
    })
  })
  // 開發模式的 React Query devtools 浮鈕不要入鏡
  page.on('load', () => page.addStyleTag({ content: '.tsqd-parent-container{display:none!important}' }).catch(() => {}))
}

// ───────────── 主流程 ─────────────

const mode = process.argv[2] || 'all'
if (!existsSync(join(FIX, `${DRAWINGS[0].id}.thumb.png`)) || mode === 'fixtures') await buildFixtures()

if (mode === 'debug') {
  // node cadasu-saas.mjs debug <path> <name> [js to eval]
  const { browser, page } = await openPage({ kind: 'web', colorScheme: 'light' })
  await mockApi(page)
  page.on('pageerror', (e) => console.log('[pageerror]', String(e).slice(0, 300)))
  await page.goto(APP + process.argv[3])
  await page.waitForTimeout(4000)
  if (process.argv[5]) { await eval(`(async()=>{${process.argv[5]}})()`); await page.waitForTimeout(1500) }
  const out = join(RAW_ROOT, SLUG, 'debug', `${process.argv[4] || 'x'}.png`)
  mkdirSync(join(RAW_ROOT, SLUG, 'debug'), { recursive: true })
  await page.screenshot({ path: out, scale: 'css' })
  console.log(out, page.url())
  await finish(browser)
}

if (mode === 'all' || mode === 'shots') {
  const { browser, page } = await openPage({ kind: 'web', colorScheme: 'light' }) // 產品只有淺色主題
  await mockApi(page)
  const go = async (path, ready) => { await page.goto(APP + path); await page.getByText(ready).first().waitFor(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1200) }

  // 01 品檢表：AI 把尺寸標註轉成球標＋品檢表（封面）
  await go('/drawings/2412', '品檢表')
  await page.getByText('品檢表').first().click()
  await page.getByText('下載品檢表').waitFor()
  await page.locator('input[type=range]').fill('64')
  await page.waitForTimeout(1200)
  await shot(page, SLUG, 1, 'inspection-sheet')

  // 02 工程圖管理：圖庫列表
  await go('/drawings', 'DP-FL-2408-A.pdf')
  await shot(page, SLUG, 2, 'drawing-library')

  // 03 智能助手：找相似圖＋整理詢價
  await go('/pro-chat', '差異重點')
  await shot(page, SLUG, 3, 'ai-assistant')

  // 04 圖面＋AI 從圖框讀出的工程圖資訊
  await go('/drawings/2411', '工程圖資訊')
  await page.getByText('工程圖資訊').first().click()
  await page.getByText('圖面基本資訊').waitFor()
  await page.waitForTimeout(800)
  await shot(page, SLUG, 4, 'drawing-info')

  // 05 版次比對：兩版圖面的尺寸差異
  await go('/drawing-comparison', '檢視')
  await page.getByText('檢視').first().click()
  await page.getByText('標註差異').waitFor()
  await page.waitForTimeout(1500)
  await shot(page, SLUG, 5, 'revision-compare')

  // 06 設定：帳號與角色權限
  await go('/settings', '帳號管理')
  await shot(page, SLUG, 6, 'access-control')
  await finish(browser)
}

if (mode === 'all' || mode === 'video') {
  const QUESTION = CHAT[0].content
  const bot = CHAT[1]
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const wsScript = async (msg, send) => {
    send({ type: 'start_asking', message: '思考中' })
    await sleep(500)
    for (const step of bot.reasoning_history) {
      send({ type: 'reasoning', status: step.status, message: step.text })
      await sleep(750)
      send({ type: 'reasoning_archived', status: step.status, message: step.text })
    }
    const chars = [...bot.content]
    for (let i = 0; i < chars.length; i += 6) { send({ type: 'stream', message: chars.slice(i, i + 6).join('') }); await sleep(45) }
    const reply = { ...bot, context: `${msg.context}-bot`, tool_outputs: [], files: {} }
    chatState = [{ ...CHAT[0], content: QUESTION, context: msg.context, files: {} }, reply]
    send({ type: 'complete_message', content: bot.content, context: reply.context, sender: 'bot', timestamp: reply.timestamp, tool_outputs: [], version: 'v2', reasoning_history: bot.reasoning_history, files: [] })
  }
  chatState = []
  await record({ kind: 'web' }, SLUG, 7, 'flow-ai-search', async (page) => {
    await page.waitForTimeout(600)
    await page.getByPlaceholder('輸入內容').click()
    await page.keyboard.type(QUESTION, { delay: 35 })
    await page.waitForTimeout(350)
    await page.keyboard.press('Enter')
    await page.getByText('需要我把這三張並排比對尺寸差異嗎').waitFor({ timeout: 20000 })
    await page.waitForTimeout(1800)
  }, {
    colorScheme: 'light',
    prepare: async (page) => { await mockApi(page, { wsScript }); await page.goto(`${APP}/pro-chat`); await page.getByPlaceholder('輸入內容').waitFor(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1200) },
    maxSeconds: 12,
  })
  chatState = CHAT
}
