#!/usr/bin/env node
/**
 * MW-16 跨瀏覽器巡迴：Playwright 的 WebKit 與 Firefox（也可以指定 chromium）各跑桌機＋手機寬度。
 *   npm run build && node tools/perf/xbrowser.mjs [webkit|firefox|chromium ...]
 * 需要先 `cd tools/capture && npm install && npx playwright install webkit firefox`。
 * 每組檢查：載得起來、WebGL2 與自動判的 tier、14 站巡迴（截圖、橫向溢出、第一次進場動畫有跑完）、
 * 真的滾輪能推進航程、case study 覆蓋層的捲動鎖、console 沒有錯。
 * 輸出：docs/redesign/report/xbrowser/<瀏覽器>-<組>-<站>.jpg ＋ xbrowser.json；有 fail 就 exit 1。
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const pw = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/report/xbrowser')
mkdirSync(out, { recursive: true })
const PORT = 5196
const picked = process.argv.slice(2)
const BROWSERS = picked.length ? picked : ['webkit', 'firefox']

const STOPS = ['launch', 'origin', 'trail', 'constellation', 'planet-cadasu-pro', 'planet-cadasu-saas', 'planet-ghost', 'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'planet-window-seat', 'belt', 'signal']
const SECTOR_STOPS = ['origin', 'trail', 'constellation', 'belt', 'signal']

/** Firefox 不支援 isMobile：手機組只給寬度＋觸控 */
const sets = (browserName) => ({
  desktop: { context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, lang: 'en', tier: 'high', mobile: false },
  mobile:
    browserName === 'firefox'
      ? { context: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }, lang: 'zh', tier: 'mid', mobile: true }
      : { context: { ...pw.devices[browserName === 'webkit' ? 'iPhone 14' : 'Pixel 7'] }, lang: 'zh', tier: 'mid', mobile: true },
})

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

const results = []
const meta = {}
const check = (id, title, pass, note = '') => {
  results.push({ id, title, status: pass ? 'pass' : 'fail', note: String(note).slice(0, 700) })
  console.log(pass ? 'PASS' : 'FAIL', id, title, note ? `— ${String(note).slice(0, 240)}` : '')
}

// 這些是瀏覽器／three 自己的提示，不算網站的錯
const NOISE = /WEBGL_debug_renderer_info is deprecated|THREE\.Clock|BindAttributeLocation/

for (const browserName of BROWSERS) {
  const browser = await pw[browserName].launch(browserName === 'chromium' ? { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } : {})
  meta[browserName] = { version: browser.version() }
  for (const [setName, set] of Object.entries(sets(browserName))) {
    const tag = `${browserName}-${setName}`
    const id = (s) => `${tag.toUpperCase()}-${s}`
    const errors = []
    const warnings = []

    // 不指定 tier 開一次：看這個瀏覽器自己判成哪一級、WebGL2 有沒有
    {
      const ctx = await browser.newContext(set.context)
      const page = await ctx.newPage()
      await page.goto(`${base}voyage.html?debug=1`)
      let env = null
      try {
        await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
        await page.waitForTimeout(1500)
        env = await page.evaluate(() => ({
          tier: document.documentElement.dataset.tier,
          webgl2: !!document.createElement('canvas').getContext('webgl2'),
          renderer: window.__tier.env.renderer,
          touch: window.__tier.env.touch,
          canvas: !!document.querySelector('canvas'),
        }))
      } catch (e) {
        env = { error: String(e).slice(0, 200) }
      }
      meta[browserName][setName] = env
      check(id('GL'), `${tag}：有 WebGL2、3D 畫布有掛上（自動判成 ${env.tier ?? '—'}）`, !!env.webgl2 && !!env.canvas && env.tier !== 'static', JSON.stringify(env))
      await ctx.close()
    }

    const ctx = await browser.newContext(set.context)
    const page = await ctx.newPage()
    page.on('console', (m) => {
      const t = m.text().slice(0, 300)
      if (NOISE.test(t)) return
      if (m.type() === 'error') errors.push(t)
      else if (m.type() === 'warning') warnings.push(t)
    })
    page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 300)}`))
    await page.addInitScript((lang) => localStorage.setItem('preferred-language', lang), set.lang)
    // life-hour=12：半夜跑的時候不要讓真的深夜彩蛋跳出來
    await page.goto(`${base}voyage.html?debug=1&tier=${set.tier}&life-hour=12`)
    let ready = true
    try {
      await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
    } catch {
      ready = false
    }
    check(id('LOAD'), `${tag}：頁面載得起來（引擎就緒）`, ready, errors.join(' ; '))
    if (!ready) {
      await ctx.close()
      continue
    }
    await page.evaluate(() => document.querySelector('.debug')?.remove())
    await page.waitForTimeout(3500)

    // 真的滾輪：航程會往前（手機 WebKit 沒有滾輪事件，改用 scrollTo）
    {
      const before = await page.evaluate(() => window.__voyage.state.progress)
      if (set.mobile) await page.evaluate(() => window.scrollTo(0, innerHeight * 0.8))
      else {
        await page.mouse.move(700, 450)
        for (let i = 0; i < 4; i++) {
          await page.mouse.wheel(0, 300)
          await page.waitForTimeout(120)
        }
      }
      await page.waitForTimeout(1500)
      const after = await page.evaluate(() => ({ p: window.__voyage.state.progress, y: window.scrollY }))
      check(id('SCROLL'), `${tag}：${set.mobile ? '捲動' : '滾輪'}會推進航程`, after.p > before && after.y > 0, JSON.stringify({ before, after }))
    }

    // 14 站巡迴：每站第一次到（進場 timeline 這時才建）
    const stuck = []
    const overflow = []
    for (const stop of STOPS) {
      await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
      await page.waitForTimeout(3200)
      await page.screenshot({ path: join(out, `${tag}-${stop}.jpg`), type: 'jpeg', quality: 72 })
      const a = await page.evaluate(
        ({ stop, sectorStops }) => {
          const chain = (el) => {
            let o = 1
            for (let n = el; n && n !== document.body; n = n.parentElement) o *= Number(getComputedStyle(n).opacity)
            return o
          }
          const host = stop.startsWith('planet-') ? document.querySelector(`[data-station="${stop}"]`) : document.querySelector(`section[data-sector="${stop}"]`)
          const title = stop.startsWith('planet-') ? host?.querySelector('h2, h3') : document.getElementById(`${stop}-title`)
          const r = { station: window.__voyage.state.station?.key ?? null }
          if (!title) return { ...r, problem: '找不到標題' }
          const parts = [...title.querySelectorAll('*')]
          r.split = parts.length
          r.opacity = Number(chain(title).toFixed(2))
          r.dimParts = parts.filter((p) => Number(getComputedStyle(p).opacity) < 0.95).length
          r.absent = !!title.closest('[data-absent]')
          const rect = title.getBoundingClientRect()
          r.onScreen = rect.width > 0 && rect.bottom > 0 && rect.top < innerHeight
          if (r.absent) r.problem = '到站了還是 data-absent'
          else if (r.opacity < 0.9 || r.dimParts) r.problem = `進場沒跑完（opacity ${r.opacity}、${r.dimParts} 個字還是淡的）`
          else if (!r.onScreen) r.problem = '標題不在畫面裡'
          else if (sectorStops.includes(stop) && r.split === 0) r.problem = '大標沒有被 SplitText 拆開'
          const vw = document.documentElement.clientWidth
          r.scrollW = document.documentElement.scrollWidth
          r.vw = vw
          return r
        },
        { stop, sectorStops: SECTOR_STOPS },
      )
      if (a.station !== stop) stuck.push(`${stop}: 站是 ${a.station}`)
      if (a.problem) stuck.push(`${stop}: ${a.problem}`)
      if (a.scrollW > a.vw + 1) overflow.push(`${stop}: ${a.scrollW} > ${a.vw}`)
    }
    check(id('ENTER'), `${tag}：14 站第一次到站，標題進場動畫都跑完（大標有 SplitText 拆字）`, stuck.length === 0, stuck.join(' ; '))
    check(id('OVERFLOW'), `${tag}：沒有橫向捲動`, overflow.length === 0, overflow.join(' ; '))

    // case study 覆蓋層：開起來、鎖住背景捲動、覆蓋層自己能捲、Esc 關掉後解鎖
    {
      await page.evaluate(() => window.__voyage.goTo('planet-ghost', { immediate: true }))
      await page.waitForTimeout(2200)
      let opened = true
      try {
        if (set.mobile) await page.click('.works-planet[data-station="planet-ghost"] a.ui-magnetic')
        else await page.keyboard.press('Enter')
        await page.waitForSelector('.case-title', { timeout: 15000 })
      } catch {
        opened = false
      }
      let note = { opened }
      let pass = false
      if (opened) {
        await page.waitForTimeout(1200)
        const y0 = await page.evaluate(() => window.scrollY)
        if (set.mobile) {
          // 手機 WebKit 沒有滾輪事件；程式捲 window 不受 overflow 限制，所以手機只看覆蓋層能捲＋html 被鎖
          await page.evaluate(() => document.querySelector('.case-overlay').scrollTo(0, 900))
        } else {
          await page.mouse.move(700, 450)
          for (let i = 0; i < 4; i++) {
            await page.mouse.wheel(0, 300)
            await page.waitForTimeout(120)
          }
        }
        await page.waitForTimeout(900)
        const locked = await page.evaluate(() => ({
          y: window.scrollY,
          overlayTop: Math.round(document.querySelector('.case-overlay').scrollTop),
          cls: document.documentElement.classList.contains('is-locked'),
          voyageLocked: window.__voyage.state.locked,
          htmlOverflow: getComputedStyle(document.documentElement).overflowY,
          dialog: !!document.querySelector('[role="dialog"]'),
          hash: location.hash,
        }))
        await page.screenshot({ path: join(out, `${tag}-case.jpg`), type: 'jpeg', quality: 72 })
        await page.keyboard.press('Escape')
        await page.waitForTimeout(1200)
        const closed = await page.evaluate(() => ({
          dialog: !!document.querySelector('[role="dialog"]'),
          cls: document.documentElement.classList.contains('is-locked'),
          hash: location.hash,
          y: window.scrollY,
        }))
        note = { y0, locked, closed }
        pass = locked.dialog && locked.cls && locked.voyageLocked && locked.overlayTop > 100 && /hidden|clip/.test(locked.htmlOverflow) && Math.abs(locked.y - y0) < 2 && !closed.dialog && !closed.cls && Math.abs(closed.y - y0) < 2
      }
      check(id('CASE'), `${tag}：case study 開得起來，背景鎖住不動、覆蓋層能捲，Esc 關掉後解鎖且留在原本的星球`, pass, JSON.stringify(note))
    }

    // MW-24：宇宙居民、IRIS 機庫、彩蛋在這個瀏覽器也要能用
    {
      const life = await page.waitForFunction(() => !!window.__life && !!window.__lifeActors && !!window.__hangar, null, { timeout: 20000 }).then(
        () => true,
        () => false,
      )
      const seen = {}
      if (life) {
        for (const stop of ['origin', 'constellation', 'belt']) {
          await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
          await page.waitForTimeout(4500)
          seen[stop] = await page.evaluate(() => window.__lifeActors().filter((a) => a.vis > 0.5 && a.onScreen).length)
        }
        await page.screenshot({ path: join(out, `${tag}-life-belt.jpg`), type: 'jpeg', quality: 72 })
      }
      check(id('LIFE-RESIDENTS'), `${tag}：母星、星雲、小行星帶都看得到居民`, life && Object.values(seen).filter((n) => n > 0).length === 3, JSON.stringify(seen))

      let hangar = { opened: false }
      if (life) {
        await page.evaluate(() => window.__hangar.open('paint'))
        const opened = await page.waitForSelector('.hangar[role="dialog"]', { timeout: 8000 }).then(
          () => true,
          () => false,
        )
        await page.waitForTimeout(1200)
        if (opened) {
          // 換一個塗裝，確認存檔
          await page.evaluate(() => document.querySelector('.hangar [role="radio"][aria-checked="false"]:not([aria-disabled="true"])')?.click())
          await page.waitForTimeout(600)
          await page.screenshot({ path: join(out, `${tag}-life-hangar.jpg`), type: 'jpeg', quality: 72 })
        }
        hangar = await page.evaluate((opened) => ({ opened, cls: document.documentElement.classList.contains('is-hangar'), saved: !!localStorage.getItem('life-v1') }), opened)
        await page.keyboard.press('Escape')
        await page.waitForTimeout(900)
        hangar.closed = await page.evaluate(() => !document.querySelector('.hangar[role="dialog"]') && !document.documentElement.classList.contains('is-locked'))
      }
      check(id('LIFE-HANGAR'), `${tag}：機庫開得起來、換塗裝會存檔、Esc 關掉後解鎖`, hangar.opened && hangar.cls && hangar.saved && hangar.closed, JSON.stringify(hangar))

      let egg = { found: false }
      if (life) {
        if (set.mobile) {
          for (let i = 0; i < 7; i++) {
            await page.locator('.topbar__brand').click()
            await page.waitForTimeout(90)
          }
        } else {
          for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) {
            await page.keyboard.press(k)
            await page.waitForTimeout(90)
          }
        }
        const found = await page.waitForFunction(() => window.__life.store.hasEgg('konami'), null, { timeout: 6000 }).then(
          () => true,
          () => false,
        )
        await page.waitForTimeout(500)
        egg = await page.evaluate((found) => ({ found, toast: !!document.querySelector('.egg-toast'), counter: document.querySelector('.egg-counter')?.textContent ?? '' }), found)
        await page.screenshot({ path: join(out, `${tag}-life-egg.jpg`), type: 'jpeg', quality: 72 })
      }
      check(id('LIFE-EGG'), `${tag}：彩蛋觸發得了（${set.mobile ? '連點字標 7 下' : '鍵盤 konami'}）、有通知與計數`, egg.found && egg.toast && /[1-9]\d?\/14/.test(egg.counter), JSON.stringify(egg))
    }

    check(id('ERR'), `${tag}：整趟 console 沒有錯`, errors.length === 0, errors.slice(0, 5).join(' ; '))
    meta[browserName][`${setName}Warnings`] = [...new Set(warnings)].slice(0, 10)
    await ctx.close()
  }
  await browser.close()
}

writeFileSync(join(out, 'xbrowser.json'), JSON.stringify({ at: new Date().toISOString(), meta, results }, null, 1))
server.kill('SIGTERM')
process.exit(results.some((r) => r.status === 'fail') ? 1 : 0)
