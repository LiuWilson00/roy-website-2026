#!/usr/bin/env node
/**
 * MW-8 Lighthouse：手機（預設節流：慢 4G＋CPU 4×）與桌機各跑一次，對 production build。
 *   npm run build && node tools/perf/lighthouse.mjs [網址]
 * 不給網址就自己起 vite preview（:5199）。需要先 `cd tools/capture && npm install`。
 * 輸出：docs/redesign/report/lighthouse/{mobile,desktop}.html／.json ＋ summary.json（分數、LCP、CLS、TBT、沒過的稽核）。
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const CAPTURE = join(ROOT, 'tools/capture')
const { chromium } = createRequire(CAPTURE + '/')('playwright')
const out = join(ROOT, 'docs/redesign/report/lighthouse')
mkdirSync(out, { recursive: true })

let url = process.argv[2]
let server
if (!url) {
  const PORT = 5199
  server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
  process.on('exit', () => server.kill('SIGTERM'))
  url = `http://localhost:${PORT}/`
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) break
    } catch {
      /* 還沒起來 */
    }
    await new Promise((r) => setTimeout(r, 300))
  }
}

const summary = { url, at: new Date().toISOString(), runs: {} }
for (const mode of ['mobile', 'desktop']) {
  const base = join(out, mode)
  const args = ['lighthouse', url, '--quiet', '--output=json', '--output=html', `--output-path=${base}`, '--only-categories=performance,accessibility,best-practices,seo', '--chrome-flags=--headless=new --use-angle=metal --enable-gpu --ignore-gpu-blocklist']
  if (mode === 'desktop') args.push('--preset=desktop')
  const r = spawnSync('npx', args, { cwd: CAPTURE, stdio: 'inherit', env: { ...process.env, CHROME_PATH: chromium.executablePath() } })
  if (r.status !== 0) {
    summary.runs[mode] = { error: `lighthouse exit ${r.status}` }
    continue
  }
  const lhr = JSON.parse(readFileSync(`${base}.report.json`, 'utf8'))
  const score = (id) => Math.round((lhr.categories[id]?.score ?? 0) * 100)
  const num = (id) => lhr.audits[id]?.numericValue
  const failed = Object.values(lhr.categories).flatMap((c) =>
    c.id === 'performance'
      ? []
      : c.auditRefs
          .map((ref) => lhr.audits[ref.id])
          .filter((a) => a.score !== null && a.score < 1 && a.scoreDisplayMode !== 'informative' && a.scoreDisplayMode !== 'manual')
          .map((a) => `${c.id}: ${a.id} — ${a.title}`),
  )
  summary.runs[mode] = {
    performance: score('performance'),
    accessibility: score('accessibility'),
    bestPractices: score('best-practices'),
    seo: score('seo'),
    fcpMs: Math.round(num('first-contentful-paint')),
    lcpMs: Math.round(num('largest-contentful-paint')),
    tbtMs: Math.round(num('total-blocking-time')),
    cls: Number(num('cumulative-layout-shift').toFixed(3)),
    speedIndexMs: Math.round(num('speed-index')),
    lcpElement: lhr.audits['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node?.snippet,
    transferKb: Math.round(num('total-byte-weight') / 1024),
    failed,
  }
  console.log(mode, JSON.stringify(summary.runs[mode], null, 1))
}
writeFileSync(join(out, 'summary.json'), JSON.stringify(summary, null, 1))
server?.kill('SIGTERM')
process.exit(0)
