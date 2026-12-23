#!/usr/bin/env node
/**
 * MW-21 宇宙居民的驗收：巡 14 站截圖（桌機 high／iPhone mid／Pixel low）＋行為檢查＋15 秒短片。
 *   npm run build && node tools/perf/life-residents.mjs [desktop|iphone|android|static|video ...]
 * 需要先 `cd tools/capture && npm install`。跑的是 production build（vite preview :5194）。
 * 檢查：
 *   - 每一站：中／近景的居民沒有壓在面板（.glass）上；console 沒有錯
 *   - 每一區至少看得到一種居民（resident:seen）
 *   - 9 顆作品星球的在地居民：點得到（resident:poke）、台詞泡泡出現（中／英）
 *   - G 鍵與打招呼鈕
 *   - 第一次離開 origin：encounter:start（flash）
 *   - static：不載任何 life 的 3D（network）
 * 輸出：docs/redesign/screens/life-residents-*.jpg、life-residents.mp4、docs/features/MW-21_life-residents/report/checks.json
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium, devices } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const shots = join(ROOT, 'docs/redesign/screens')
const reportDir = join(ROOT, 'docs/features/MW-21_life-residents/report')
mkdirSync(shots, { recursive: true })
mkdirSync(reportDir, { recursive: true })
const PORT = 5194
const only = process.argv.slice(2)
const want = (name) => !only.length || only.includes(name)

const STOPS = ['launch', 'origin', 'trail', 'constellation', 'planet-cadasu-pro', 'planet-cadasu-saas', 'planet-ghost', 'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'planet-window-seat', 'belt', 'signal']
const LOCALS = {
  'planet-cadasu-pro': 'survey-drone',
  'planet-cadasu-saas': 'sync-shuttle',
  'planet-ghost': 'wisp',
  'planet-ceg-community': 'lantern-ferry',
  'planet-shangliu': 'ring-butler',
  'planet-laushu': 'ledger-freighter',
  'planet-virsody': 'exhibit-buoy',
  'planet-hypelink': 'link-courier',
  'planet-window-seat': 'seat-lantern',
}
const SETS = {
  desktop: { context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, lang: 'en', query: 'tier=high', touch: false },
  iphone: { context: { ...devices['iPhone 14'] }, lang: 'zh', query: 'tier=mid', touch: true },
  android: { context: { ...devices['Pixel 7'] }, lang: 'en', query: 'tier=low', touch: true },
}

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
const report = {}
const fails = []
const check = (set, name, ok, note = '') => {
  ;(report[set] ??= { checks: [] }).checks.push({ name, ok, note })
  if (!ok) fails.push(`${set}: ${name} ${note}`)
  console.log(`${ok ? '✓' : '✗'} [${set}] ${name}${note ? ` — ${note}` : ''}`)
}

async function open(set, extra = {}) {
  const ctx = await browser.newContext({ ...set.context, ...extra })
  const page = await ctx.newPage()
  const problems = []
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)))
  await page.addInitScript((lang) => localStorage.setItem('preferred-language', lang), set.lang)
  await page.goto(`${base}voyage.html?debug=1&${set.query}`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  // LifeRoot 閒置後才掛（__life）、3D 的居民 1.8 秒後才載（__lifeActors）
  await page.waitForFunction(() => !!window.__life && !!window.__lifeActors, null, { timeout: 30000 })
  await page.evaluate(() => {
    window.__events = []
    window.__life.bus.onAny((e) => window.__events.push(e))
  })
  await page.waitForTimeout(2500)
  return { ctx, page, problems }
}
const go = async (page, stop, wait = 3600) => {
  await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
  await page.waitForTimeout(wait)
}
const events = (page, type) => page.evaluate((t) => window.__events.filter((e) => e.type === t), type)
/** 中／近景、看得見的居民裡，中心落在面板（.glass）上的 */
const covering = (page) =>
  page.evaluate(() => {
    const panels = [...document.querySelectorAll('.glass')]
      .filter((el) => {
        const st = getComputedStyle(el)
        return st.visibility !== 'hidden' && Number(st.opacity) > 0.3 && !el.closest('[data-absent]')
      })
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0)
    return window
      .__lifeActors()
      .filter((a) => a.layer !== 'far' && a.vis > 0.25 && a.onScreen)
      .filter((a) => panels.some((r) => a.x > r.left && a.x < r.right && a.y > r.top && a.y < r.bottom))
      .map((a) => `${a.kind}@${Math.round(a.x)},${Math.round(a.y)} vis ${a.vis.toFixed(2)}`)
  })

for (const [name, set] of Object.entries(SETS)) {
  if (!want(name)) continue
  const { ctx, page, problems } = await open(set)
  const seenAt = {}
  for (const stop of STOPS) {
    const before = (await events(page, 'resident:seen')).length
    await go(page, stop)
    const over = await covering(page)
    check(name, `${stop}：居民沒有壓在面板上`, over.length === 0, over.join(', '))
    let actors = await page.evaluate(() => window.__lifeActors().filter((a) => a.vis > 0.5 && a.onScreen).map((a) => a.kind))
    // 手機到站後卡片可能蓋滿畫面（居民讓位給內容）：這時改看飛近這一站的那一段
    if (!actors.length && set.touch) {
      await page.evaluate((k) => {
        const v = window.__voyage.state
        window.scrollTo(0, (v.layout.stations.find((s) => s.key === k).fromVh - 14) * v.vhPx)
      }, stop)
      await page.waitForTimeout(2600)
      actors = await page.evaluate(() => window.__lifeActors().filter((a) => a.vis > 0.5 && a.onScreen).map((a) => `${a.kind}（飛近時）`))
    }
    seenAt[stop] = [...new Set(actors)]
    check(name, `${stop}：看得到居民`, actors.length > 0, seenAt[stop].join(', ') || `（新出現 ${(await events(page, 'resident:seen')).length - before} 種）`)
    await page.screenshot({ path: join(shots, `life-residents-${name}-${stop}.jpg`), type: 'jpeg', quality: 62 })

    // 作品星球：在地居民點得到、有台詞
    const local = LOCALS[stop]
    if (local) {
      // 手機到站後卡片佔掉大半個畫面（居民讓位給內容）：在地居民要在飛近星球的那一段點
      if (set.touch) {
        await page.evaluate((k) => {
          const v = window.__voyage.state
          window.scrollTo(0, (v.layout.stations.find((s) => s.key === k).fromVh - 14) * v.vhPx)
        }, stop)
        await page.waitForTimeout(2600)
        if (stop === 'planet-ceg-community') await page.screenshot({ path: join(shots, `life-residents-${name}-approach.jpg`), type: 'jpeg', quality: 70 })
      }
      let poked = false
      let line = ''
      for (let attempt = 0; attempt < 12 && !poked; attempt++) {
        const target = await page.evaluate((k) => window.__lifeActors().find((a) => a.kind === k && a.pokeable && a.vis > 0.7 && a.onScreen && a.x > 30 && a.x < innerWidth - 30 && a.y > 70 && a.y < innerHeight - 30), local)
        if (target) {
          const n = (await events(page, 'resident:poke')).filter((e) => e.kind === local).length
          if (set.touch) await page.touchscreen.tap(target.x, target.y)
          else {
            await page.mouse.move(target.x, target.y)
            await page.waitForTimeout(80)
            const now = await page.evaluate((k) => window.__lifeActors().find((a) => a.kind === k && a.pokeable && a.vis > 0.7 && a.onScreen), local)
            if (now) await page.mouse.click(now.x, now.y)
          }
          await page.waitForTimeout(500)
          poked = (await events(page, 'resident:poke')).filter((e) => e.kind === local).length > n
          line = await page.evaluate(() => document.querySelector('.life-bubble.is-on')?.textContent ?? '')
          if (poked && stop === 'planet-ceg-community') await page.screenshot({ path: join(shots, `life-residents-${name}-poke.jpg`), type: 'jpeg', quality: 70 })
        }
        if (!poked) await page.waitForTimeout(700)
      }
      check(name, `${stop}：點得到 ${local}`, poked)
      // 兩句之間 ≥ 6 秒：泡泡不一定每次都有；有的時候記下來
      if (line) check(name, `${stop}：台詞（${set.lang}）`, true, line.replace(/\s+/g, ' ').slice(0, 60))
      if (!set.touch) await page.mouse.move(5, 5)
      await page.waitForTimeout(6200)
    }
  }
  const lines = report[name].checks.filter((c) => c.name.includes('台詞')).length
  // 泡泡受焦點預算管（IRIS 在講話、兩句間隔、居民跳進禁區就收掉）：偶爾少一句是設計內的，少兩句以上才算壞
  check(name, '作品星球的台詞泡泡（至少 7／8）', lines >= 7, `${lines}/8`)
  check(name, 'console 沒有錯', problems.length === 0, problems.slice(0, 3).join(' | '))

  // G 鍵／打招呼鈕
  await go(page, 'planet-ceg-community', 4000)
  if (set.touch)
    await page.evaluate(() => {
      const v = window.__voyage.state
      window.scrollTo(0, (v.layout.stations.find((s) => s.key === 'planet-ceg-community').fromVh - 14) * v.vhPx)
    })
  await page.waitForTimeout(set.touch ? 2600 : 0)
  const n0 = (await events(page, 'resident:poke')).length
  const btn = page.locator('.life-greet')
  check(name, '打招呼鈕在有可點居民時出現', (await btn.count()) === 1, (await btn.count()) ? (await btn.textContent()).replace(/\s+/g, ' ').trim() : '')
  // 無障礙名稱＝按鈕上的字＋居民名稱（不用 aria-label 蓋掉看得到的字，MW-24）
  check(name, '打招呼鈕的名稱包含看得到的字與居民名稱', (await btn.count()) === 1 && !(await btn.getAttribute('aria-label')) && (await btn.locator('.sr-only').textContent()).trim().length > 1)
  if (set.touch) await btn.tap().catch(() => {})
  else await page.keyboard.press('g')
  await page.waitForTimeout(400)
  check(name, set.touch ? '打招呼鈕會招呼到居民' : 'G 鍵會招呼到居民', (await events(page, 'resident:poke')).length > n0)
  if (!set.touch) {
    await btn.click().catch(() => {})
    await page.waitForTimeout(300)
    check(name, '打招呼鈕會招呼到居民', (await events(page, 'resident:poke')).length > n0 + 1)
  }
  report[name].seenAt = seenAt
  report[name].seenKinds = (await events(page, 'resident:seen')).map((e) => e.kind)
  await ctx.close()

  // 第一次離開 origin 一定有船打招呼（low tier 沒有近景事件）
  if (name !== 'android') {
    const second = await open(set)
    await go(second.page, 'origin', 3000)
    // 捲到 origin 與 trail 兩站之間（換場中）
    await second.page.evaluate(() => {
      const v = window.__voyage.state
      window.scrollTo(0, (v.layout.stations.find((s) => s.key === 'trail').atVh - 45) * v.vhPx)
    })
    await second.page.waitForTimeout(3200)
    const started = await events(second.page, 'encounter:start')
    check(name, '第一次離開 origin：有船來打招呼', started.some((e) => e.encounter === 'flash'), JSON.stringify(started))
    await second.page.screenshot({ path: join(shots, `life-residents-${name}-encounter.jpg`), type: 'jpeg', quality: 70 })
    await second.ctx.close()
  }
}

// static：不載任何 life 的 3D
if (want('static')) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  const urls = []
  page.on('request', (r) => urls.push(r.url()))
  await page.goto(`${base}voyage.html?debug=1`)
  await page.waitForTimeout(7000)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(2500)
  const life3d = urls.filter((u) => /models\/life\/|\/three|events-|Gltf-/.test(u))
  check('static', '不載任何 life 的 3D（glb、three、圖卡）', life3d.length === 0, life3d.slice(0, 3).join(' '))
  check('static', '沒有居民的 DOM', (await page.locator('.life-residents').count()) === 0)
  await ctx.close()
}

// 15 秒短片（桌機 high）：離開母星 → 船來打招呼、按 G 回應 → 航跡上的螢游群 → 星雲的水母與星鯨
if (want('video')) {
  const tmp = mkdtempSync(join(tmpdir(), 'life-'))
  const { ctx, page } = await open(SETS.desktop, { recordVideo: { dir: tmp, size: { width: 1440, height: 900 } } })
  const glide = (targetPx, pxPerSec) =>
    page.evaluate(
      ({ targetPx, pxPerSec }) =>
        new Promise((resolve) => {
          let last = performance.now()
          const step = (now) => {
            const dt = Math.min(50, now - last)
            last = now
            const y = window.scrollY + (pxPerSec * dt) / 1000
            window.scrollTo(0, Math.min(y, targetPx))
            if (y >= targetPx) resolve()
            else requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        }),
      { targetPx, pxPerSec },
    )
  const px = (key) => page.evaluate((k) => Math.round(window.__voyage.state.layout.stations.find((s) => s.key === k).atVh * window.__voyage.state.vhPx), key)
  await go(page, 'origin', 2500)
  await page.mouse.move(980, 420)
  const trail = await px('trail')
  await glide(trail - 500, 260)
  await page.waitForTimeout(2600)
  await page.keyboard.press('g')
  await page.waitForTimeout(2200)
  await glide(trail + 900, 300)
  await page.mouse.move(520, 300, { steps: 25 })
  await page.waitForTimeout(1200)
  await go(page, 'constellation', 2200)
  await page.mouse.move(1000, 400, { steps: 20 })
  await page.waitForTimeout(2600)
  await ctx.close()
  const webm = readdirSync(tmp).find((f) => f.endsWith('.webm'))
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-sseof', '-15', '-i', join(tmp, webm), '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', join(shots, 'life-residents.mp4')], { stdio: 'inherit' })
  check('video', '15 秒短片 life-residents.mp4', r.status === 0)
  rmSync(tmp, { recursive: true, force: true })
}

writeFileSync(join(reportDir, 'checks.json'), JSON.stringify(report, null, 1))
await browser.close()
server.kill('SIGTERM')
console.log(fails.length ? `\n${fails.length} 項沒過：\n${fails.join('\n')}` : '\n全部通過')
process.exit(fails.length ? 1 : 0)
