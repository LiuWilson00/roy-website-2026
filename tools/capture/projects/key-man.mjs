/**
 * key-man 擷取腳本（MW-2）。
 *
 * 來源：~/Desktop/Projects/key-man（remotenc/key-man，本地 3a50053a 2026-11-17）。不改原 repo。
 *
 * 1. 精靈畫面：直接靜態伺服原 repo 既有的 `apps/keyman/dist/`（唯讀），沿用 repo 自己的
 *    `docs/features/KEY-61_key-man-ui-design-system-b/e2e/mock.cjs` 的 mock Tauri invoke
 *    （假的 AI 助理清單，沒有真實資料）。視窗原生尺寸是 520×600，這裡用 960×600 @2x 截成 16:10。
 *    伺服埠：4801。
 * 2. 打單示範：repo 內現成的展示素材 `docs/features/KEY-24_e2e/demo/*`（模擬客戶單＋測試 ERP「翔翔」，
 *    script.md 明寫「全程是模擬單據＋測試 ERP，不是客戶真實資料」），用 ffmpeg 裁成 16:10 後轉檔。
 *
 * 跑法：node tools/capture/projects/key-man.mjs
 */
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { toWebp, toMp4, RAW_ROOT, MEDIA_ROOT } from '../lib.mjs'

const SRC = '/Users/weiliu/Desktop/Projects/key-man'
const SLUG = 'key-man'
const require = createRequire(import.meta.url)
const { mock } = require(path.join(SRC, 'docs/features/KEY-61_key-man-ui-design-system-b/e2e/mock.cjs'))
const DIST = path.join(SRC, 'apps/keyman/dist')
const RAW = path.join(RAW_ROOT, SLUG)
fs.mkdirSync(RAW, { recursive: true })

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html'
  const f = path.join(DIST, p)
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
})
await new Promise((r) => server.listen(4801, '127.0.0.1', r))
const base = 'http://127.0.0.1:4801/index.html'

const browser = await chromium.launch()
async function wizard(n, id, scenario, steps) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 2, colorScheme: 'dark', locale: 'zh-TW' })
  const page = await ctx.newPage()
  await page.addInitScript(mock(scenario))
  await page.goto(base + '#guide')
  await steps(page)
  await page.waitForTimeout(2200)
  const raw = path.join(RAW, `${String(n).padStart(2, '0')}-${id}.png`)
  await page.screenshot({ path: raw })
  const r = toWebp(raw, path.join(MEDIA_ROOT, SLUG, `${String(n).padStart(2, '0')}-${id}.webp`), 'desktop')
  console.log('[shot]', r.file, r.kb + 'KB')
  await ctx.close()
}
const click = (p, t) => p.getByRole('button', { name: t }).click()
try {
  if (!process.env.ONLY || process.env.ONLY === 'wizard') {
    await wizard(1, 'wizard-hello', { returning: false }, (p) => p.getByText('嗨，我是 key-man').waitFor())
    await wizard(2, 'wizard-pick-agent', { returning: false }, async (p) => { await p.getByText('嗨，我是 key-man').waitFor(); await click(p, '開始設定') })
  }
} finally { await browser.close(); server.close() }

// —— 打單示範（現成素材，裁 16:10）——
const DEMO = path.join(SRC, 'docs/features/KEY-24_e2e/demo')
// 1560×708 的左右對照畫面：取右側 ERP 區（x≥560）再補一點左側單據，裁成 1133×708（16:10）
function crop(src, out, x) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', `crop=1133:708:${x}:0`, '-frames:v', '1', '-update', '1', out])
}
if (!process.env.ONLY || process.env.ONLY === 'demo') {
  const a = path.join(RAW, '03-order-entry.png')
  crop(path.join(DEMO, '01-38-rows-36s.jpg'), a, 0)
  console.log(toWebp(a, path.join(MEDIA_ROOT, SLUG, '03-order-entry.webp'), 'desktop'))
  // 影片：38 列訂單自動打進測試 ERP，取中段 10 秒
  const v = path.join(RAW, '04-flow-order-entry.src.mp4')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '6', '-t', '10', '-i', path.join(DEMO, '01-38-rows-36s.mp4'), '-vf', 'crop=1133:708:0:0', '-an', v])
  console.log(toMp4(v, path.join(MEDIA_ROOT, SLUG, '04-flow-order-entry.mp4'), {}))
}
