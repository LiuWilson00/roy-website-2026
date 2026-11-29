/**
 * Ghost Desktop／Agar（slug: ghost）素材擷取。
 *
 * 畫面來源（都是本機、都不呼叫任何模型或雲端）：
 *   A. Agar 的 Ghost 介面（Electron renderer，src/interface/ui）——只起 renderer。
 *      在瀏覽器裡 window.ghost（preload bridge）不存在時，main.tsx 會載入 repo 自帶的 dev-mock.ts（假資料的 IPC 替身），
 *      所以對話、工作、成果、設定全部是 repo 內建的示意資料。沒有起 Electron 主程序、Gateway、Petri，也沒有登入。
 *   B. 加工分析（shifu，Ghost 的 app）——起它自己的 FastAPI 後端＋已建置的畫面，丟 repo 內的範例 STEP 檔進去算。
 *      這個畫面不用模型金鑰（README 明寫），刀路與報價都是本機算的。
 *
 * 怎麼起（原 repo 一律不動；副本在 worktrees/_sources/）：
 *   S=/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources
 *   git clone --local ~/Desktop/Projects/agar $S/agar && git clone --local ~/Desktop/Projects/agar/agar $S/agar/agar
 *   git clone --local ~/Desktop/Projects/shifu $S/shifu      （兩份都 git pull 到 origin 最新）
 *   ln -s ~/Desktop/Projects/agar/agar/node_modules $S/agar/agar/node_modules        # 只讀，不在原 repo 安裝
 *   # A：Vite（設定檔在 $S/_raw/ghost/vite.agar.config.mjs：root=src/interface/ui、port 4300、cacheDir 放 _raw，不寫進原 repo）
 *   cd $S/agar/agar && AGAR_SRC=$PWD node node_modules/vite/bin/vite.js --config $S/_raw/ghost/vite.agar.config.mjs
 *   # B：shifu 後端（用原 repo 的 .venv 當直譯器、資料寫到 _raw；畫面用原 repo 建好的 frontend/dist 複製一份）
 *   cp -R ~/Desktop/Projects/shifu/frontend/dist $S/shifu/frontend/dist
 *   cd $S/shifu/backend && SHIFU_DATA_DIR=$S/_raw/ghost/shifu-data ~/Desktop/Projects/shifu/.venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 4310
 *   # 開一個零件（範例檔 samples/drawings/plate_FX-2026-118.step 複製改名成「軸承座蓋板 A-200.step」），拿回傳的 job id：
 *   curl -X POST http://127.0.0.1:4310/api/shifu/open -F "file=@$S/_raw/ghost/軸承座蓋板 A-200.step" -F qty=20
 *   # 等刀路算完（約 2 分鐘）再跑本腳本：
 *   cd tools/capture && SHIFU_JOB=<job id> node projects/ghost.mjs            # 只跑部分：ONLY=1,2,7 node projects/ghost.mjs
 *
 * mock／假資料：
 *   - Agar：repo 的 dev-mock.ts（王經理的報價回信、品檢表示意、整理下載資料夾…）。另外在截圖前用 DOM 文字替換把
 *     mock 裡像真實公司／真人的字換掉（宏達→晨曜、冠淳→晨曜、內建的開發者 email→demo@ghost.example）。
 *   - 應用程式（toolbox）頁：dev-mock 沒有替 /api/addons 準備資料，用 page.route 回一份假的已安裝清單
 *     （名稱取自產品真的有的功能類型：CAD 轉 PDF、加工分析、品檢表、圖面比對、會議記錄）。
 *   - 小鬼（桌面常駐視窗）本身是透明視窗，瀏覽器裡沒有桌面，所以墊一張深色漸層當桌布（不是產品畫面的一部分）。
 *   - 工具列表與設定兩張把面板上方的「需要注意」卡片區藏起來（跟封面重複，會把主體擠掉）。
 *   - shifu：repo 內的範例零件；報價是「通用參考價」，沒有任何工廠／客戶資料。shifu 沒有深色主題，所以是淺色。
 */
import { chromium } from 'playwright'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { openPage, shot, record, toWebp, toMp4, finish, MEDIA_ROOT, RAW_ROOT, SPEC } from '../lib.mjs'

const SLUG = 'ghost'
const AGAR = process.env.AGAR_UI || 'http://127.0.0.1:4300/'
const SHIFU = process.env.SHIFU_URL || 'http://127.0.0.1:4310/'
const JOB = process.env.SHIFU_JOB || '1c1887d4b5'
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',').map(Number)) : null
const want = (n) => !only || only.has(n)
const GPU = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] // shifu 的 3D 用軟體算圖會卡到截圖逾時

/** mock 裡像真實公司／真人的字，畫出來之前換掉 */
const scrub = () => {
  const map = [['宏達', '晨曜'], ['冠淳', '晨曜'], [/[\w.]+@cadasu\.com/g, 'demo@ghost.example']]
  const fix = (node) => {
    const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      let s = n.nodeValue
      for (const [a, b] of map) s = s.replaceAll(a, b)
      if (s !== n.nodeValue) n.nodeValue = s
    }
  }
  const start = () => { fix(document.body); new MutationObserver((ms) => ms.forEach((m) => fix(m.target.nodeType === 3 ? m.target.parentNode || document.body : m.target))).observe(document.body, { subtree: true, childList: true, characterData: true }) }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start)
}

const ADDONS = [
  ['cad-to-pdf', 'CAD 轉 PDF', 'DWG、DXF、STEP 轉成可列印的 PDF，圖框與比例照原圖', 'drawing'],
  ['machining', '加工分析', '把零件交給小鬼：排做法、夾治具、刀路模擬，算出每件成本', 'tools'],
  ['inspection', '品檢表', '從工程圖抓尺寸與公差，標球標、產生檢驗表，可匯出 Excel', 'file'],
  ['drawing-compare', '圖面比對', '兩版圖面逐線比對，標出改了哪些尺寸與零件', 'drawing'],
  ['meeting-notes', '會議記錄', '錄音轉逐字稿，整理決議與待辦，會後自動寄給與會者', 'workflow'],
  ['quote-sheet', '報價單', '照你們的格式產生報價單，數量級距與交期自動帶入', 'calculator'],
  ['sheet-metal', '鈑金展開', '3D 鈑金件攤平成 DXF，折彎線、角度與展開量一起標好', 'drawing'],
  ['auto-entry', '自動打單', '示範一次，之後照著把資料填進網站或 ERP，送出前先給你看', 'workflow'],
  ['doc-stamp', '文件蓋章', '在報價單、合約的簽章欄蓋上公司章，另存新檔不覆蓋原檔', 'file'],
].map(([id, name, description, icon]) => ({
  id, version: '1.4.0', display: { name, description, icon }, enabled: true, running: false, busy: false, pendingVersion: null, removable: true,
  tools: [{ name: 'open', title: name, description, effect: 'read', inputSchema: { type: 'object', properties: {} }, _meta: { 'com.agar/toolbox': { entry: true } } }],
}))

async function agarPage(page, query) {
  await page.addInitScript(scrub)
  const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  await page.route('**/api/addons', (r) => r.fulfill(json({ addons: ADDONS })))
  await page.route('**/api/addons/installable', (r) => r.fulfill(json({ addons: [] })))
  await page.route('**/api/culture-apps', (r) => r.fulfill(json({ appSandboxUrl: 'about:blank' })))
  await page.goto(AGAR + query, { waitUntil: 'load' })
  await page.waitForTimeout(1800)
}
const hideAttention = (page) => page.addStyleTag({ content: '.panel-attention-frame{display:none !important}' })

/** 桌面常駐的小鬼：透明視窗，墊深色桌布；滑過小鬼時工作、回覆與輸入框展開。上方待回應的卡片堆（.stack）藏起來，畫面才放得下 */
const DESK_CSS = `.stack{display:none !important} html{background:radial-gradient(120% 100% at 18% 8%,#2c3554 0%,#181c2e 52%,#0c0e17 100%) !important}`
async function deskGhost(page, zoom = 1) {
  await page.addInitScript(scrub)
  await page.goto(AGAR + '?view=ghost', { waitUntil: 'load' })
  await page.addStyleTag({ content: DESK_CSS + (zoom !== 1 ? `html{zoom:${zoom}}` : '') })
  await page.waitForTimeout(1500)
}
/**
 * 展開後補一刀：headless 裡 motion 的高度動畫偶爾停在一半（回覆卡被輸入框蓋住），把折疊容器的高度直接設成 auto；
 * 仍超出視窗上緣的卡片藏起來，不要被切一半。
 */
const settle = (page) => page.evaluate(() => {
  document.querySelectorAll('.dock-left > .fold').forEach((el) => { el.style.height = 'auto'; el.style.overflow = '' })
  document.querySelectorAll('.dock-left .card').forEach((el) => { if (el.getBoundingClientRect().top < 6) el.style.visibility = 'hidden' })
})

async function shifuReady(page, path = '') {
  await page.goto(`${SHIFU}?job=${JOB}${path}`, { waitUntil: 'load' })
  await page.waitForTimeout(5000)
  await page.waitForFunction(() => !document.body.innerText.includes('分析零件中'), null, { timeout: 180000, polling: 1000 })
  await page.waitForTimeout(2500)
}
async function openToolpath(page) {
  await shifuReady(page)
  await page.locator('button[title="看這筆怎麼算"], button[aria-label="看這筆怎麼算"], button[class*="absolute right"]').first().click()
  await page.getByText('刀路模擬').first().waitFor()
  await page.waitForTimeout(3500)
}

// ───────────── 截圖 ─────────────
if (want(1) || want(3) || want(4) || want(5)) {
  const { browser, page } = await openPage({ kind: 'desktop' })
  if (want(1)) { await agarPage(page, '?view=panel'); await shot(page, SLUG, 1, 'panel-chat', { kind: 'desktop' }) }
  if (want(3)) { await agarPage(page, '?view=panel&panel=result&id=res_1'); await shot(page, SLUG, 3, 'result-draft', { kind: 'desktop' }) }
  if (want(4)) {
    await agarPage(page, '?view=panel'); await hideAttention(page)
    await page.getByRole('button', { name: '應用程式' }).click(); await page.waitForTimeout(1500)
    await shot(page, SLUG, 4, 'toolbox', { kind: 'desktop' })
  }
  if (want(5)) {
    await agarPage(page, '?view=panel'); await hideAttention(page)
    await page.getByRole('button', { name: '設定' }).click(); await page.waitForTimeout(600)
    await page.getByText('權限與網路').click(); await page.waitForTimeout(1200)
    await shot(page, SLUG, 5, 'settings-permissions', { kind: 'desktop' })
  }
  await finish(browser)
}

if (want(2)) {
  // 小鬼只佔桌面一角：用 960×600 的視窗、DPR 3 拍，等於把那一角放大成 16:10
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 3, colorScheme: 'dark', locale: 'zh-TW', timezoneId: 'Asia/Taipei' })
  const page = await ctx.newPage()
  await deskGhost(page)
  await page.mouse.move(850, 520); await page.waitForTimeout(1800)
  await settle(page); await page.waitForTimeout(500)
  const raw = join(RAW_ROOT, SLUG, '02-desk-ghost.png')
  mkdirSync(join(RAW_ROOT, SLUG), { recursive: true })
  await page.screenshot({ path: raw, caret: 'hide' }) // 不關動畫：關掉會把展開中的輸入框拍成疊在卡片上
  const res = toWebp(raw, join(MEDIA_ROOT, SLUG, '02-desk-ghost.webp'), 'desktop')
  console.log(`[shot] ${SLUG}/02-desk-ghost.webp ${res.width}x${res.height} ${res.kb}KB q${res.quality}`)
  await browser.close()
}

if (want(6)) {
  const browser = await chromium.launch({ args: GPU })
  const ctx = await browser.newContext({ viewport: SPEC.web.viewport, deviceScaleFactor: 2, colorScheme: 'dark', locale: 'zh-TW', timezoneId: 'Asia/Taipei' })
  const page = await ctx.newPage()
  await openToolpath(page)
  await page.getByText('顯示刀路線').click().catch(() => {})
  await page.waitForTimeout(2500)
  const raw = join(RAW_ROOT, SLUG, '06-machining-toolpath.png')
  await page.screenshot({ path: raw, caret: 'hide', timeout: 60000 })
  const res = toWebp(raw, join(MEDIA_ROOT, SLUG, '06-machining-toolpath.webp'), 'web')
  console.log(`[shot] ${SLUG}/06-machining-toolpath.webp ${res.width}x${res.height} ${res.kb}KB q${res.quality}`)
  await browser.close()
}

// ───────────── 錄影 ─────────────
if (want(7)) {
  // 一個操作：滑過小鬼 → 進行中的工作、回覆與輸入框展開 → 移開收起（頭尾都是只剩小鬼，可循環）
  await record({ kind: 'web' }, SLUG, 7, 'flow-hover', async (page) => {
    await page.waitForTimeout(900)
    await page.mouse.move(900, 300, { steps: 8 })
    await page.mouse.move(1424, 872, { steps: 30 })
    await page.waitForTimeout(450); await settle(page)
    await page.waitForTimeout(3600)
    await page.mouse.move(700, 250, { steps: 30 })
    await page.waitForTimeout(3200)
  }, {
    prepare: async (page) => { await deskGhost(page, 1.6); await page.mouse.move(200, 200); await page.waitForTimeout(800) },
    trimStart: 0.3, maxSeconds: 10,
  })
}

if (want(8)) {
  // 一個操作：按播放，看第 1 序的刀路切削模擬。lib 的 record() 不能帶 GPU 參數，這裡自己錄再用 toMp4 轉
  const dir = join(RAW_ROOT, SLUG, 'video-08-flow-toolpath')
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
  const browser = await chromium.launch({ args: GPU })
  const ctx = await browser.newContext({ viewport: SPEC.video.viewport, deviceScaleFactor: 1, colorScheme: 'dark', locale: 'zh-TW', timezoneId: 'Asia/Taipei', recordVideo: { dir, size: SPEC.video.viewport } })
  const page = await ctx.newPage()
  const t0 = Date.now()
  await openToolpath(page)
  const lead = (Date.now() - t0) / 1000 - 0.6 // 留 0.6 秒還沒按播放的畫面當 poster
  await page.mouse.click(800, 525) // 畫面正中央的播放鈕
  await page.waitForTimeout(10500)
  await ctx.close(); await browser.close()
  const raw = join(RAW_ROOT, SLUG, '08-flow-toolpath.webm')
  renameSync(join(dir, readdirSync(dir).find((f) => f.endsWith('.webm'))), raw)
  rmSync(dir, { recursive: true, force: true })
  const res = toMp4(raw, join(MEDIA_ROOT, SLUG, '08-flow-toolpath.mp4'), { ss: lead, t: 10 })
  console.log(`[record] ${SLUG}/08-flow-toolpath.mp4 ${res.seconds}s ${res.kb}KB crf${res.crf}`)
}
