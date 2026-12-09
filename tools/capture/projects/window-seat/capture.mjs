#!/usr/bin/env node
/**
 * MW-30：截 Window Seat 看板的示範畫面 → public/media/projects/window-seat/*.webp
 *   cd tools/capture && npm install          # playwright
 *   node tools/capture/projects/window-seat/capture.mjs [--raw <dir>]
 * 需要本機 hub 在跑（http://127.0.0.1:7777，只取它的靜態頁面）。
 * 安全：/board 換成 demo-board.mjs 的虛構資料；其他 API 一律回空、SSE 直接擋掉——畫面上不會有任何真實資料。
 * 截完還要人工逐張檢查（QA 報告 AC10）。
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { demoBoard } from './demo-board.mjs'

const ROOT = new URL('../../../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const HUB = 'http://127.0.0.1:7777'
const OUT = join(ROOT, 'public/media/projects/window-seat')
const rawArg = process.argv.indexOf('--raw')
const RAW = rawArg > 0 ? process.argv[rawArg + 1] : join(ROOT, 'node_modules/.cache/mw30-shots')
mkdirSync(OUT, { recursive: true })
mkdirSync(RAW, { recursive: true })

const board = demoBoard()
const STATIC = /\.(js|mjs|css|svg|png|jpe?g|webp|gif|ico|woff2?|ttf|html|map|webmanifest)$/

const SHOTS = [
  { id: 'board', tab: 'work' },
  { id: 'ticket-drawer', tab: 'work', drawer: 'AW-214' },
  { id: 'merge-gate', tab: 'work', drawer: 'AW-209' },
  { id: 'guard', tab: 'rig' },
]

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 1, locale: 'zh-TW', colorScheme: 'dark' })
const seen = new Set()
await page.route('**/*', async (route) => {
  const url = new URL(route.request().url())
  if (url.origin !== HUB) return route.abort()
  const p = url.pathname
  if (p === '/' || STATIC.test(p)) return route.continue()
  if (p === '/board') return route.fulfill({ json: board })
  const m = p.match(/^\/board\/(.+)$/)
  if (m) {
    const t = board.tickets.find((x) => x.gen === decodeURIComponent(m[1]))
    return t ? route.fulfill({ json: t }) : route.fulfill({ status: 404, json: {} })
  }
  seen.add(p)
  if (p === '/events' || p.endsWith('/stream')) return route.abort()
  return route.fulfill({ json: {} })
})
// 跟網站內容無關、不想出現在作品截圖的個人分頁（求職、通話、客戶、日常…）與角落的 ASCII 小人
const HIDE_CSS = `#sprite { display: none !important; }
  ${['customers', 'jobs', 'voicelog', 'life', 'glossary', 'slack', 'radar', 'video', 'logs', 'study', 'daily', 'game'].map((t) => `[data-tab="${t}"]`).join(',')} { display: none !important; }`
/** 截圖前掃畫面文字：命中就不出圖（MW-30 design-review C1） */
const BANNED = [/remotenc/i, /cadasu/i, /kame/i, /龜太郎/, /laushu/i, /key-man/i, /bocchi/i, /agar/i, /ghost-desktop/i, /moonhalf/i, /ceg/i, /@(?!example\.com)[a-z0-9-]+\.[a-z]/i, /\/Users\//, /weiliu/i, /roy@/i, /GEN-\d/, /notion\.(so|com)\/[0-9a-f]/i]
const errors = []
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))

for (const s of SHOTS) {
  // 分頁存在 localStorage hub.tab（web/js/app.js go()）
  await page.goto(`${HUB}/?seat=all`)
  await page.evaluate((tab) => localStorage.setItem('hub.tab', tab), s.tab)
  await page.reload()
  await page.waitForSelector(`#view-${s.tab}:not([hidden])`, { timeout: 15000 }).catch(() => console.log('tab not shown:', s.tab))
  await page.waitForTimeout(1500)
  if (s.drawer) {
    await page.evaluate((gen) => {
      const el = [...document.querySelectorAll('[data-gen]')].find((x) => x.getAttribute('data-gen') === gen)
      el?.click()
    }, s.drawer)
    await page.waitForTimeout(1200)
  }
  await page.addStyleTag({ content: HIDE_CSS })
  if (s.tab === 'rig') {
    // 只留記憶體保護（rigBody 是本機測試環境的設定，不是看板資料）
    await page.evaluate(() => {
      document.querySelector('#rigBody')?.remove()
      document.querySelectorAll('#view-rig details.fold').forEach((d) => (d.open = true))
    })
    await page.waitForTimeout(300)
  }
  const text = await page.evaluate(() => document.body.innerText)
  const hit = BANNED.find((re) => re.test(text))
  if (hit) {
    console.error(`✗ ${s.id}: 畫面上有不該出現的字 ${hit}（${text.match(hit)?.[0]}），不出圖`)
    process.exitCode = 1
    continue
  }
  const png = join(RAW, `${s.id}.png`)
  await page.screenshot({ path: png })
  const n = String(SHOTS.indexOf(s) + 1).padStart(2, '0')
  const out = join(OUT, `${n}-${s.id}.webp`)
  for (const q of [80, 72, 64, 56]) {
    execFileSync('cwebp', ['-quiet', '-q', String(q), png, '-o', out])
    if (statSync(out).size <= 180 * 1024) break
  }
  console.log(`${n}-${s.id}.webp`, `${(statSync(out).size / 1024).toFixed(1)} KB`)
}
console.log('blocked API (returned {}):', [...seen].sort().join(' '))
if (errors.length) console.log('page errors:', errors.join(' | '))
await browser.close()
