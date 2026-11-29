/**
 * Lonely Island 活動網站擷取（MW-2）。
 *
 * 來源：~/Desktop/Projects/lonely-island-website（LiuWilson00/lonely-island-website，本地 HEAD 2024-08-16）。
 * 起法：git clone --local 到 worktrees/_sources/lonely-island-website → npm ci → npx next dev -p 4804
 * 純前端（Next.js App Router，資料是 repo 內的 JSON），沒有後端、沒有 mock。
 * 不截 /invitation/[hash]（data/users.json 是真實受邀者名單）與 /portfolio（只有佔位假資料）。
 *
 * 跑法：node tools/capture/projects/lonely-island.mjs
 */
import { openPage, shot, finish } from '../lib.mjs'
const BASE = 'http://localhost:4804'
const SLUG = 'lonely-island'
const pages = (process.env.PAGES || 'home,introduction').split(',')
const { browser, page } = await openPage({ kind: 'web', colorScheme: 'light' })
let n = 1
for (const id of pages) {
  await page.goto(`${BASE}/${id}`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  await shot(page, SLUG, n++, id)
}
if (process.env.PHONE !== '0') {
  const m = await openPage({ kind: 'phone', colorScheme: 'light' })
  await m.page.goto(`${BASE}/home`, { waitUntil: 'networkidle' })
  await m.page.waitForTimeout(1500)
  await shot(m.page, SLUG, n++, 'home-mobile', { kind: 'phone' })
  await finish(m.browser)
}
await finish(browser)
