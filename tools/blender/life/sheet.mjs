#!/usr/bin/env node
/**
 * MW-25：把 16 種居民模型各截一張（檢視頁 posters.html?life=<Node>），給前後對照用。
 *   node tools/blender/life/sheet.mjs <輸出資料夾> [Node …]      → <輸出資料夾>/<Node>.jpg（1024²）
 * 自己起 vite dev server（:5198），截完關掉。需要先 `cd tools/capture && npm install`。
 */
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const ROOT = new URL('../../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const PORT = 5198
const ALL = {
  Hauler: 'cruise', Scout: 'cruise', Tender: 'cruise', Ark: 'cruise', PadTug: null,
  Whale: 'swim', Jelly: 'pulse', Pip: 'hover',
  SurveyDrone: null, SyncShuttle: null, LanternFerry: null, RingButler: null, LedgerFreighter: null, ExhibitBuoy: null, RockMiner: null, DockHand: 'wave',
}
const [outArg, ...only] = process.argv.slice(2)
if (!outArg) throw new Error('用法：node tools/blender/life/sheet.mjs <輸出資料夾> [Node …]')
const out = resolve(outArg)
mkdirSync(out, { recursive: true })
const nodes = only.length ? only : Object.keys(ALL)

const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
process.on('exit', () => server.kill('SIGTERM'))
const base = `http://localhost:${PORT}/src/assets3d/dev/posters.html`
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 500))
}
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)))
  for (const node of nodes) {
    const name = node.replace(/_LOD1$/, '')
    const clip = ALL[name]
    await page.goto(`${base}?life=${node}&bg=1${clip ? `&clip=${clip}&t=0.6` : ''}`)
    await page.waitForFunction(() => window.__posterReady === true, null, { timeout: 30000 }).catch(() => {})
    await page.waitForTimeout(700)
    await page.locator('#stage canvas').screenshot({ path: join(out, `${node}.jpg`), type: 'jpeg', quality: 80 })
    console.log(`  ${node}.jpg`)
  }
} finally {
  await browser.close()
  server.kill('SIGTERM')
}
