#!/usr/bin/env node
/**
 * MW-24 生態收尾的補充檢查（production build）：小行星帶站。
 *   npm run build && node tools/perf/life-final.mjs
 * - 訊號站的綠色光束（src/sectors/signal/Scene.tsx）在小行星帶看過去時不可以變成一大片綠色楔形（MW-25 截圖左下角那塊）：
 *   光束 14 秒掃一輪，取 9 張截圖算「綠色像素」佔畫面的比例，最大值要 < 2%（修之前約 8–10%）。
 * - 大型相遇（水母群包圍 IRIS）進行中：中景／近景的居民不可以壓在面板上，也不可以蓋到被選中的那顆石頭
 *   （石頭與面板是 DOM、在 canvas 上面；這裡再確認一次層級與居民的螢幕位置）。
 * 輸出：docs/redesign/screens/life-final-belt-*.jpg、docs/features/MW-24_life-final/report/belt.json；有 fail 就 exit 1。用 :5197。
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const shots = join(ROOT, 'docs/redesign/screens')
const reportDir = join(ROOT, 'docs/features/MW-24_life-final/report')
mkdirSync(reportDir, { recursive: true })
const PORT = 5197

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
process.on('exit', () => server.kill('SIGTERM'))
const base = `http://localhost:${PORT}/`
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 300))
}

const results = []
const check = (id, title, pass, note = '') => {
  results.push({ id, title, status: pass ? 'pass' : 'fail', note: String(note).slice(0, 600) })
  console.log(pass ? 'PASS' : 'FAIL', id, title, note ? `— ${String(note).slice(0, 260)}` : '')
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const probe = await ctx.newPage() // 算像素用
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.addInitScript(() => localStorage.setItem('preferred-language', 'en'))
  await page.goto(`${base}?debug=1&tier=high&life-hour=12`)
  await page.waitForFunction(() => !!window.__voyage && !!window.__lifeActors, null, { timeout: 40000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  const go = async (stop, wait) => {
    await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
    await page.waitForTimeout(wait)
  }
  // 先走一遍讓三個 pack 都載好
  for (const stop of ['origin', 'constellation', 'planet-cadasu-pro']) await go(stop, 2500)
  await go('belt', 3000)

  /** 截圖裡「明顯偏綠」的像素比例（g 比 r、b 都高 40 以上） */
  const greenShare = async (buf) =>
    probe.evaluate(async (b64) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob())
      const c = new OffscreenCanvas(img.width, img.height)
      const g = c.getContext('2d')
      g.drawImage(img, 0, 0)
      const d = g.getImageData(0, 0, img.width, img.height).data
      let n = 0
      for (let i = 0; i < d.length; i += 4) if (d[i + 1] - Math.max(d[i], d[i + 2]) > 40) n++
      return n / (d.length / 4)
    }, buf.toString('base64'))

  const overlaps = () =>
    page.evaluate(() => {
      const rect = (el) => {
        const r = el.getBoundingClientRect()
        return { l: r.left, t: r.top, r: r.right, b: r.bottom }
      }
      const panels = [...document.querySelectorAll('main .glass')].filter((el) => !el.closest('[data-absent]') && el.getBoundingClientRect().width > 40).map(rect)
      const rock = document.querySelector('.belt-rock.is-on .belt-rock__body') ?? document.querySelector('.belt-rock.is-on')
      const picked = rock ? rect(rock) : null
      const inside = (a, r, pad = 0) => a.x > r.l + pad && a.x < r.r - pad && a.y > r.t + pad && a.y < r.b - pad
      // vis > 0.25 才算（淡出中的不算）
      const actors = window.__lifeActors().filter((a) => a.layer !== 'far' && a.vis > 0.25 && a.onScreen)
      const canvas = document.querySelector('canvas')
      const z = (el) => Number(getComputedStyle(el).zIndex) || 0
      const main = document.querySelector('main')
      return {
        onPanel: actors.filter((a) => panels.some((p) => inside(a, p, 8))).map((a) => `${a.kind}@${a.x | 0},${a.y | 0} vis ${a.vis.toFixed(2)}`),
        onPicked: picked ? actors.filter((a) => inside(a, picked)).map((a) => `${a.kind}@${a.x | 0},${a.y | 0}`) : [],
        picked: !!picked,
        // 被選中的石頭與面板是不是真的畫在 canvas 上面：那一點最上面的元素不是 canvas
        pickedOnTop: picked ? document.elementFromPoint((picked.l + picked.r) / 2, (picked.t + picked.b) / 2)?.tagName !== 'CANVAS' : false,
        domAboveCanvas: !!canvas && !!main && (canvas.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING ? true : z(main.parentElement ?? main) > z(canvas.parentElement ?? canvas)),
        piece: window.__lifeSetpieceState(),
      }
    })

  const ok = await page.evaluate(() => window.__lifeSetpiece('belt'))
  const samples = []
  const hits = { onPanel: new Set(), onPicked: new Set() }
  let last = null
  let seen = 0
  for (let i = 0; i < 9; i++) {
    await page.waitForTimeout(1600)
    const buf = await page.screenshot({ type: 'png' })
    samples.push(await greenShare(buf))
    last = await overlaps()
    seen = Math.max(seen, last.piece?.visible ?? 0)
    last.onPanel.forEach((s) => hits.onPanel.add(s))
    last.onPicked.forEach((s) => hits.onPicked.add(s))
    if (i === 2 || i === 5) await page.screenshot({ path: join(shots, `life-final-belt-${i === 2 ? 'a' : 'b'}.jpg`), type: 'jpeg', quality: 76 })
  }
  const worst = Math.max(...samples)
  check('BELT-1', '大型相遇（水母群）有發生', !!ok && seen > 0, `最多同時看得到 ${seen} 隻`)
  check('BELT-2', '訊號站的綠色光束不再變成一大片楔形（綠色像素最大值 < 2%）', worst < 0.02, `9 張：${samples.map((s) => (s * 100).toFixed(2) + '%').join(' ')}`)
  check('BELT-3', '大型相遇時中景／近景居民沒有壓在面板上', hits.onPanel.size === 0, [...hits.onPanel].join(' | '))
  check('BELT-4', '沒有居民蓋到被選中的那顆石頭（石頭是 DOM，畫在 canvas 上面）', !!last?.picked && hits.onPicked.size === 0 && last.pickedOnTop, JSON.stringify({ picked: last?.picked, onTop: last?.pickedOnTop, onPicked: [...hits.onPicked] }))
  check('BELT-ERR', 'console 沒有錯', errors.length === 0, errors.join(' ; '))
  writeFileSync(join(reportDir, 'belt.json'), JSON.stringify({ at: new Date().toISOString(), greenShare: samples, results }, null, 1))
  await ctx.close()
} finally {
  await browser.close()
  server.kill('SIGTERM')
}
const failed = results.filter((r) => r.status === 'fail')
console.log(`\n${results.length - failed.length}/${results.length} pass`)
process.exit(failed.length ? 1 : 0)
