#!/usr/bin/env node
/**
 * MW-31 手機破版檢查（production build）：固定元素（航程讀數、打招呼、收集計數、通知、IRIS 泡泡、頂列）不可以壓到面板的字；
 * 每個面板都要能讀到最後一行；沒有橫向溢出。
 *   npm run build && node tools/perf/mobile-overlap.mjs
 *   JOBS=2 同時開幾頁（機器忙時調小）
 *   DIST=<別的輸出資料夾>  驗別的版本   SIZES=393x852,1440x900   LANGS=zh,en   SHOTS=<資料夾> 存每一站截圖
 * 三種看法：停在進出場途中的位置、停在每一站（母星三個分頁）、真的觸控手勢（慢、快、來回）期間逐幀取樣。
 * 有任何一項不過就 exit 1。需要先 `cd tools/capture && npm install`。
 */
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const PORT = Number(process.env.PORT ?? 5198)
const SIZES = (process.env.SIZES ?? '393x852,393x660,375x553,360x740,1440x900').split(',').map((x) => x.split('x').map(Number))
const LANGS = (process.env.LANGS ?? 'zh,en').split(',')
const SHOTS = process.env.SHOTS
const base = `http://localhost:${PORT}/`
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', ...(process.env.DIST ? ['--outDir', process.env.DIST] : [])], { cwd: ROOT, stdio: 'ignore' })
process.on('exit', () => server.kill('SIGTERM'))
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 300))
}

/** 在頁面裡跑：window.__hits() 回傳這一刻的重疊 */
function install() {
  const alpha = (e) => {
    let o = 1
    for (let n = e; n; n = n.parentElement) {
      const c = getComputedStyle(n)
      if (c.display === 'none' || c.visibility === 'hidden') return 0
      o *= Number(c.opacity)
      if (o < 0.05) return 0
    }
    return o
  }
  const FIXED = { readout: '.readout', greet: '.life-greet', counter: '.egg-counter', toast: '.egg-toast', bubble: '.guide-bubble.is-on', brand: '.topbar__brand', actions: '.topbar__actions > *' }
  const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
  const clipOf = (el) => {
    // 字實際看得到的範圍：一路上會裁切的祖先取交集
    const c = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
    for (let n = el; n && n.tagName !== 'MAIN'; n = n.parentElement) {
      if (getComputedStyle(n).overflowY === 'visible') continue
      const r = n.getBoundingClientRect()
      c.left = Math.max(c.left, r.left)
      c.top = Math.max(c.top, r.top)
      c.right = Math.min(c.right, r.right)
      c.bottom = Math.min(c.bottom, r.bottom)
    }
    return c
  }
  window.__hits = () => {
    // 頂列有不透明的底時，內容是從它後面經過（跟一般固定頂列一樣），不算壓到
    const bar = document.querySelector('.topbar')
    const backed = bar && Number(getComputedStyle(bar, '::before').opacity) > 0.85 && getComputedStyle(bar, '::before').content !== 'none'
    const fixed = Object.entries(FIXED).flatMap(([name, sel]) =>
      [...document.querySelectorAll(sel)].map((e) => ({ name, r: e.getBoundingClientRect(), a: alpha(e) })).filter((f) => f.a > 0.15 && f.r.width > 0 && !(backed && (f.name === 'brand' || f.name === 'actions' || f.r.bottom < 68))),
    )
    const out = []
    // 星座圖只在手機查（頂列壓到星星的名字）；桌機它佔滿右半邊，按鈕落在空白處很正常
    for (const g of document.querySelectorAll(`main .glass, main .belt-list, main .launch__copy${innerWidth < 900 ? ', main .constellation__map' : ''}`)) {
      const gr = g.getBoundingClientRect()
      const near = fixed.filter((f) => area(f.r, gr) > 30)
      if (!near.length || alpha(g) < 0.15) continue
      const w = document.createTreeWalker(g, NodeFilter.SHOW_TEXT)
      const hit = new Map(near.map((f) => [f, '']))
      while (w.nextNode()) {
        const t = w.currentNode
        if (!t.data.trim() || t.parentElement.closest('.sr-only')) continue
        const rg = document.createRange()
        rg.selectNodeContents(t)
        for (const q of rg.getClientRects()) {
          for (const f of near) {
            if (hit.get(f) || area(f.r, q) < 12) continue
            const c = clipOf(t.parentElement)
            const seen = { left: Math.max(q.left, c.left), top: Math.max(q.top, c.top), right: Math.min(q.right, c.right), bottom: Math.min(q.bottom, c.bottom) }
            if (seen.right > seen.left && seen.bottom > seen.top && area(f.r, seen) > 12 && alpha(t.parentElement) > 0.3) hit.set(f, t.data.trim().slice(0, 20))
          }
        }
      }
      for (const [f, text] of hit) out.push({ f: f.name, panel: (g.getAttribute('class') ?? '').split(' ').pop(), text, box: Math.round(area(f.r, gr)) })
    }
    // 底部那一排連面板的框都不可以碰；其他只看字
    return out.filter((h) => h.text || ['readout', 'greet', 'toast', 'bubble'].includes(h.f))
  }
  /** 目前在場的面板能不能讀到最後一行：把裡面的捲動容器捲到底，最後一個字要在面板的可見範圍內 */
  window.__lastLine = () => {
    const bad = []
    for (const g of document.querySelectorAll('main .glass, main .belt-list')) {
      const r = g.getBoundingClientRect()
      if (alpha(g) < 0.5 || r.bottom < 0 || r.top > innerHeight) continue
      const boxes = [g, ...g.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1)
      const was = boxes.map((e) => e.scrollTop)
      boxes.forEach((e) => (e.scrollTop = 1e6))
      const w = document.createTreeWalker(g, NodeFilter.SHOW_TEXT)
      let last = null
      while (w.nextNode()) {
        const t = w.currentNode
        if (!t.data.trim() || t.parentElement.closest('.sr-only') || alpha(t.parentElement) < 0.4) continue
        if (t.parentElement.closest('.works-tags')) continue // 刻意只留一行
        const rg = document.createRange()
        rg.selectNodeContents(t)
        const q = rg.getBoundingClientRect()
        if (q.width > 0 && (!last || q.bottom > last.q.bottom)) last = { q, t }
      }
      const bg = g.querySelector(':scope > .glass__bg')?.getBoundingClientRect() ?? r
      if (last) {
        const c = clipOf(last.t.parentElement)
        const limit = Math.min(c.bottom, r.bottom, bg.bottom, innerHeight)
        if (last.q.bottom > limit + 2) bad.push(`${g.className.split(' ').pop()}「${last.t.data.trim().slice(0, 16)}」差 ${Math.round(last.q.bottom - limit)}px`)
      }
      boxes.forEach((e, i) => (e.scrollTop = was[i]))
    }
    return bad
  }
  /** 頂列與底部那一排有沒有超出畫面左右 */
  window.__outside = () =>
    Object.entries(FIXED).flatMap(([name, sel]) =>
      [...document.querySelectorAll(sel)].filter((e) => alpha(e) > 0.15 && !e.getAnimations().some((x) => x.playState === 'running')).map((e) => [name, e.getBoundingClientRect()]).filter(([, r]) => r.width > 0 && (r.left < -1 || r.right > innerWidth + 1)).map(([name, r]) => `${name} 超出 ${Math.round(Math.max(-r.left, r.right - innerWidth))}px`),
    )
  window.__watch = () => {
    const seen = {}
    let frames = 0
    let on = true
    const tick = () => {
      if (!on) return
      frames++
      for (const h of window.__hits()) {
        const k = `${window.__voyage.state.sectorId}/${h.f}`
        const e = (seen[k] ??= { frames: 0, text: '', s: Math.round(window.__voyage.state.raw) })
        e.frames++
        e.text ||= h.text
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    return () => {
      on = false
      return { frames, seen }
    }
  }
}

let failed = 0
const report = (ok, title, note) => {
  if (!ok) failed++
  console.log(ok ? 'PASS' : 'FAIL', title, note ? `— ${note}` : '')
}
const fmt = (m) => Object.entries(m).map(([k, v]) => `${k}×${v.n ?? v.frames}${v.text ? `「${v.text}」` : ''}`).join('  ')

const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const jobs = SIZES.flatMap(([w, h]) => LANGS.map((lang) => ({ w, h, lang })))
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { w, h, lang } = job
      const mobile = w < 900
      const tag = `${w}x${h} ${lang}`
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile })
      const page = await ctx.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 160)))
      await page.addInitScript((l) => localStorage.setItem('preferred-language', l), lang)
      await page.goto(`${base}voyage.html?debug=1&life-hour=12&tier=${mobile ? 'mid' : 'high'}`)
      await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
      await page.addStyleTag({ content: '.debug{display:none!important}' })
      await page.evaluate(install)
      await page.waitForTimeout(4000)
      // 找到過彩蛋，頂列那顆計數才會出現（截圖上的 3/14）
      await page.evaluate(() => ['konami', 'console', 'dizzy'].forEach((e) => window.__life?.store.findEgg(e)))
      const info = await page.evaluate(() => {
        const s = window.__voyage.state
        return { vh: s.vhPx, max: s.layout.maxVh, sectors: s.layout.sectors.map((x) => [x.id, x.pinStartVh, x.pinEndVh]), stations: s.layout.stations.map((x) => [x.key, x.atVh]) }
      })
      const at = (s) => page.evaluate((y) => window.scrollTo(0, y), Math.max(0, Math.min(info.max, s)) * info.vh)
      const add = (m, hits, where) => hits.forEach((x) => {
        const e = (m[`${where}/${x.f}`] ??= { n: 0, text: '' })
        e.n++
        e.text ||= x.text
      })

      const mid = {}
      let over = 0
      for (const [id, a, b] of info.sectors) {
        for (const s of [a - 18, a - 12, a - 6, a - 3, a - 1, b + 1, b + 4, b + 10, b + 18]) {
          if (s < 0 || s > info.max) continue
          await at(s)
          await page.waitForTimeout(420)
          add(mid, await page.evaluate(() => window.__hits()), id)
          over = Math.max(over, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
        }
      }
      report(!Object.keys(mid).length, `${tag} 停在進出場途中不重疊`, fmt(mid))
      report(over <= 0, `${tag} 沒有橫向溢出`, over > 0 ? `${over}px` : '')

      const rest = {}
      const cut = []
      const outside = new Set()
      const dir = SHOTS && join(SHOTS, `${w}x${h}-${lang}`)
      if (dir) mkdirSync(dir, { recursive: true })
      const stop = async (name) => {
        add(rest, await page.evaluate(() => window.__hits()), name)
        for (const x of await page.evaluate(() => window.__outside())) outside.add(x)
        cut.push(...(await page.evaluate(() => window.__lastLine())).map((x) => `${name}：${x}`))
        if (dir) await page.screenshot({ path: join(dir, `${name}.jpg`), type: 'jpeg', quality: 78 })
      }
      for (const [key, s] of info.stations) {
        await at(s)
        await page.waitForTimeout(2200)
        await stop(key)
        if (key === 'origin') {
          for (let i = 1; i < 3; i++) {
            await page.evaluate((i) => document.querySelectorAll('.origin__tab')[i]?.click(), i)
            await page.waitForTimeout(900)
            await stop(`origin-${i + 1}`)
          }
          await page.evaluate(() => document.querySelectorAll('.origin__tab')[0]?.click())
        }
        if (mobile && key === 'trail') {
          const n = await page.locator('.trail__tick').count()
          for (let i = 1; i < n; i++) {
            await page.evaluate((i) => document.querySelectorAll('.trail__tick')[i]?.click(), i)
            await page.waitForTimeout(600)
            await stop(`trail-${i + 1}`)
          }
        }
        if (key === 'constellation') {
          const n = await page.locator('.constellation__tab').count()
          for (let i = 1; i < n; i++) {
            await page.evaluate((i) => document.querySelectorAll('.constellation__tab')[i]?.click(), i)
            await page.waitForTimeout(600)
            await stop(`constellation-${i + 1}`)
          }
        }
      }
      report(!Object.keys(rest).length, `${tag} 停站不重疊`, fmt(rest))
      report(!outside.size, `${tag} 頂列與底部那一排沒有超出畫面`, [...outside].join('；'))
      report(!cut.length, `${tag} 每個面板讀得到最後一行`, cut.slice(0, 6).join('；'))

      if (mobile) {
        const cdp = await ctx.newCDPSession(page)
        const swipe = (vh, speed) =>
          cdp.send('Input.synthesizeScrollGesture', { x: Math.round(w / 2), y: Math.round(h * 0.25), yDistance: -Math.round(vh * info.vh), speed, gestureSourceType: 'touch', preventFling: false })
        for (const [name, speed, moves] of [
          ['慢滑', 500, [60, 60, 60]],
          ['快滑', 4000, [160, 160]],
          ['來回滑', 1600, [40, -40, 40, -40, 40]],
        ]) {
          const seen = {}
          let frames = 0
          for (const [, a] of info.sectors.slice(1)) {
            await at(a - 50)
            await page.waitForTimeout(500)
            await page.evaluate(() => (window.__stop = window.__watch()))
            for (const m of moves) await swipe(m, speed)
            await page.waitForTimeout(700)
            const r = await page.evaluate(() => window.__stop())
            frames += r.frames
            for (const [k, v] of Object.entries(r.seen)) {
              const e = (seen[k] ??= { frames: 0, text: '' })
              e.frames += v.frames
              e.text ||= v.text
            }
          }
          report(!Object.keys(seen).length, `${tag} ${name}逐幀不重疊（${frames} 幀）`, fmt(seen))
        }
      }
      report(!errors.length, `${tag} 沒有錯誤訊息`, errors[0])
      await ctx.close()
    }
  }
  await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 2) }, worker))
} finally {
  await browser.close()
}
console.log(failed ? `\n${failed} 項不過` : '\n全部通過')
process.exit(failed ? 1 : 0)
