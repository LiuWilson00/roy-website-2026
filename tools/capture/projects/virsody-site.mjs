/**
 * Virsody 官網（MW-12）：新版首頁與定價頁——使用者在主產品 repo 做的 IndexV2 與定價表。
 *
 * - 公開行銷頁：不登入、不起本機服務、不用 mock；畫面沒有帳號或客戶資料。
 * - 重跑：`node tools/capture/projects/virsody-site.mjs [only-id ...]`
 * - 顧客回饋區有（已遮蔽的）人名，不截。
 */
import { openPage, shot, record, finish } from '../lib.mjs'

const SLUG = 'virsody'
const HOME = 'https://virsody.io/'
const only = process.argv.slice(2)
const want = (id) => !only.length || only.includes(id)

async function ready(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
  await page.waitForTimeout(2500)
}
/** 把某個標題捲到離視窗上緣 offset px 的位置 */
async function scrollToText(page, text, offset = 140) {
  await page.evaluate(
    ([t, o]) => {
      const el = [...document.querySelectorAll('h1,h2,h3,div,p')].find((e) => e.children.length === 0 && e.textContent.trim() === t)
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + scrollY - o)
    },
    [text, offset],
  )
  await page.waitForTimeout(1200)
}

const { browser, page } = await openPage({ kind: 'web', colorScheme: 'dark' })
try {
  if (want('site-solutions')) {
    await ready(page, HOME)
    await scrollToText(page, '社團、畢業製作展覽', 260)
    await shot(page, SLUG, 21, 'site-solutions', { settleMs: 800 })
  }
  if (want('site-steps')) {
    await ready(page, HOME)
    await scrollToText(page, '策展三步驟', 110)
    await shot(page, SLUG, 22, 'site-steps', { settleMs: 800 })
  }
  if (want('site-pricing')) {
    await ready(page, 'https://virsody.io/pricing')
    await scrollToText(page, '輕量方案', 200)
    await shot(page, SLUG, 23, 'site-pricing', { settleMs: 800 })
  }
} finally {
  await finish(browser)
}

if (want('flow-site-scroll')) {
  await record(
    { kind: 'web' },
    SLUG,
    24,
    'flow-site-scroll',
    async (p) => {
      // 從首屏一路滑到定價表（顧客回饋之前停）
      await p.evaluate(async () => {
        const end = (document.querySelector('.pricing-container')?.getBoundingClientRect().top ?? 4000) + scrollY + 420
        const t0 = performance.now()
        const dur = 9000
        await new Promise((done) => {
          const step = (now) => {
            const k = Math.min(1, (now - t0) / dur)
            window.scrollTo(0, end * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2))
            if (k < 1) requestAnimationFrame(step)
            else done()
          }
          requestAnimationFrame(step)
        })
      })
      await p.waitForTimeout(600)
    },
    { prepare: (p) => ready(p, HOME), maxSeconds: 10 },
  )
}
