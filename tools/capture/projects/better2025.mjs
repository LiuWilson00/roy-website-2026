/**
 * better2025（Gummy B 線上試聽會，復古 Mac OS 桌面風活動站）
 *
 * 線上站 https://better2025.nightonlyltd.com/ 於 2026-11-29 憑證失效／回 404（活動已結束），
 * 所以改用本機 repo 既有的 production build（純前端 SPA，沒有後端、沒有使用者資料）：
 *
 *   # 只讀地把 dist 當靜態檔案伺服（不在原 repo 裡 install／build／寫檔）
 *   python3 -m http.server 4700 --bind 127.0.0.1 --directory ~/Desktop/Projects/nightonly-better-2025/dist
 *   node tools/capture/projects/better2025.mjs
 *   # 截完把 http.server 關掉
 *
 * 畫面內容是活動公開過的宣傳素材（專輯資料夾、影片背景），沒有個資，不需要 mock。
 * 進站通行碼是寫在前端 bundle 裡的活動碼（src/components/LoginModal/index.tsx），用環境變數帶入：
 *   BETTER2025_CODE=<通行碼> node tools/capture/projects/better2025.mjs
 */
import { openPage, shot, finish } from '../lib.mjs'

const BASE = process.env.BETTER2025_URL || 'http://127.0.0.1:4700/'
const CODE = process.env.BETTER2025_CODE || ''
const SLUG = 'better2025'

async function enter(page) {
  await page.goto(BASE, { waitUntil: 'load' })
  await page.waitForTimeout(4000)
}

// 1) 登入畫面（桌機）
{
  const { browser, page } = await openPage({ kind: 'web' })
  await enter(page)
  await shot(page, SLUG, 1, 'login', { settleMs: 800 })
  // 2) 進到桌面
  if (CODE) {
    await page.locator('input.password-input').fill(CODE)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(5000)
    await shot(page, SLUG, 2, 'desktop', { settleMs: 800 })
  }
  await finish(browser)
}
