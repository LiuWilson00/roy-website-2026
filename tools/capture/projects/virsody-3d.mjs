/**
 * Virsody 3D 展間補充素材（MW-2，序號 11 起；facts 與素材清單由另一個代理負責）。
 *
 * 來源：公開網站 https://virsody.io/exhibition/yodex2022（「Virsody Official」官方帳號的公開展間
 * 「2022 新一代設計展官方展間」），未登入、不需帳號。本機的 virsody_real_frontend 跑不起來
 * （Matterport SDK key 已停用，回 403 sdk.key.inactive），diorama-house 需要整套後端，所以改截公開站。
 * 不起任何本機服務。WebGL 需要 GPU：chromium 加 --use-angle=metal。
 *
 * 跑法：node tools/capture/projects/virsody-3d.mjs
 */
import { chromium } from 'playwright'
import { join } from 'node:path'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { toWebp, toMp4, RAW_ROOT, MEDIA_ROOT, SPEC } from '../lib.mjs'

const SLUG = 'virsody'
const URL = 'https://virsody.io/exhibition/yodex2022'
const RAW = join(RAW_ROOT, SLUG); mkdirSync(RAW, { recursive: true })
const ARGS = ['--use-angle=metal', '--ignore-gpu-blocklist']
const CSS = `*::-webkit-scrollbar{display:none!important}`

async function shoot(page, n, id) {
  const raw = join(RAW, `${n}-${id}.png`)
  await page.screenshot({ path: raw })
  const r = toWebp(raw, join(MEDIA_ROOT, SLUG, `${n}-${id}.webp`), 'web')
  console.log('[shot]', `${n}-${id}.webp`, r.kb + 'KB')
}
async function enter(page) {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 })
  await page.addStyleTag({ content: CSS })
  await page.getByText('ENTER', { exact: true }).waitFor({ timeout: 90000 })
  await page.waitForTimeout(12000)
}
async function walk(page, key, ms) { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key) }

const browser = await chromium.launch({ args: ARGS })
if (!process.env.ONLY || process.env.ONLY === 'shots') {
  const ctx = await browser.newContext({ viewport: SPEC.web.viewport, deviceScaleFactor: 2, colorScheme: 'dark', locale: 'zh-TW' })
  const page = await ctx.newPage()
  await enter(page)
  await shoot(page, 11, 'exhibition-entry')
  await page.getByText('ENTER', { exact: true }).click()
  await page.waitForTimeout(6000)
  await page.mouse.click(720, 430)
  await shoot(page, 12, 'exhibition-3d')
  await walk(page, 'w', 1500); await walk(page, 'e', 700); await page.waitForTimeout(1500)
  await shoot(page, 13, 'exhibition-walk')
  await ctx.close()
}
if (!process.env.ONLY || process.env.ONLY === 'video') {
  const dir = join(RAW, 'video-14'); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
  const ctx = await browser.newContext({ viewport: SPEC.video.viewport, deviceScaleFactor: 1, colorScheme: 'dark', locale: 'zh-TW', recordVideo: { dir, size: SPEC.video.viewport } })
  const page = await ctx.newPage()
  const t0 = Date.now()
  await enter(page)
  await page.getByText('ENTER', { exact: true }).click()
  await page.waitForTimeout(5000)
  await page.mouse.click(800, 470)
  await page.waitForTimeout(500)
  const lead = (Date.now() - t0) / 1000
  await walk(page, 'w', 900); await walk(page, 'e', 1600); await page.waitForTimeout(600); await walk(page, 'q', 3200); await page.waitForTimeout(600); await walk(page, 'e', 1600); await walk(page, 's', 900)
  await ctx.close()
  const webm = readdirSync(dir).find((f) => f.endsWith('.webm'))
  const raw = join(RAW, '14-flow-walkthrough.webm'); renameSync(join(dir, webm), raw); rmSync(dir, { recursive: true, force: true })
  console.log(toMp4(raw, join(MEDIA_ROOT, SLUG, '14-flow-walkthrough.mp4'), { ss: lead, t: 9 }))
}
await browser.close()
