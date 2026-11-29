#!/usr/bin/env node
/**
 * 勞鼠 Laushu（slug: laushu）事務所端 React app（monorepo「laushu_neo」的 apps/accountant）素材擷取。
 * 01／02（landing）是既有素材，本腳本從 11 開始編號。
 *
 * ── 怎麼把 app 起起來（都在副本裡做，不動原 repo）──────────────────────────────
 *   S=/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources/laushu-neo
 *   mkdir -p $S && git -C /Users/weiliu/Desktop/Projects/laushu/laoshuFrontendReact archive origin/main | tar -x -C $S
 *   (cd $S && pnpm install)
 *   # .env 是自己寫的假值，不要複製原 repo 的任何 .env
 *   printf 'VITE_API_URL=http://localhost:5999/api\nVITE_APP_ENV=local\nVITE_ACCOUNTANT_CUSTOMER_HOST=http://localhost:5173\nVITE_POSTHOG_KEY=\nVITE_POSTHOG_HOST=\nVITE_POSTHOG_ENV=local\nVITE_POSTHOG_ENABLE_RECORDING=false\n' > $S/apps/accountant/.env
 *   (cd $S && pnpm --filter accountant exec vite --port 5183 --strictPort) &
 *
 *   node tools/capture/projects/laushu.mjs        # 全部；或帶 id：companies payroll drive tasks collection permissions phone video
 *   做完：kill $(lsof -tiTCP:5183 -sTCP:LISTEN)
 *
 * ── mock／假資料 ───────────────────────────────────────────────────────────────
 *   - 沒有後端、沒有 DB。VITE_API_URL 指到沒人聽的 localhost:5999，所有請求由 page.route 攔下，
 *     回 laushu-mock-api.mjs 的假資料（信封 { statusCode, message, data }）；
 *     沒特別處理的 GET 回空陣列並在結尾列出，方便日後補。
 *   - 登入狀態：addInitScript 寫 localStorage 的 access_token／refresh_token（未簽章、exp 在 2100 年的假 JWT，
 *     前端只解 payload 看 exp）、user、permissions（全功能 ALL）、accountType=ROOT。
 *   - 非本機的請求（PostHog、外部字型等）一律 abort。
 *   - 事務所、客戶公司、人名、統編、金額全部虛構（見 laushu-mock-api.mjs）。
 *   - 這個 app 沒有深色主題，所以用淺色拍。
 */
import { fileURLToPath } from 'node:url'
import { openPage, shot, record, finish } from '../lib.mjs'
import { jwt, USER, PERMISSIONS, resolve } from './laushu-mock-api.mjs'

const SLUG = 'laushu'
const APP = 'http://localhost:5183'
const API = 'http://localhost:5999'
const DEMO_COMPANY = 'co-02' // 北嶼咖啡股份有限公司（虛構）

/** 塞登入狀態＋攔所有請求。回傳 { hit, unmocked } 方便補資料。 */
export async function install(context) {
  const log = { hit: new Set(), unmocked: new Set() }
  await context.addInitScript(([token, user, permissions]) => {
    localStorage.setItem('access_token', token)
    localStorage.setItem('refresh_token', token)
    localStorage.setItem('user', JSON.stringify(user))
    localStorage.setItem('permissions', JSON.stringify(permissions))
    localStorage.setItem('accountType', 'ROOT')
  }, [jwt, USER, PERMISSIONS])
  // 只准打本機；PostHog、字型 CDN 等外部請求一律擋掉
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (r) => r.abort())
  await context.route(`${API}/**`, (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const path = url.pathname.replace(/^\/api/, '')
    const key = `${req.method()} ${path}${url.search}`
    let data = resolve(req.method(), path, url.searchParams)
    if (data === undefined) { log.unmocked.add(key); data = [] } else log.hit.add(key)
    return route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ statusCode: 200, message: 'ok', data }) })
  })
  return log
}

const settle = async (page, ms = 900) => {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(ms)
}
const go = async (page, route, waitText) => {
  await page.goto(APP + route)
  if (waitText) await page.getByText(waitText, { exact: false }).first().waitFor({ timeout: 15000 })
  await settle(page)
}
const tab = async (page, label, waitText) => {
  await page.getByRole('tab', { name: label }).or(page.getByText(label, { exact: true })).first().click()
  if (waitText) await page.getByText(waitText, { exact: false }).first().waitFor({ timeout: 15000 })
  await settle(page, 600)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2)
  const want = (id) => only.length === 0 || only.includes(id)
  const unmocked = new Set()

  if (['companies', 'payroll', 'drive', 'tasks', 'collection', 'permissions'].some(want)) {
    const { browser, context, page } = await openPage({ kind: 'web', colorScheme: 'light' })
    const log = await install(context)

    if (want('companies')) {
      await go(page, '/companies', '北嶼咖啡股份有限公司')
      await shot(page, SLUG, 11, 'companies')
    }
    if (want('payroll')) {
      await go(page, `/companies/${DEMO_COMPANY}`, '公司資訊')
      await tab(page, '薪資紀錄', '下載月薪資表')
      await shot(page, SLUG, 12, 'company-payroll')
    }
    if (want('drive')) {
      await go(page, `/companies/${DEMO_COMPANY}`, '公司資訊')
      await tab(page, '雲端硬碟', '公司登記文件')
      await shot(page, SLUG, 13, 'cloud-drive')
    }
    if (want('tasks')) {
      await go(page, '/company-task', '年終扣繳憑單資料確認')
      await shot(page, SLUG, 14, 'company-tasks')
    }
    if (want('collection')) {
      await go(page, '/payment-collection', '記帳服務費')
      await shot(page, SLUG, 15, 'payment-collection')
    }
    if (want('permissions')) {
      await go(page, '/personnel/accounts', '林語晨')
      await shot(page, SLUG, 16, 'permissions')
    }
    log.unmocked.forEach((u) => unmocked.add(u))
    await finish(browser)
  }

  if (want('phone')) {
    const { browser, context, page } = await openPage({ kind: 'phone', colorScheme: 'light' })
    const log = await install(context)
    await go(page, `/companies/${DEMO_COMPANY}`, '公司資訊')
    await tab(page, '薪資紀錄', '下載月薪資表')
    await shot(page, SLUG, 17, 'payroll-mobile', { kind: 'phone' })
    log.unmocked.forEach((u) => unmocked.add(u))
    await finish(browser)
  }

  // 錄影：公司客戶列表 → 點進一間公司 → 切分頁（勞報單／雲端硬碟／薪資）→ 回列表
  if (want('video')) {
    await record({ kind: 'web' }, SLUG, 18, 'flow-company-detail', async (page) => {
      await page.waitForTimeout(1100)
      await page.getByText('北嶼咖啡股份有限公司').first().click()
      await page.getByText('公司資訊').first().waitFor()
      await page.waitForTimeout(1500)
      await page.getByText('匯出勞報單', { exact: true }).click()
      await page.waitForTimeout(1700)
      await page.getByText('雲端硬碟', { exact: true }).first().click()
      await page.waitForTimeout(1700)
      await page.getByText('薪資紀錄', { exact: true }).first().click()
      await page.waitForTimeout(1900)
      await page.getByText('返回', { exact: true }).click()
      await page.getByText('管理你的所有公司客戶').waitFor()
      await page.waitForTimeout(1200)
    }, {
      colorScheme: 'light',
      maxSeconds: 10,
      prepare: async (page) => {
        const log = await install(page.context())
        await go(page, '/companies', '北嶼咖啡股份有限公司')
        // 先把詳情頁與各分頁的 lazy chunk 暖起來，錄影時才不會閃 loading
        await page.goto(`${APP}/companies/${DEMO_COMPANY}`)
        await page.getByText('公司資訊').first().waitFor()
        for (const t of ['匯出勞報單', '雲端硬碟', '薪資紀錄']) { await page.getByText(t, { exact: true }).first().click(); await page.waitForTimeout(700) }
        await go(page, '/companies', '北嶼咖啡股份有限公司')
        void log
      },
    })
  }

  if (unmocked.size) console.log('[laushu] 沒有假資料、回空陣列的端點：\n  ' + [...unmocked].join('\n  '))
}
