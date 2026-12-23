#!/usr/bin/env node
/**
 * MW-16 幀率：high／mid／low 三個 tier 各從頭等速滑到尾，量每一幀的間隔（rAF）與 debug 面板（?debug=1）的 fps。
 *   npm run build && node tools/perf/fps.mjs [high|mid|low ...]
 *   BASE=http://localhost:5301 OUT=/tmp/x.json node tools/perf/fps.mjs high   # 量已經在跑的網址（比較改前改後用）
 * Chromium headless＋本機 GPU；每個 tier 跑兩輪：CPU 不降速、CPU 降速（high 2×／mid 4×／low 6×，CDP 的 setCPUThrottlingRate）。
 * 限制：CPU 降速不會讓 GPU 變慢，headless 的 rAF 上限 60；手機真正的幀率要實機看（MW-11）。
 * 預算（DESIGN.md §9）：high 60／mid ≥ 50／low ≥ 30。「達標」＝整趟平均 ≥ 預算（high 取 ≥ 57，rAF 量到的 60 會有零點幾的誤差）。
 * 輸出：docs/redesign/report/fps.json
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { loadavg } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium, devices } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/report')
mkdirSync(out, { recursive: true })
const PORT = 5195
const only = process.argv.slice(2)

const TIERS = {
  high: { context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, budget: 60, pass: 57, throttle: 2 },
  mid: { context: { ...devices['iPhone 14'] }, budget: 50, pass: 50, throttle: 4 },
  low: { context: { ...devices['Pixel 7'] }, budget: 30, pass: 30, throttle: 6 },
}

const server = process.env.BASE ? null : spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
process.on('exit', () => server?.kill('SIGTERM'))
const base = process.env.BASE ? `${process.env.BASE}/` : `http://localhost:${PORT}/`
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 300))
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const runs = []

for (const [tier, cfg] of Object.entries(TIERS)) {
  if (only.length && !only.includes(tier)) continue
  for (const rate of process.env.RATE ? [Number(process.env.RATE)] : [1, cfg.throttle]) {
    const ctx = await browser.newContext(cfg.context)
    const page = await ctx.newPage()
    await page.goto(`${base}voyage.html?debug=1&tier=${tier}`)
    await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
    await page.waitForTimeout(6000) // 開機序列＋3D 載完
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    await page.waitForTimeout(1000)
    const r = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const v = window.__voyage
          const maxPx = document.documentElement.scrollHeight - innerHeight
          const pxPerSec = innerHeight * 0.7 // 每秒 0.7 個畫面，像手在滑
          const frames = [] // [間隔 ms, 區域 id]
          const panel = []
          const readPanel = () => {
            const m = /fps (\d+)\s+calls (\d+)\s+tris ([\d.]+)k/.exec(document.querySelector('.debug__info')?.textContent ?? '')
            if (m) panel.push({ fps: Number(m[1]), calls: Number(m[2]), trisK: Number(m[3]), sector: v.state.sectorId })
          }
          const timer = setInterval(readPanel, 500)
          let last = performance.now()
          const step = (now) => {
            const dt = now - last
            last = now
            frames.push([dt, v.state.sectorId])
            const y = Math.min(maxPx, window.scrollY + (pxPerSec * Math.min(50, dt)) / 1000)
            window.scrollTo(0, y)
            if (y >= maxPx - 0.5) {
              clearInterval(timer)
              resolve({ frames, panel, tierNow: document.documentElement.dataset.tier })
            } else requestAnimationFrame(step)
          }
          requestAnimationFrame((t) => {
            last = t
            requestAnimationFrame(step)
          })
        }),
    )
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    await ctx.close()

    const stat = (list) => {
      const dts = list.map((f) => f[0]).sort((a, b) => a - b)
      const total = dts.reduce((a, b) => a + b, 0)
      const q = (p) => dts[Math.min(dts.length - 1, Math.floor(dts.length * p))]
      return {
        frames: dts.length,
        avgFps: Number(((dts.length * 1000) / total).toFixed(1)),
        p95Ms: Number(q(0.95).toFixed(1)),
        p99Ms: Number(q(0.99).toFixed(1)),
        maxMs: Number(dts[dts.length - 1].toFixed(0)),
        over33Pct: Number(((dts.filter((d) => d > 33.4).length / dts.length) * 100).toFixed(1)),
        over50: dts.filter((d) => d > 50).length,
      }
    }
    const sectors = {}
    for (const id of [...new Set(r.frames.map((f) => f[1]))]) sectors[id] = stat(r.frames.filter((f) => f[1] === id))
    const all = stat(r.frames)
    const panelFps = r.panel.map((p) => p.fps).sort((a, b) => a - b)
    const run = {
      tier,
      cpu: rate,
      budget: cfg.budget,
      pass: all.avgFps >= cfg.pass,
      ...all,
      panel: {
        samples: panelFps.length,
        minFps: panelFps[0],
        medianFps: panelFps[Math.floor(panelFps.length / 2)],
        maxCalls: Math.max(...r.panel.map((p) => p.calls)),
        maxTrisK: Math.max(...r.panel.map((p) => p.trisK)),
      },
      slowestSector: Object.entries(sectors).sort((a, b) => a[1].avgFps - b[1].avgFps)[0]?.[0],
      sectors,
      tierAtEnd: r.tierNow,
    }
    runs.push(run)
    console.log(`${tier} CPU ${rate}×: avg ${run.avgFps} fps（預算 ${cfg.budget}，${run.pass ? '達標' : '未達'}）p95 ${run.p95Ms}ms p99 ${run.p99Ms}ms max ${run.maxMs}ms >33ms ${run.over33Pct}% ｜面板 min ${run.panel.minFps} median ${run.panel.medianFps} calls≤${run.panel.maxCalls} tris≤${run.panel.maxTrisK}k ｜最慢 ${run.slowestSector} ${sectors[run.slowestSector].avgFps}`)
  }
}

writeFileSync(process.env.OUT ?? join(out, 'fps.json'), JSON.stringify({ at: new Date().toISOString(), loadavg: loadavg().map((n) => Number(n.toFixed(1))), browser: browser.version(), runs }, null, 1))
await browser.close()
server?.kill('SIGTERM')
process.exit(0)
