/**
 * 小行星帶（archive）作品：直接截「公開行銷頁／首頁」。
 *
 * - 不起任何本機服務、不登入、不用 mock：畫面就是訪客看到的公開頁面（沒有帳號資料）。
 * - 重跑：`node tools/capture/projects/_archive-sites.mjs [slug ...]`（不給 slug 就全部跑）
 * - 站掛了／回 4xx 的會跳過並印出 [skip]，不會留下半成品；該專案就維持 needsIllustration。
 * - 每站：1 張桌機（1440×900@2x → 1920×1200）＋ 1 張手機（390×844@3x → 780×1688）。
 *   截完要人工看圖（cookie 橫幅、破圖、載入中），不好看的手機版直接刪檔並從 media/<slug>.ts 拿掉。
 *
 * 2026-11-29 實測：laushu / virsody / hanaline / authme / mangachat 可截；
 * better2025.nightonlyltd.com 連不上、tian-wei.tw 回 404 → 見各自 facts.md。
 */
import { openPage, shot, finish } from '../lib.mjs'

/** 關掉常見的 cookie 橫幅／彈窗（找不到就算了） */
async function dismissOverlays(page) {
  const labels = ['全部接受', '接受全部', '接受', '同意', '我知道了', '知道了', 'Accept all', 'Accept All', 'Accept', 'I agree', 'Got it', 'OK']
  for (const t of labels) {
    const b = page.getByRole('button', { name: t, exact: true }).first()
    if (await b.isVisible().catch(() => false)) {
      await b.click({ timeout: 1500 }).catch(() => {})
      await page.waitForTimeout(400)
    }
  }
  // 還在的固定式橫幅直接藏掉
  await page.evaluate(() => {
    const sel = '[id*="cookie" i], [class*="cookie" i], [id*="consent" i], [class*="consent" i], [id*="onetrust" i], [class*="gdpr" i]'
    document.querySelectorAll(sel).forEach((el) => {
      const pos = getComputedStyle(el).position
      if (pos === 'fixed' || pos === 'sticky') el.style.setProperty('display', 'none', 'important')
    })
  }).catch(() => {})
}

const SITES = [
  { slug: 'laushu', url: 'https://laushu.app/', id: 'landing', colorScheme: 'light' },
  { slug: 'virsody', url: 'https://virsody.io/', id: 'landing', colorScheme: 'dark' },
  // hanaline：首頁會轉到創作者登入頁，頁尾有真實公司名，不收（改用 hanaline-creator.mjs 的 mock 畫面）
  { slug: 'authme', url: 'https://authme.com/zh_tw/', id: 'landing', colorScheme: 'light' },
  { slug: 'mangachat', url: 'https://game.mangachat.co/GZFPPgZ4IN0FPZI0ZoU76', id: 'landing', colorScheme: 'light' },
  { slug: 'better2025', url: 'https://better2025.nightonlyltd.com/', id: 'login', colorScheme: 'dark' },
  { slug: 'tianwei', url: 'https://tian-wei.tw/', id: 'landing', colorScheme: 'light' },
]

const only = process.argv.slice(2)
for (const site of SITES) {
  if (only.length && !only.includes(site.slug)) continue
  let n = 1
  for (const kind of ['web', 'phone']) {
    const { browser, page } = await openPage({ kind, colorScheme: site.colorScheme })
    try {
      const res = await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 30000 })
      if (!res || res.status() >= 400) {
        console.log(`[skip] ${site.slug} ${kind}: HTTP ${res ? res.status() : 'no response'}`)
        continue
      }
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
      await page.waitForTimeout(2500)
      await dismissOverlays(page)
      await page.evaluate(() => window.scrollTo(0, 0))
      const id = kind === 'phone' ? `${site.id}-mobile` : site.id
      await shot(page, site.slug, n, id, { kind, settleMs: 800 })
      n += 1
    } catch (e) {
      console.log(`[skip] ${site.slug} ${kind}: ${String(e.message).split('\n')[0]}`)
    } finally {
      await finish(browser)
    }
  }
}
