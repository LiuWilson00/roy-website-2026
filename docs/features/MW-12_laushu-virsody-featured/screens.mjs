#!/usr/bin/env node
/**
 * MW-12 驗收截圖：Laushu、Virsody 兩顆星球（HUD 卡）與 case study，桌機（1440×900、high）與 iPhone（390×844、mid），外加 static tier 與英文版各一張。
 *   node docs/features/MW-12_laushu-virsody-featured/screens.mjs
 * 自己起 vite dev server（port 5194）。需要先 `cd tools/capture && npm install`。
 * 輸出：docs/redesign/screens/works-{laushu,virsody}-*（星球存 jpg、case study 存 png）。console 有錯 exit 1。
 */
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../../', import.meta.url).pathname
const { chromium, devices } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/screens')
const PORT = 5194
const PLANETS = [
  ['planet-laushu', 'laushu'],
  ['planet-virsody', 'virsody'],
]
mkdirSync(out, { recursive: true })

const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
process.on('exit', () => server.kill('SIGTERM'))
const base = `http://localhost:${PORT}/`
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 500))
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const problems = []

async function open(name, context, query, lang = 'zh', hash = '') {
  const page = await context.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`[${name}] ${m.text().slice(0, 300)}`)
  })
  page.on('pageerror', (e) => problems.push(`[${name}] ${String(e).slice(0, 300)}`))
  await page.addInitScript((l) => localStorage.setItem('preferred-language', l), lang)
  await page.goto(`${base}?debug=1&${query}${hash}`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.addStyleTag({ content: '.debug{display:none!important}' })
  await page.waitForTimeout(2500)
  return page
}
const goTo = async (page, stop, wait = 2600) => {
  await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
  await page.waitForTimeout(wait)
}

/** 開 case study：捲一輪讓每段進場，截開頭、主題插圖、做法第一步、架構圖 */
async function shootCase(page, body, slug, suffix) {
  await page.click(`.works-planet[data-station="${body}"] a.ui-magnetic`)
  await page.waitForSelector('.case-title', { timeout: 15000 })
  await page.waitForTimeout(1200)
  const height = await page.evaluate(() => document.querySelector('.case-overlay').scrollHeight)
  for (let y = 0; y < height; y += 500) {
    await page.evaluate((v) => document.querySelector('.case-overlay').scrollTo(0, v), y)
    await page.waitForTimeout(300)
  }
  await page.evaluate(() => document.querySelector('.case-overlay').scrollTo(0, 0))
  await page.waitForTimeout(900)
  await page.screenshot({ path: join(out, `works-${slug}-case-head-${suffix}.png`) })
  const parts = [
    ['theme', '.case > .case-figure'],
    ['step', '.case-step'],
    ['arch', '.case-section .case-figure'],
  ]
  for (const [name, selector] of parts) {
    const found = await page.evaluate((sel) => {
      const el = document.querySelector(sel)
      el?.scrollIntoView({ block: 'center' })
      return !!el
    }, selector)
    if (!found) continue
    await page.waitForTimeout(2600)
    await page.screenshot({ path: join(out, `works-${slug}-case-${name}-${suffix}.png`) })
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(900)
}

try {
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
    const page = await open('desktop', ctx, 'tier=high')
    for (const [body, slug] of PLANETS) {
      await goTo(page, body)
      await page.screenshot({ path: join(out, `works-${slug}-desktop.jpg`), type: 'jpeg', quality: 82 })
      await shootCase(page, body, slug, 'desktop')
    }
    await ctx.close()
  }
  {
    const ctx = await browser.newContext({ ...devices['iPhone 14'] })
    const page = await open('iphone', ctx, 'tier=mid')
    for (const [body, slug] of PLANETS) {
      await goTo(page, body)
      await page.screenshot({ path: join(out, `works-${slug}-mobile.jpg`), type: 'jpeg', quality: 82 })
      await shootCase(page, body, slug, 'mobile')
    }
    await ctx.close()
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    const page = await open('static', ctx, 'tier=static')
    for (const [body, slug] of PLANETS) {
      await goTo(page, body, 1200)
      await page.screenshot({ path: join(out, `works-${slug}-static.jpg`), type: 'jpeg', quality: 82 })
    }
    await ctx.close()
  }
  {
    // 英文版＋深連結直接開案例
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
    for (const [, slug] of PLANETS) {
      const page = await open(`deeplink-${slug}`, ctx, 'tier=mid', 'en', `#works/${slug}`)
      await page.waitForSelector('.case-title', { timeout: 15000 })
      await page.waitForTimeout(1500)
      await page.screenshot({ path: join(out, `works-${slug}-deeplink-en-desktop.png`) })
      await page.close()
    }
    await ctx.close()
  }
} finally {
  await browser.close()
}
console.log(problems.length ? `✗ ${problems.length} 個問題：\n${[...new Set(problems)].join('\n')}` : '✓ console 沒有錯誤')
process.exit(problems.length ? 1 : 0)
