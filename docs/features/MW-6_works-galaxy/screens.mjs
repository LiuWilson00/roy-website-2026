#!/usr/bin/env node
/**
 * MW-6 驗收截圖：作品區每顆星球（HUD 卡＋case study 全長）、小行星帶（星帶／清單），桌機與手機各一輪。
 *   node docs/features/MW-6_works-galaxy/screens.mjs [only=desktop|mobile|static]
 * 自己起 vite dev server（port 5196）。需要先 `cd tools/capture && npm install`。
 * 輸出：docs/redesign/screens/{works,belt}-*（有 3D 背景的存 jpg，png 一張 1.5MB 太肥；case study 段落存 png）。console 有錯 exit 1。
 */
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/screens')
const only = process.argv[2]
const PORT = 5196
const PLANETS = [
  ['planet-cadasu-pro', 'cadasu-pro'],
  ['planet-cadasu-saas', 'cadasu-saas'],
  ['planet-ghost', 'ghost'],
  ['planet-ceg-community', 'ceg-community'],
  ['planet-shangliu', 'shangliu'],
  ['planet-laushu', 'laushu'],
  ['planet-virsody', 'virsody'],
  ['planet-hypelink', 'hypelink'],
  ['planet-window-seat', 'window-seat'],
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

async function open(name, context, query) {
  const page = await context.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`[${name}] ${m.text().slice(0, 300)}`)
  })
  page.on('pageerror', (e) => problems.push(`[${name}] ${String(e).slice(0, 300)}`))
  await page.addInitScript(() => localStorage.setItem('preferred-language', 'zh'))
  await page.goto(`${base}?debug=1&${query}`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  await page.waitForTimeout(2500)
  return page
}

const goTo = async (page, stop, wait = 2600) => {
  await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
  await page.waitForTimeout(wait)
}

/** 開 case study、捲到底讓每一段都進場，截全長 */
async function shootCase(page, body, slug, suffix) {
  await page.click(`.works-planet[data-station="${body}"] a.ui-magnetic`)
  await page.waitForSelector('.case-title', { timeout: 15000 })
  await page.waitForTimeout(1200)
  const height = await page.evaluate(() => document.querySelector('.case-overlay').scrollHeight)
  for (let y = 0; y < height; y += 500) {
    await page.evaluate((v) => document.querySelector('.case-overlay').scrollTo(0, v), y)
    await page.waitForTimeout(300)
  }
  // 逐段截：主題插圖、做法第一步、架構圖（有的才截）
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

if (!only || only === 'desktop') {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await open('desktop', ctx, 'tier=high')
  for (const [body, slug] of PLANETS) {
    await goTo(page, body)
    await page.screenshot({ path: join(out, `works-${slug}-desktop.jpg`), type: 'jpeg', quality: 80 })
    await shootCase(page, body, slug, 'desktop')
  }
  await goTo(page, 'belt', 3200)
  await page.screenshot({ path: join(out, 'belt-desktop.jpg'), type: 'jpeg', quality: 80 })
  await page.hover('.belt-rock:not(.is-dim) >> nth=7')
  await page.waitForTimeout(700)
  await page.screenshot({ path: join(out, 'belt-hover-desktop.jpg'), type: 'jpeg', quality: 80 })
  await page.click('.belt-chips button >> nth=3')
  await page.waitForTimeout(700)
  await page.screenshot({ path: join(out, 'belt-filter-desktop.jpg'), type: 'jpeg', quality: 80 })
  await page.click('.belt-chips button >> nth=0')
  await page.click('.belt-chips >> nth=1 >> button >> nth=1')
  await page.waitForTimeout(1500)
  await page.screenshot({ path: join(out, 'belt-list-desktop.jpg'), type: 'jpeg', quality: 80 })
  // archive 專案也能開 case study
  await page.click('.belt-list__name >> nth=0')
  await page.waitForSelector('.case-title', { timeout: 15000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: join(out, 'belt-case-desktop.jpg'), type: 'jpeg', quality: 80 })
  await ctx.close()
}

if (!only || only === 'mobile') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
  const page = await open('mobile', ctx, 'tier=mid')
  for (const [body, slug] of PLANETS) {
    await goTo(page, body)
    await page.screenshot({ path: join(out, `works-${slug}-mobile.jpg`), type: 'jpeg', quality: 80 })
  }
  await shootCase(page, 'planet-hypelink', 'hypelink', 'mobile')
  await goTo(page, 'belt', 3200)
  await page.screenshot({ path: join(out, 'belt-mobile.jpg'), type: 'jpeg', quality: 80 })
  await ctx.close()
}

if (!only || only === 'static') {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  const page = await open('static', ctx, 'tier=static')
  await goTo(page, 'planet-ghost', 1200)
  await page.screenshot({ path: join(out, 'works-ghost-static.jpg'), type: 'jpeg', quality: 80 })
  await goTo(page, 'belt', 1200)
  await page.screenshot({ path: join(out, 'belt-static.jpg'), type: 'jpeg', quality: 80 })
  await ctx.close()
}

console.log(problems.length ? `✗ ${problems.length} 個問題：\n${[...new Set(problems)].join('\n')}` : '✓ console 沒有錯誤')
await browser.close()
server.kill('SIGTERM')
process.exit(problems.length ? 1 : 0)
