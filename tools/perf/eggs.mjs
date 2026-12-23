#!/usr/bin/env node
/**
 * MW-23 彩蛋驗收（production build）：逐一觸發 14 個彩蛋，確認各自解鎖對的東西、通知、計數、收集冊。
 *   npm run build && node tools/perf/eggs.mjs [desktop|mobile|static ...]   （不帶＝三組都跑）
 * 一半以上用真的操作（鍵盤 konami、console iris.hello()、機庫裡打名字、訊號站之後按 ↓、跳完 14 站、?life-hour 深夜、
 * 手機連點字標），其餘用 window.__life.bus.emit 餵 MW-21／MW-22 會發的事件。
 * 輸出：docs/redesign/screens/life-eggs-*.jpg、docs/features/MW-23_eggs/report/checks.json；有 fail 就 exit 1。
 * MW-24 加了回饋細節的檢查（id 帶 FX-）：暈眩的三顆星、立正、星球本體抖動、愛心、伸展、四張圖卡、星圖節點、
 * VOYAGE COMPLETE 讀數、點遠方恆星開深空信箱。
 * 需要 tools/capture 的 playwright（cd tools/capture && npm install）。用 :5201。
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium, devices } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const shots = join(ROOT, 'docs/redesign/screens')
const report = join(ROOT, 'docs/features/MW-23_eggs/report')
mkdirSync(shots, { recursive: true })
mkdirSync(report, { recursive: true })
const PORT = 5201
const want = new Set(process.argv.slice(2).length ? process.argv.slice(2) : ['desktop', 'mobile', 'static'])

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', ...(process.env.DIST ? ['--outDir', process.env.DIST] : [])], { cwd: ROOT, stdio: 'ignore' })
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
const results = []
const check = (id, title, pass, note = '') => {
  results.push({ id, title, status: pass ? 'pass' : 'fail', note: String(note).slice(0, 600) })
  console.log(pass ? 'PASS' : 'FAIL', id, title, note ? `— ${String(note).slice(0, 240)}` : '')
}

const UNLOCKS = {
  konami: 'trail:rainbow',
  dizzy: 'charm:flag',
  'planet-knock': 'paint:blueprint',
  'whale-song': 'antenna:halo',
  'all-creatures': 'wing:fin',
  'all-locals': 'thruster:ramjet',
  'wave-back': 'antenna:twin-whip',
  'pip-friend': 'charm:pip',
  'night-sky': 'paint:aurora',
  console: 'paint:terminal',
  'hidden-lane': 'thruster:warp-coil',
  'full-voyage': 'paint:gold',
  'captain-name': null,
  lullaby: 'wing:solar',
}
const LOCALS = ['survey-drone', 'sync-shuttle', 'wisp', 'lantern-ferry', 'ring-butler', 'ledger-freighter', 'exhibit-buoy', 'link-courier', 'seat-lantern']

async function open(label, { viewport, query, touch = false, device = null, init = null }) {
  const ctx = await browser.newContext(device ? { ...devices[device] } : { viewport, hasTouch: touch, isMobile: touch })
  await ctx.addInitScript((seed) => {
    localStorage.setItem('preferred-language', 'zh')
    sessionStorage.setItem('life-hangar-hint', '1') // 不要 origin 的機庫提示搶泡泡
    if (seed) localStorage.setItem('life-v1', seed)
  }, init)
  const page = await ctx.newPage()
  const errors = []
  const logs = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    logs.push(m.text())
  })
  await page.goto(`${base}voyage.html?${query}`)
  await page.waitForFunction(() => !!window.__voyage && !!window.__life && !!window.iris, null, { timeout: 30000 })
  await page.evaluate(() => {
    document.querySelector('.debug:not(.is-closed) .debug__toggle')?.click()
    window.__eggLog = []
    window.__life.bus.on('egg:found', (e) => window.__eggLog.push(e.egg))
  })
  return { ctx, page, errors, logs, label }
}

const shot = (page, name) => page.screenshot({ path: join(shots, `life-eggs-${name}.jpg`), type: 'jpeg', quality: 80 })
const has = (page, egg) => page.evaluate((id) => window.__life.store.hasEgg(id), egg)
const unlocked = (page, id) => page.evaluate((u) => window.__life.store.isUnlocked(u), id)
const emit = (page, events) => page.evaluate((list) => list.forEach((e) => window.__life.bus.emit(e)), events)
const goTo = async (page, key, wait = 1500) => {
  await page.evaluate((k) => window.__voyage.goTo(k, { immediate: true }), key)
  await page.waitForTimeout(wait)
}
/** 天體上一個「點得到」的點（不在面板、按鈕、鎖定環上）；沒有就回 null */
const UI = 'a, button, input, textarea, select, .glass, [data-panel], .glass-panel, .case-overlay, [role="dialog"]'
const freePoint = (page, body) =>
  page.evaluate(
    ({ body, UI }) => {
      const a = window.__anchors.get(body)
      if (!a?.visible) return null
      const pts = []
      for (let dx = -0.8; dx <= 0.8; dx += 0.2)
        for (let dy = -0.8; dy <= 0.8; dy += 0.2) {
          const x = a.x + dx * a.r
          const y = a.y + dy * a.r
          if (Math.hypot(dx, dy) > 0.85 || x < 4 || y < 4 || x > innerWidth - 4 || y > innerHeight - 4) continue
          const el = document.elementFromPoint(x, y)
          // 第一下不要剛好點在居民身上（那會算打招呼）
          const onActor = window.__lifeActors().some((r) => r.pokeable && r.vis > 0.3 && Math.hypot(x - r.x, y - r.y) < Math.max(22, r.r) + 12)
          if (el && !el.closest(UI) && !onActor) pts.push([Math.round(x), Math.round(y)])
        }
      return pts.length ? pts[Math.floor(pts.length / 2)] : null
    },
    { body, UI },
  )
async function expectEgg(tag, page, egg, how) {
  const ok = await page.waitForFunction((id) => window.__life.store.hasEgg(id), egg, { timeout: 6000 }).then(
    () => true,
    () => false,
  )
  const u = UNLOCKS[egg]
  const unlockOk = u ? await unlocked(page, u) : true
  check(`${tag}-${egg}`, `${egg}：${how}→ 找到${u ? `、解鎖 ${u}` : ''}`, ok && unlockOk, JSON.stringify({ found: ok, unlock: u, unlocked: unlockOk }))
}

/* ───────────────────────── 桌機（high） ───────────────────────── */
if (want.has('desktop')) {
  const tag = 'D'
  const { ctx, page, errors, logs } = await open('desktop', { viewport: { width: 1440, height: 900 }, query: 'tier=high&debug=1&life-hour=12' })
  await goTo(page, 'origin', 3000)

  // 新訪客：計數入口不出現；console 招呼有印
  check(`${tag}-COUNTER-0`, '還沒找到任何彩蛋時看不到計數入口', (await page.locator('.egg-counter').count()) === 0)
  check(`${tag}-CONSOLE-0`, 'console 印出 IRIS online 的招呼與 iris.help() 提示', logs.some((t) => t.includes('IRIS online') && t.includes('iris.help()')))

  // 方向鍵照常跳站（旁聽，不攔）
  const before = await page.evaluate(() => window.__voyage.state.station?.key)
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(2600)
  const after = await page.evaluate(() => window.__voyage.state.station?.key)
  check(`${tag}-NORMAL-arrow`, '方向鍵 ↓ 照常跳到下一站', before !== after, `${before} → ${after}`)

  // 1. konami：真的按鍵
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) {
    await page.keyboard.press(k)
    await page.waitForTimeout(90)
  }
  await expectEgg(tag, page, 'konami', '鍵盤 ↑↑↓↓←→←→BA ')
  await page.waitForTimeout(500)
  await shot(page, 'desktop-1-konami-toast')
  const toast = await page.evaluate(() => {
    const host = document.querySelector('.egg-toast-host')
    const t = host?.querySelector('.egg-toast')
    const r = t?.getBoundingClientRect()
    const panels = [...document.querySelectorAll('main .glass')].filter((el) => !el.closest('[data-absent]')).map((el) => el.getBoundingClientRect())
    const overlapsPanel = panels.some((p) => r && r.right > p.left && r.left < p.right && r.bottom > p.top && r.top < p.bottom)
    return {
      role: host?.getAttribute('role'),
      live: host?.getAttribute('aria-live'),
      text: t?.textContent ?? '',
      w: r?.width ?? 0,
      overlapsPanel,
    }
  })
  check(`${tag}-TOAST`, '通知：role=status／aria-live=polite、// LOG +1＋名稱＋解鎖、寬 ≤ 320、不壓面板', toast.role === 'status' && toast.live === 'polite' && toast.text.includes('LOG +1') && toast.text.includes('作弊碼') && toast.text.includes('彩虹') && toast.w <= 320 && !toast.overlapsPanel, JSON.stringify(toast))
  const counter = await page.evaluate(() => {
    const b = document.querySelector('.egg-counter')
    const r = b?.getBoundingClientRect()
    return b ? { label: b.getAttribute('aria-label'), text: b.textContent, w: r.width, h: r.height } : null
  })
  check(`${tag}-COUNTER-1`, '找到第一個之後出現 ◈ 1/14 計數（button、aria-label、≥ 44×44）', !!counter && counter.text.includes('1/14') && !!counter.label && counter.w >= 44 && counter.h >= 44, JSON.stringify(counter))
  await page.waitForTimeout(4500)
  check(`${tag}-TOAST-auto`, '通知 4 秒後自己收掉', (await page.locator('.egg-toast').count()) === 0)

  // 2. console：真的呼叫 iris.hello()
  await page.evaluate(() => window.iris.hello())
  await expectEgg(tag, page, 'console', 'console 輸入 iris.hello() ')

  // 3. captain-name：真的在機庫打名字
  await page.evaluate(() => window.__hangar.open('paint'))
  await page.waitForSelector('.hangar[role="dialog"]')
  await page.waitForTimeout(900)
  await page.locator('.hangar__name').fill('roy')
  await expectEgg(tag, page, 'captain-name', '機庫命名 roy ')
  check(`${tag}-FX-salute`, 'captain-name：IRIS 立正（guide.state.hangar.saluteAt 剛被設）', await page.evaluate(() => performance.now() / 1000 - window.__guide.state.hangar.saluteAt < 3))
  check(`${tag}-NORMAL-name`, '命名照樣存檔（appearance.name＝roy）', (await page.evaluate(() => window.__life.store.get().appearance.name)) === 'roy')

  // 4. dizzy：一次拖曳 3 圈（約 1600px，超過視窗寬，用事件）
  await emit(page, [{ type: 'hangar:spin', turns: 1 }, { type: 'hangar:spin', turns: 2 }, { type: 'hangar:spin', turns: 3 }])
  await expectEgg(tag, page, 'dizzy', 'hangar:spin turns 1→3 ')
  await page.waitForSelector('.egg-iris--dizzy', { state: 'attached', timeout: 1800 }).catch(() => undefined)
  await page.waitForTimeout(250)
  const stars = await page.evaluate(() => {
    const el = document.querySelector('.egg-iris--dizzy')
    return { n: el?.querySelectorAll('i').length ?? 0, text: el?.textContent ?? '', opacity: el ? getComputedStyle(el).opacity : null, pe: el ? getComputedStyle(el).pointerEvents : null }
  })
  check(`${tag}-FX-dizzy`, 'dizzy：IRIS 頭上三顆繞圈的小星星（跟著 IRIS、不擋點擊）', stars.n === 3 && stars.text === '✦✦✦' && stars.opacity === '1' && stars.pe === 'none', JSON.stringify(stars))
  await shot(page, 'desktop-8-dizzy-stars')
  await page.waitForTimeout(2200)
  check(`${tag}-FX-dizzy-gone`, 'dizzy：星星 2 秒後收掉', (await page.locator('.egg-iris').count()) === 0)
  await page.locator('.hangar__name').fill('')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(800)

  // 5. planet-knock：真的用滑鼠連點母星 7 下（MW-24：目前這一站的作品星球被「開案例」的鎖定環蓋住，敲得到的是母星）
  await goTo(page, 'origin', 3200)
  const home = await freePoint(page, 'homeworld')
  if (home)
    for (let c = 1; c <= 7; c++) {
      await page.mouse.click(home[0], home[1])
      await page.waitForTimeout(150)
    }
  await expectEgg(tag, page, 'planet-knock', `滑鼠連點母星 7 下（${home ? home.join(',') : '找不到可點的位置'}）`)
  check(`${tag}-NORMAL-knock`, '敲母星不會跳站、不會開任何覆蓋層', await page.evaluate(() => window.__voyage.state.station?.key === 'origin' && !window.__voyage.state.locked))
  // 作品星球：目前這一站那顆照常「點一下開案例」（彩蛋不改變正常操作）；回饋用事件餵
  await goTo(page, 'planet-ghost', 3000)
  for (let c = 1; c <= 7; c++) {
    await emit(page, [{ type: 'body:knock', body: 'planet-ghost', count: c }])
    await page.waitForTimeout(c === 7 ? 250 : 120)
  }
  await page.waitForTimeout(700)
  check(`${tag}-FX-knock`, 'planet-knock：星球本體跟著抖（第 3、5、7 下）', (await page.evaluate(() => window.__eggFx.shakes)) >= 1, `shakes ${await page.evaluate(() => window.__eggFx.shakes)}`)
  await shot(page, 'desktop-2-knock')

  // 6–8, 14：其餘 MW-21／22 的事件
  await emit(page, [{ type: 'resident:hold', kind: 'whale', ms: 3000 }])
  await expectEgg(tag, page, 'whale-song', 'resident:hold whale 3000ms ')
  await emit(page, [{ type: 'encounter:start', encounter: 'flash', kind: 'scout' }, { type: 'encounter:end', encounter: 'flash', kind: 'scout', answered: true }])
  await expectEgg(tag, page, 'wave-back', 'flash 被回應 ')
  await emit(page, [1, 2, 3].map((stations) => ({ type: 'pip:follow', stations })))
  await expectEgg(tag, page, 'pip-friend', 'pip:follow ×3 ')
  await page.waitForSelector('.egg-iris--hearts', { state: 'attached', timeout: 1800 }).catch(() => undefined)
  check(`${tag}-FX-hearts`, 'pip-friend：IRIS 頭上冒三顆愛心', (await page.evaluate(() => document.querySelector('.egg-iris--hearts')?.textContent)) === '♥♥♥')
  await shot(page, 'desktop-9-pip-hearts')
  check(`${tag}-pip-equip`, '小跟班：皮普自動裝上掛件', (await page.evaluate(() => window.__life.store.get().appearance.parts.charm)) === 'pip')
  await emit(page, [{ type: 'iris:sleep' }, { type: 'iris:wake', sleptMs: 41000 }])
  await expectEgg(tag, page, 'lullaby', 'iris:wake sleptMs 41000 ')
  check(`${tag}-FX-stretch`, 'lullaby：IRIS 醒來伸展（stretchAt 剛被設）', await page.evaluate(() => performance.now() / 1000 - window.__guide.state.hangar.stretchAt < 3))

  // 遇過誰：resident:poke → met
  await emit(page, ['whale', 'jelly', 'plankton', 'pip'].map((kind) => ({ type: 'resident:poke', kind, count: 1 })))
  await expectEgg(tag, page, 'all-creatures', '四種生物都點過 ')
  // 通知要排隊（前面還有幾張，每張 4 秒）
  const cards = await page.waitForSelector('.egg-toast[data-egg="all-creatures"] .egg-toast__cards', { timeout: 30000 }).then(
    () => page.evaluate(() => [...document.querySelectorAll('.egg-toast__cards img')].map((i) => i.getAttribute('src'))),
    () => [],
  )
  check(`${tag}-FX-cards`, 'all-creatures：通知裡四張生物圖卡翻開', cards.length === 4 && cards.every((s) => /cards\/(whale|jelly|plankton|pip)\.webp$/.test(s)), JSON.stringify(cards))
  await page.waitForTimeout(1100)
  await shot(page, 'desktop-10-creature-cards')
  await emit(page, LOCALS.map((kind) => ({ type: 'resident:poke', kind, count: 1 })))
  await expectEgg(tag, page, 'all-locals', '八種在地居民都點過 ')
  const map = await page.evaluate(() => ({
    cls: document.documentElement.classList.contains('egg-starmap'),
    subs: document.querySelectorAll('.starmap__node--sub').length,
    anim: getComputedStyle(document.querySelector('.starmap__node--sub .starmap__pip')).animationName,
  }))
  check(`${tag}-FX-starmap`, 'all-locals：星圖九顆作品星球的節點依序亮', map.cls && map.subs === 9 && map.anim === 'egg-node', JSON.stringify(map))
  await page.waitForTimeout(900)
  await shot(page, 'desktop-11-starmap-nodes')
  const met = await page.evaluate(() => Object.keys(window.__life.store.get().progress.met).length)
  check(`${tag}-MET`, 'resident:poke 有記進 progress.met（13 種）', met === 13, `met ${met}`)

  // 12. full-voyage：真的跳完 14 站（從頭）
  const keys = await page.evaluate(() => window.__voyage.state.layout.stations.map((s) => s.key))
  for (const k of keys) await goTo(page, k, 700)
  await expectEgg(tag, page, 'full-voyage', `依序跳過 ${keys.length} 站、停在訊號站 `)
  const readout = await page.evaluate(() => getComputedStyle(document.querySelector('.readout__voyage'), '::after').content)
  check(`${tag}-FX-readout`, 'full-voyage：左下角航段讀數換成 VOYAGE COMPLETE', readout.includes('VOYAGE COMPLETE'), readout)
  await page.waitForTimeout(600)
  await shot(page, 'desktop-3-voyage')

  // 11. hidden-lane：真的在訊號站之後按 3 次 ↓
  await page.waitForTimeout(1500)
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(350)
  }
  await expectEgg(tag, page, 'hidden-lane', '訊號站之後 4 秒內按 3 次 ↓ ')
  const deep = await page.waitForSelector('.deep-field[role="dialog"]', { timeout: 4000 }).then(
    () => true,
    () => false,
  )
  await page.waitForTimeout(700)
  const deepInfo = await page.evaluate(() => {
    const d = document.querySelector('.deep-field')
    return { modal: d?.getAttribute('aria-modal'), focusIn: !!d?.contains(document.activeElement), text: d?.textContent ?? '', locked: document.documentElement.classList.contains('is-locked') }
  })
  check(`${tag}-DEEP`, '深空信箱：modal dialog、焦點在裡面、有站數與彩蛋進度、鎖捲動', deep && deepInfo.modal === 'true' && deepInfo.focusIn && /\d+／\d+ 站/.test(deepInfo.text) && deepInfo.text.includes('彩蛋') && deepInfo.locked, JSON.stringify({ ...deepInfo, text: deepInfo.text.slice(0, 120) }))
  await shot(page, 'desktop-4-deep-field')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  check(`${tag}-DEEP-esc`, 'Esc 關掉深空信箱、捲動解鎖', await page.evaluate(() => !document.querySelector('.deep-field') && !document.documentElement.classList.contains('is-locked')))

  // 9. night-sky 在另一頁（?life-hour=2）測；這裡先確認 13/14，收集冊
  await page.waitForTimeout(4500 * 2)
  await page.keyboard.press('l')
  await page.waitForSelector('.hangar [data-tab="logbook"][aria-selected="true"]', { timeout: 6000 }).catch(() => undefined)
  await page.waitForSelector('.logbook', { timeout: 6000 }).catch(() => undefined)
  await page.waitForTimeout(1200)
  const book = await page.evaluate(() => {
    const eggs = [...document.querySelectorAll('.logbook__egg')]
    const mons = [...document.querySelectorAll('.logbook__mon')]
    return {
      eggs: eggs.length,
      found: eggs.filter((e) => e.classList.contains('is-found')).length,
      hiddenHint: eggs.find((e) => !e.classList.contains('is-found'))?.getAttribute('aria-label') ?? '',
      mons: mons.length,
      met: mons.filter((e) => e.classList.contains('is-met')).length,
      focusable: [...eggs, ...mons].every((e) => e.tabIndex >= -1 && (e.getAttribute('aria-label') || e.textContent.trim())),
      counter: document.querySelector('.egg-counter')?.textContent ?? '',
    }
  })
  check(`${tag}-LOGBOOK`, '按 L 開收集冊：14 格彩蛋（13 找到、沒找到的是 ???＋模糊提示）、20 格居民（13 遇過）', book.eggs === 14 && book.found === 13 && book.hiddenHint.startsWith('???') && book.mons === 20 && book.met === 13 && book.focusable, JSON.stringify(book))
  await shot(page, 'desktop-5-logbook')
  // 從收集冊跳到機庫選項
  await page.locator('.logbook__egg[data-egg="konami"] .logbook__jump').click()
  await page.waitForTimeout(400)
  check(`${tag}-LOGBOOK-jump`, '點「解鎖：彩虹」跳到機庫的光色分頁', await page.evaluate(() => document.querySelector('.hangar [data-tab="glow"]')?.getAttribute('aria-selected') === 'true'))
  await page.keyboard.press('Escape')

  check(`${tag}-ERR`, '桌機：console 沒有錯', errors.length === 0, errors.join(' ; '))
  await ctx.close()

  // 深夜：?life-hour=2 停 10 秒 → night-sky；第 14 個 → 船長冠、ALL FOUND
  {
    const seed = await (async () => {
      const all = Object.fromEntries(Object.keys(UNLOCKS).filter((e) => e !== 'night-sky').map((e) => [e, Date.now()]))
      return JSON.stringify({ v: 1, appearance: {}, progress: { eggs: all, met: {}, unlocked: Object.values(UNLOCKS).filter(Boolean) } })
    })()
    const n = await open('night', { viewport: { width: 1440, height: 900 }, query: 'tier=high&debug=1&life-hour=2', init: seed })
    await goTo(n.page, 'signal', 2500)
    await n.page.waitForTimeout(9000)
    await expectEgg('N', n.page, 'night-sky', '?life-hour=2 停留 10 秒 ')
    check('N-crown', '14 個都找到：解鎖船長冠', await unlocked(n.page, 'charm:crown'))
    await n.page.waitForTimeout(600)
    await shot(n.page, 'desktop-6-aurora')
    await n.page.waitForTimeout(4200)
    // 遠方恆星：飛進訊號站那一段（到站前 30vh，面板還沒進場）出現、不在面板上；點它開深空信箱
    await n.page.evaluate(() => {
      const v = window.__voyage.state
      window.scrollTo(0, (v.layout.stations.at(-1).atVh - 30) * v.vhPx)
    })
    await n.page.waitForTimeout(2200)
    const star = await n.page.evaluate(() => {
      const el = document.querySelector('.egg-star')
      const r = el?.getBoundingClientRect()
      const panels = [...document.querySelectorAll('main .glass')].filter((g) => !g.closest('[data-absent]')).map((g) => g.getBoundingClientRect())
      return { shown: !!el && !el.hidden, w: r?.width, h: r?.height, x: r?.left, y: r?.top, onPanel: panels.some((p) => r && r.right > p.left && r.left < p.right && r.bottom > p.top && r.top < p.bottom) }
    })
    check('N-FX-star', 'hidden-lane：飛進訊號站時遠方恆星可以點（44×44、不壓面板）', star.shown && star.w >= 44 && star.h >= 44 && !star.onPanel, JSON.stringify(star))
    await shot(n.page, 'desktop-12-far-star-meteors')
    if (star.shown) await n.page.locator('.egg-star').click()
    const opened = await n.page.waitForSelector('.deep-field[role="dialog"]', { timeout: 4000 }).then(
      () => true,
      () => false,
    )
    check('N-FX-star-open', 'hidden-lane：點遠方恆星 → 開深空信箱', opened)
    await n.page.keyboard.press('Escape')
    await n.page.waitForTimeout(500)
    await n.page.keyboard.press('l')
    await n.page.waitForSelector('.logbook', { timeout: 6000 }).catch(() => undefined)
    await n.page.waitForTimeout(800)
    check('N-stamp', '收集冊封面蓋 ALL FOUND', (await n.page.locator('.logbook__stamp').count()) === 1)
    await shot(n.page, 'desktop-7-all-found')
    check('N-ERR', '深夜：console 沒有錯', n.errors.length === 0, n.errors.join(' ; '))
    await n.ctx.close()
  }
}

/* ───────────────────────── 手機（觸控） ───────────────────────── */
if (want.has('mobile')) {
  const tag = 'M'
  const { ctx, page, errors } = await open('mobile', { device: 'iPhone 13', query: 'tier=mid&debug=1&life-hour=12' })
  await goTo(page, 'origin', 2500)
  // konami 觸控版：2 秒內連點 ROY.DEV 字標 7 下
  for (let i = 0; i < 7; i++) {
    await page.locator('.topbar__brand').tap()
    await page.waitForTimeout(120)
  }
  await expectEgg(tag, page, 'konami', '連點 ROY.DEV 字標 7 下 ')
  await page.waitForTimeout(400)
  await shot(page, 'mobile-1-toast')
  const mt = await page.evaluate(() => {
    const r = document.querySelector('.egg-toast')?.getBoundingClientRect()
    const panels = [...document.querySelectorAll('main .glass')].filter((el) => !el.closest('[data-absent]')).map((el) => el.getBoundingClientRect())
    return { shown: !!r, overlaps: panels.some((p) => r && r.right > p.left && r.left < p.right && r.bottom > p.top && r.top < p.bottom), top: r?.top }
  })
  check(`${tag}-TOAST`, '手機：通知出現在頂列下面、不壓卡片', mt.shown && !mt.overlaps, JSON.stringify(mt))
  // console 觸控版：機庫命名 SUDO
  await page.locator('.hangar-btn').tap()
  await page.waitForSelector('.hangar[role="dialog"]')
  await page.waitForTimeout(900)
  await page.locator('.hangar__name').fill('SUDO')
  await expectEgg(tag, page, 'console', '機庫命名 SUDO ')
  await page.locator('.hangar__name').fill('')
  // 收集冊：觸控提示
  await page.locator('.hangar [data-tab="logbook"]').tap()
  await page.waitForSelector('.logbook', { timeout: 6000 })
  await page.waitForTimeout(800)
  const touchHint = await page.evaluate(() => document.querySelector('.logbook__egg[data-egg="whale-song"]')?.textContent ?? '')
  check(`${tag}-touch-hint`, '收集冊在觸控裝置顯示觸控版提示', touchHint.includes('觸控') && touchHint.includes('長按'), touchHint)
  await shot(page, 'mobile-2-logbook')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)
  // planet-knock 觸控版：飛向星球的途中（卡片還沒出現）連點 7 下
  await goTo(page, 'planet-ghost', 1500)
  await page.evaluate(() => {
    const v = window.__voyage.state
    window.scrollTo(0, (v.layout.stations.find((s) => s.key === 'planet-ghost').atVh - 22) * v.vhPx)
  })
  await page.waitForTimeout(3000)
  const tapAt = await freePoint(page, 'planet-ghost')
  if (tapAt)
    for (let c = 1; c <= 7; c++) {
      await page.touchscreen.tap(tapAt[0], tapAt[1])
      await page.waitForTimeout(150)
    }
  await expectEgg(tag, page, 'planet-knock', `飛近途中連點星球 7 下（${tapAt ? tapAt.join(',') : '找不到可點的位置'}）`)
  // hidden-lane 觸控版：訊號站到底後再往上滑 3 次
  await goTo(page, 'signal', 2500)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(1500)
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => {
      const t = (y) => new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: y })
      // Lenis 讀 targetTouches[0]：要帶齊
      document.body.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(600)], targetTouches: [t(600)], changedTouches: [t(600)] }))
      document.body.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], targetTouches: [], changedTouches: [t(450)] }))
    })
    await page.waitForTimeout(300)
  }
  await expectEgg(tag, page, 'hidden-lane', '訊號站到底後往上滑 3 次 ')
  await page.waitForTimeout(900)
  await shot(page, 'mobile-3-deep-field')
  check(`${tag}-ERR`, '手機：console 沒有錯', errors.length === 0, errors.join(' ; '))
  await ctx.close()
}

/* ───────────────────────── static（reduced-motion） ───────────────────────── */
if (want.has('static')) {
  const tag = 'S'
  const { ctx, page, errors } = await open('static', { viewport: { width: 1280, height: 800 }, query: 'tier=static&debug=1&life-hour=12' })
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k)
  await expectEgg(tag, page, 'konami', 'static 鍵盤 konami ')
  const sweep = await page.evaluate(() => document.documentElement.classList.contains('egg-rainbow'))
  check(`${tag}-sweep`, 'static：HUD 框線彩虹掃一圈（html.egg-rainbow）', sweep)
  await page.waitForTimeout(300)
  await shot(page, 'static-1-konami')
  // static 觸發不了的不算
  await emit(page, [{ type: 'resident:hold', kind: 'whale', ms: 3000 }])
  await page.waitForTimeout(300)
  check(`${tag}-no-3d-eggs`, 'static：需要 3D 的彩蛋（whale-song）不算', !(await has(page, 'whale-song')))
  // hidden-lane：頁面到底後再按 3 次 ↓
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(800)
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(250)
  }
  await expectEgg(tag, page, 'hidden-lane', 'static 頁面到底再按 3 次 ↓ ')
  await page.waitForSelector('.deep-field', { timeout: 3000 }).catch(() => undefined)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(4500 * 2)
  await page.keyboard.press('l')
  await page.waitForSelector('.logbook', { timeout: 6000 }).catch(() => undefined)
  await page.waitForTimeout(500)
  const needs = await page.evaluate(() => document.querySelectorAll('.logbook__egg:not(.is-found) .logbook__egg-meta').length)
  check(`${tag}-needs-motion`, 'static 收集冊：觸發不了的標「需要開啟動態」（8 個）', needs === 8, `labelled ${needs}`)
  await shot(page, 'static-2-logbook')
  check(`${tag}-ERR`, 'static：console 沒有錯', errors.length === 0, errors.join(' ; '))
  await ctx.close()
}

await browser.close()
writeFileSync(join(report, 'checks.json'), JSON.stringify({ at: new Date().toISOString(), results }, null, 2))
const failed = results.filter((r) => r.status === 'fail')
console.log(`\n${results.length - failed.length}/${results.length} pass`)
process.exit(failed.length ? 1 : 0)
