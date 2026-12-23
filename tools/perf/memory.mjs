#!/usr/bin/env node
/** MW-31 記憶體：走完全部站之後的 JS heap（強制 GC）。node tools/perf/memory.mjs http://localhost:5301 */
import { createRequire } from 'node:module'
import { join } from 'node:path'
const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
  const cdp = await page.context().newCDPSession(page)
  await page.goto(`${process.argv[2]}/voyage.html?debug=1&tier=high`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  const heap = async () => (await cdp.send('HeapProfiler.collectGarbage'), Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1e5) / 10)
  await page.waitForTimeout(4000)
  const start = await heap()
  for (const k of await page.evaluate(() => window.__voyage.state.layout.stations.map((s) => s.key))) {
    await page.evaluate((k) => window.__voyage.goTo(k, { immediate: true }), k)
    await page.waitForTimeout(1200)
  }
  console.log(JSON.stringify({ heapStartMb: start, heapAfterTourMb: await heap() }))
} finally {
  await browser.close()
}
