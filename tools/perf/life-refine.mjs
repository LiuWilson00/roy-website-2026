#!/usr/bin/env node
/**
 * MW-25 居民精修的前後對照：同站、同角度、同一個時間點（居民的時間用 ?life-t= 固定起點）截圖，再錄一段 15 秒短片。
 *   npm run build && node tools/perf/life-refine.mjs before          改之前（在舊的 build 上跑一次）
 *   npm run build && node tools/perf/life-refine.mjs after [video]   改之後
 * 需要先 `cd tools/capture && npm install`。跑的是 production build（vite preview :5196）。
 * 輸出：docs/redesign/screens/life-refine-<before|after>-<站>.jpg、life-refine-after-<大型相遇>.jpg、life-refine.mp4
 *       docs/features/MW-25_life-refine/report/refine.json（after：每站看得到的居民數、大型相遇有沒有發生、console 錯誤）
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const shots = join(ROOT, 'docs/redesign/screens')
const reportDir = join(ROOT, 'docs/features/MW-25_life-refine/report')
mkdirSync(shots, { recursive: true })
mkdirSync(reportDir, { recursive: true })
const PORT = 5196
const args = process.argv.slice(2)
const phase = args.includes('before') ? 'before' : 'after'
const wantVideo = args.includes('video')
const onlyVideo = args.includes('only-video')

const STOPS = ['launch', 'origin', 'trail', 'constellation', 'planet-cadasu-pro', 'planet-cadasu-saas', 'planet-ghost', 'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'planet-window-seat', 'belt', 'signal']
/** 換場中（沒有面板）的鏡頭：站前幾 vh */
const TRANSITS = [
  ['origin', 40],
  ['trail', 45],
  ['constellation', 40],
  ['planet-ceg-community', 30],
  ['belt', 40],
  ['signal', 40],
]
/** 每一區的大型相遇（after 才有）：window.__lifeSetpiece(id) 直接觸發 */
const SETPIECES = ['launch', 'origin', 'trail', 'constellation', 'works', 'belt', 'signal']
const SETPIECE_STOP = { launch: 'launch', origin: 'origin', trail: 'trail', constellation: 'constellation', works: 'planet-shangliu', belt: 'belt', signal: 'signal' }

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

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const report = existsSync(join(reportDir, 'refine.json')) ? JSON.parse(readFileSync(join(reportDir, 'refine.json'), 'utf8')) : {}
const fails = []
const check = (name, ok, note = '') => {
  if (!ok) fails.push(`${name} ${note}`)
  console.log(`${ok ? '✓' : '✗'} ${name}${note ? ` — ${note}` : ''}`)
  return ok
}

async function open(extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...extra })
  const page = await ctx.newPage()
  const problems = []
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)))
  await page.addInitScript(() => localStorage.setItem('preferred-language', 'en'))
  await page.goto(`${base}voyage.html?debug=1&tier=high`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  await page.waitForFunction(() => !!window.__life && !!window.__lifeActors, null, { timeout: 30000 })
  await page.waitForTimeout(2500)
  return { ctx, page, problems }
}
const go = async (page, stop, wait = 4200) => {
  await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
  await page.waitForTimeout(wait)
}
const visible = (page) => page.evaluate(() => window.__lifeActors().filter((a) => a.vis > 0.5 && a.onScreen).map((a) => a.kind))
const shot = (page, name) => page.screenshot({ path: join(shots, `life-refine-${phase}-${name}.jpg`), type: 'jpeg', quality: 72 })

if (!onlyVideo) {
  const { ctx, page, problems } = await open()
  const counts = {}
  // 先走一遍讓三個 pack 都載好（之後每站的畫面才是穩定的）
  for (const stop of ['origin', 'constellation', 'planet-cadasu-pro']) await go(page, stop, 2500)
  for (const stop of STOPS) {
    await go(page, stop)
    counts[stop] = (await visible(page)).length
    await shot(page, stop)
  }
  for (const [stop, back] of TRANSITS) {
    await go(page, stop, 1500)
    await page.evaluate(
      ({ k, back }) => {
        const v = window.__voyage.state
        window.scrollTo(0, (v.layout.stations.find((s) => s.key === k).atVh - back) * v.vhPx)
      },
      { k: stop, back },
    )
    await page.waitForTimeout(3600)
    counts[`transit-${stop}`] = (await visible(page)).length
    await shot(page, `transit-${stop}`)
  }
  report[phase] = { counts, problems }
  if (phase === 'after') {
    // 每一區的大型相遇：觸發後等它走到畫面中段再截
    const seen = {}
    for (const id of SETPIECES) {
      await go(page, SETPIECE_STOP[id], 2600)
      const ok = await page.evaluate((id) => window.__lifeSetpiece?.(id) ?? false, id)
      await page.waitForTimeout(id === 'constellation' ? 7000 : 5200)
      const state = await page.evaluate(() => window.__lifeSetpieceState?.() ?? null)
      seen[id] = { started: ok, state }
      await shot(page, `setpiece-${id}`)
      check(`大型相遇 ${id}`, !!ok && !!state && state.visible > 0, JSON.stringify(state))
      await page.waitForTimeout(1200)
    }
    report.after.setpieces = seen
    const before = report.before?.counts
    if (before) {
      const more = STOPS.filter((s) => counts[s] > before[s]).length
      check('中景密度：多數站看得到的居民比改之前多', more >= 8, `${more}/14 站變多；before ${JSON.stringify(before)} after ${JSON.stringify(counts)}`)
    }
  }
  check('console 沒有錯', problems.length === 0, problems.slice(0, 3).join(' | '))
  await ctx.close()
}

// 15 秒短片：母星（殖民船升起）→ 航跡（貨船船隊）→ 星雲（星鯨從前方橫越）→ 環帶行星（在地居民）
if (wantVideo || onlyVideo) {
  const tmp = mkdtempSync(join(tmpdir(), 'life-refine-'))
  const { ctx, page } = await open({ recordVideo: { dir: tmp, size: { width: 1440, height: 900 } } })
  for (const stop of ['origin', 'constellation', 'planet-cadasu-pro']) await go(page, stop, 2200)
  const t0 = Date.now()
  await go(page, 'origin', 400)
  await page.evaluate(() => window.__lifeSetpiece?.('origin'))
  await page.waitForTimeout(3300)
  await go(page, 'trail', 400)
  await page.evaluate(() => window.__lifeSetpiece?.('trail'))
  await page.waitForTimeout(3400)
  await go(page, 'constellation', 400)
  await page.evaluate(() => window.__lifeSetpiece?.('constellation'))
  await page.waitForTimeout(4300)
  await go(page, 'planet-shangliu', 400)
  await page.evaluate(() => window.__lifeSetpiece?.('works'))
  await page.waitForTimeout(2900)
  const took = (Date.now() - t0) / 1000
  await ctx.close()
  const webm = readdirSync(tmp).find((f) => f.endsWith('.webm'))
  const r = spawnSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-sseof', `-${Math.min(15, took).toFixed(1)}`, '-i', join(tmp, webm), '-t', '15', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', join(shots, 'life-refine.mp4')],
    { stdio: 'inherit' },
  )
  check('15 秒短片 life-refine.mp4', r.status === 0, `${took.toFixed(1)}s`)
  rmSync(tmp, { recursive: true, force: true })
}

writeFileSync(join(reportDir, 'refine.json'), JSON.stringify(report, null, 1))
await browser.close()
server.kill('SIGTERM')
console.log(fails.length ? `\n${fails.length} 項沒過：\n${fails.join('\n')}` : '\n全部通過')
process.exit(fails.length ? 1 : 0)
