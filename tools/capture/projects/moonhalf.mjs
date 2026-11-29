/**
 * moonhalf — 月半烘焙線上訂購系統 擷取腳本（MW-2）
 *
 * 來源：~/Desktop/Projects/MoonHalf（remote LiuWilson00/MoonHalf），main @ 988d7cf（2026-11-28）。
 * Next.js 16 App Router + Prisma 6 + PostgreSQL 16 + Auth.js v5。產品只有淺色主題（docs/06-design-system.md），所以截圖是淺色。
 *
 * 怎麼把服務起起來（不動原 repo，只在副本裡跑；埠 4830 = app、4831 = Postgres）：
 *   S=/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources
 *   git clone --local ~/Desktop/Projects/MoonHalf $S/MoonHalf && cd $S/MoonHalf
 *   pnpm install --prefer-offline --frozen-lockfile
 *   docker run -d --name mw2-moonhalf-pg -e POSTGRES_USER=moonhalf -e POSTGRES_PASSWORD=moonhalf \
 *     -e POSTGRES_DB=moonhalf -p 127.0.0.1:4831:5432 postgres:16-alpine
 *   # .env：照 README 的佔位值（R2／Resend 都是 local-dev-placeholder，沒有連任何外部服務），另外：
 *   #   SITE_URL=http://localhost:4830
 *   #   DATABASE_URL=postgresql://moonhalf:moonhalf@127.0.0.1:4831/moonhalf?connection_limit=10&pool_timeout=20
 *   #   AUTH_SECRET=$(openssl rand -base64 32)   CRON_SECRET=$(openssl rand -hex 32)   MAIL_REPLY_TO=hello@moonhalf.tw
 *   pnpm prisma generate && pnpm prisma migrate deploy
 *   ADMIN_SEED_EMAIL=owner@moonhalf.tw ADMIN_SEED_PASSWORD=demo-admin-pass-2026 pnpm db:seed   # repo 自帶 seed：Setting＋管理員（先跑這個，下面的 seed 步驟才找得到管理員）
 *   NEXT_TELEMETRY_DISABLED=1 pnpm exec next dev -p 4830
 *
 *   node tools/capture/projects/moonhalf.mjs            # art → seed → shots 全部
 *   node tools/capture/projects/moonhalf.mjs seed       # 只重灌 demo 資料
 *   ONLY=storefront,payment node tools/capture/projects/moonhalf.mjs shots
 *   做完：關掉 4830 的 dev server；docker rm -f mw2-moonhalf-pg
 *
 * Mock／假資料（全部在這支腳本裡）：
 *   - repo 自帶的 prisma/seed.ts 只有 2 個商品、沒有圖、沒有訂單，畫面太空 → 這支腳本的 seed 步驟用副本裡的
 *     Prisma Client 直接寫 DB：8 個虛構商品、出貨梯次、6 位虛構顧客、11 張各種狀態的訂單、匯款憑證、公告、許願池留言。
 *     姓名、電話、地址、email、匯款帳號全部是編的（email 用 example.com、銀行是「範例銀行 999」）。
 *     店家自取地址也換成虛構的（repo seed 裡那個地址不確定是不是真的）。
 *   - 商品圖：沒有接 R2。DB 裡存的是假的 r2Key（demo/<name>.png），截圖時用 page.route 攔
 *     /_next/image 與 https://cdn.moonhalf.tw/**，回這支腳本畫的扁平插畫（SVG → PNG，放 _raw/moonhalf/art/）。
 *     這些不是真的商品照片——真店的商品照片沒有用。
 *   - 匯款截圖：攔 *.r2.cloudflarestorage.com 的 presigned URL，回腳本畫的假「轉帳成功」畫面。
 *   - Next dev 的左下角 N 標記用 CSS 藏掉。
 *   - 沒有寄信（Resend 是佔位 key，寄信失敗只寫 log）、沒有上傳任何檔案到外部。
 */
import { chromium } from 'playwright'
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { openPage, shot, record, RAW_ROOT } from '../lib.mjs'

const SLUG = 'moonhalf'
const BASE = process.env.MOONHALF_URL || 'http://localhost:4830'
const SRC = process.env.MOONHALF_SRC || '/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources/MoonHalf'
const DB_URL = process.env.MOONHALF_DB || 'postgresql://moonhalf:moonhalf@127.0.0.1:4831/moonhalf'
const ART = join(RAW_ROOT, SLUG, 'art')
const ADMIN = { email: 'owner@moonhalf.tw', password: 'demo-admin-pass-2026' }
const SHOPPER = { email: 'yuching.lin@example.com', password: 'demo-customer-2026' }
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null
const want = (id) => !ONLY || ONLY.includes(id)

// ───────────────────────── 商品插畫（代替商品照片） ─────────────────────────

const wrap = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
<defs>
  <radialGradient id="bg" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></radialGradient>
  <linearGradient id="crust" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0A45C"/><stop offset="1" stop-color="#B8733A"/></linearGradient>
  <linearGradient id="crustDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C98845"/><stop offset="1" stop-color="#8F5527"/></linearGradient>
  <linearGradient id="crumb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E3BF"/><stop offset="1" stop-color="#EBCF9E"/></linearGradient>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>
</defs>
<rect width="800" height="1000" fill="url(#bg)"/>
<ellipse cx="400" cy="640" rx="330" ry="250" fill="#fff" opacity=".28"/>
${body}
</svg>`
const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#5B3A1E" opacity=".22" filter="url(#soft)"/>`
const spiral = (cx, cy, R, turns) => {
  const pts = []
  for (let i = 0; i <= 220; i++) { const t = i / 220; const a = t * turns * Math.PI * 2; const r = 14 + (R - 14) * t; pts.push(`${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`) }
  return 'M' + pts.join(' L')
}
const WARM = ['#F7EBDA', '#E9D3B4']
const SAGE = ['#EEF0E4', '#D5DBC6']
const BLUE = ['#EAF1F6', '#CFDDE8']
const ROSE = ['#F8ECE8', '#EBCFC8']

const ART_SVG = {
  sourdough: wrap(WARM, `
    ${shadow(400, 760, 270, 46)}
    <ellipse cx="400" cy="560" rx="270" ry="215" fill="url(#crustDark)"/>
    <ellipse cx="400" cy="540" rx="262" ry="200" fill="url(#crust)"/>
    <ellipse cx="330" cy="450" rx="150" ry="70" fill="#F3C98A" opacity=".45"/>
    <g fill="none" stroke="#F8E7C6" stroke-width="16" stroke-linecap="round">
      <path d="M250 520 Q400 380 550 520"/><path d="M285 590 Q400 470 515 590"/><path d="M330 655 Q400 580 470 655"/>
    </g>
    <g fill="#FBF3E2" opacity=".85"><circle cx="210" cy="600" r="5"/><circle cx="590" cy="610" r="6"/><circle cx="560" cy="450" r="4"/><circle cx="250" cy="440" r="5"/><circle cx="400" cy="380" r="4"/><circle cx="480" cy="700" r="5"/><circle cx="310" cy="700" r="4"/></g>`),
  bagel: wrap(SAGE, `
    ${shadow(400, 770, 250, 42)}
    <ellipse cx="400" cy="570" rx="250" ry="225" fill="url(#crustDark)"/>
    <ellipse cx="400" cy="552" rx="245" ry="212" fill="url(#crust)"/>
    <ellipse cx="400" cy="560" rx="78" ry="62" fill="#8F5527"/>
    <ellipse cx="400" cy="572" rx="70" ry="52" fill="${SAGE[0]}"/>
    <path d="M200 500 Q260 380 400 365" fill="none" stroke="#F3C98A" stroke-width="26" stroke-linecap="round" opacity=".55"/>
    <g fill="#FBF3E2"><ellipse cx="270" cy="470" rx="9" ry="5" transform="rotate(-30 270 470)"/><ellipse cx="520" cy="450" rx="9" ry="5" transform="rotate(25 520 450)"/><ellipse cx="560" cy="600" rx="9" ry="5" transform="rotate(70 560 600)"/><ellipse cx="240" cy="620" rx="9" ry="5" transform="rotate(50 240 620)"/><ellipse cx="400" cy="420" rx="9" ry="5"/><ellipse cx="330" cy="690" rx="9" ry="5" transform="rotate(-20 330 690)"/><ellipse cx="480" cy="700" rx="9" ry="5" transform="rotate(15 480 700)"/><ellipse cx="590" cy="520" rx="9" ry="5" transform="rotate(-50 590 520)"/></g>`),
  toast: wrap(ROSE, `
    ${shadow(400, 790, 260, 40)}
    <path d="M170 780 V470 C120 430 130 330 230 320 C260 250 540 250 570 320 C670 330 680 430 630 470 V780 Z" fill="url(#crustDark)"/>
    <path d="M198 760 V455 C160 425 165 350 245 345 C275 285 525 285 555 345 C635 350 640 425 602 455 V760 Z" fill="url(#crumb)"/>
    <g fill="#A8323E"><circle cx="290" cy="450" r="15"/><circle cx="470" cy="520" r="13"/><circle cx="350" cy="640" r="14"/><circle cx="530" cy="680" r="12"/><circle cx="420" cy="400" r="11"/></g>
    <g fill="#9A6B3F"><path d="M330 520 q22 -18 40 2 q-8 22 -40 -2z"/><path d="M500 420 q22 -18 40 2 q-8 22 -40 -2z"/><path d="M250 600 q22 -18 40 2 q-8 22 -40 -2z"/><path d="M450 620 q22 -18 40 2 q-8 22 -40 -2z"/></g>
    <g fill="#E3C491" opacity=".7"><circle cx="260" cy="700" r="9"/><circle cx="560" cy="560" r="8"/><circle cx="400" cy="560" r="7"/><circle cx="310" cy="380" r="7"/></g>`),
  baguette: wrap(SAGE, `
    ${shadow(410, 800, 300, 36)}
    <g transform="rotate(-38 400 540)">
      <rect x="70" y="455" width="660" height="170" rx="85" fill="url(#crustDark)"/>
      <rect x="78" y="450" width="644" height="152" rx="76" fill="url(#crust)"/>
      <g fill="#F6E3BF"><path d="M180 480 q40 40 20 100 q-34 -40 -20 -100z"/><path d="M300 480 q40 40 20 100 q-34 -40 -20 -100z"/><path d="M420 480 q40 40 20 100 q-34 -40 -20 -100z"/><path d="M540 480 q40 40 20 100 q-34 -40 -20 -100z"/></g>
      <path d="M130 480 H660" stroke="#F3C98A" stroke-width="14" stroke-linecap="round" opacity=".45"/>
    </g>`),
  cinnamon: wrap(WARM, `
    ${shadow(400, 770, 250, 42)}
    <circle cx="400" cy="560" r="232" fill="url(#crustDark)"/>
    <circle cx="400" cy="548" r="222" fill="#E8B872"/>
    <path d="${spiral(400, 548, 196, 3.4)}" fill="none" stroke="#8F4E24" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M300 440 q50 -40 110 -10 q60 26 110 4 q30 40 -6 70 q-60 20 -110 0 q-56 -20 -100 4 q-34 -30 -4 -68z" fill="#FFFBF2" opacity=".78"/>`),
  redbean: wrap(ROSE, `
    ${shadow(400, 770, 260, 44)}
    <ellipse cx="400" cy="590" rx="262" ry="190" fill="url(#crustDark)"/>
    <ellipse cx="400" cy="570" rx="255" ry="178" fill="url(#crust)"/>
    <ellipse cx="330" cy="490" rx="130" ry="52" fill="#F3C98A" opacity=".5"/>
    <g fill="#2B2420"><ellipse cx="370" cy="510" rx="7" ry="4" transform="rotate(20 370 510)"/><ellipse cx="410" cy="490" rx="7" ry="4" transform="rotate(-30 410 490)"/><ellipse cx="440" cy="525" rx="7" ry="4" transform="rotate(60 440 525)"/><ellipse cx="395" cy="545" rx="7" ry="4" transform="rotate(-10 395 545)"/><ellipse cx="355" cy="545" rx="7" ry="4" transform="rotate(45 355 545)"/><ellipse cx="430" cy="560" rx="7" ry="4" transform="rotate(-50 430 560)"/><ellipse cx="385" cy="475" rx="7" ry="4" transform="rotate(70 385 475)"/></g>`),
  kefir: wrap(BLUE, `
    ${shadow(400, 850, 170, 30)}
    <rect x="335" y="200" width="130" height="70" rx="14" fill="#52655A"/>
    <path d="M345 270 H455 V330 C520 370 540 420 540 480 V800 C540 830 520 850 490 850 H310 C280 850 260 830 260 800 V480 C260 420 280 370 345 330 Z" fill="#FDFCF8" stroke="#D9E3EA" stroke-width="6"/>
    <rect x="260" y="520" width="280" height="200" fill="#DCE8F0"/>
    <circle cx="400" cy="620" r="54" fill="none" stroke="#52655A" stroke-width="8"/>
    <path d="M400 566 a54 54 0 0 1 0 108 a34 54 0 0 0 0 -108z" fill="#52655A"/>
    <rect x="290" y="440" width="14" height="330" rx="7" fill="#fff" opacity=".9"/>`),
  kefirBerry: wrap(ROSE, `
    ${shadow(400, 850, 170, 30)}
    <rect x="335" y="200" width="130" height="70" rx="14" fill="#8C3B4A"/>
    <path d="M345 270 H455 V330 C520 370 540 420 540 480 V800 C540 830 520 850 490 850 H310 C280 850 260 830 260 800 V480 C260 420 280 370 345 330 Z" fill="#F7E1E4" stroke="#E7C3C9" stroke-width="6"/>
    <rect x="260" y="520" width="280" height="200" fill="#FDF7F4"/>
    <g fill="#8C3B4A"><circle cx="372" cy="610" r="26"/><circle cx="428" cy="610" r="26"/><circle cx="400" cy="652" r="26"/></g>
    <path d="M400 584 q10 -30 34 -30" fill="none" stroke="#52655A" stroke-width="8" stroke-linecap="round"/>
    <rect x="290" y="440" width="14" height="330" rx="7" fill="#fff" opacity=".8"/>`),
}

/** 假的「轉帳成功」手機畫面，當匯款截圖用 */
const proofHtml = ({ amount, last5, time }) => `<html><body style="margin:0;width:390px;height:720px;font-family:'PingFang TC',sans-serif;background:#F4F6F8;color:#1F2933">
<div style="background:#2F6F5E;color:#fff;padding:54px 24px 28px;text-align:center">
  <div style="font-size:15px;opacity:.85">範例銀行 行動銀行</div>
  <div style="width:64px;height:64px;border-radius:50%;background:#fff;color:#2F6F5E;font-size:38px;line-height:64px;margin:22px auto 12px">✓</div>
  <div style="font-size:22px;font-weight:600">轉帳成功</div>
  <div style="font-size:34px;font-weight:700;margin-top:10px">NT$ ${amount.toLocaleString()}</div>
</div>
<div style="margin:18px;background:#fff;border-radius:14px;padding:6px 20px;font-size:15px">
  ${[['交易時間', time], ['轉出帳號', `＊＊＊＊＊＊＊${last5}`], ['轉入銀行', '999 範例銀行'], ['轉入帳號', '0123-456-789012'], ['戶名', '月半烘焙示範帳戶'], ['手續費', 'NT$ 0'], ['備註', '麵包預購']]
    .map(([k, v]) => `<div style="display:flex;justify-content:space-between;padding:15px 0;border-bottom:1px solid #EEF1F4"><span style="color:#7B8794">${k}</span><span>${v}</span></div>`).join('')}
</div></body></html>`

/** 每張有憑證的訂單各畫一張金額對得上的假轉帳畫面 */
async function renderProofs(proofs) {
  mkdirSync(join(ART, 'proofs'), { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 390, height: 720 }, deviceScaleFactor: 2 })
  for (const p of proofs) {
    await page.setContent(proofHtml(p))
    await page.screenshot({ path: join(ART, 'proofs', `${p.orderNo}.png`) })
  }
  await browser.close()
  console.log(`[art] 匯款截圖 ${proofs.length} 張`)
}

async function renderArt() {
  mkdirSync(ART, { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 800, height: 1000 }, deviceScaleFactor: 1.5 })
  for (const [name, svg] of Object.entries(ART_SVG)) {
    await page.setContent(`<html><body style="margin:0">${svg}</body></html>`)
    await page.screenshot({ path: join(ART, `${name}.png`) })
  }
  await browser.close()
  console.log('[art] →', ART)
}

// ───────────────────────── demo 資料 ─────────────────────────

const CATALOG = [
  { key: 'sourdough', title: '酸種鄉村麵包', subtitle: '自養酵母,低溫發酵 48 小時', cat: 'bread', storage: 'AMBIENT',
    variants: [['原味', 220], ['核桃無花果', 280], ['半顆裝', 120]] },
  { key: 'bagel', title: '手工貝果', subtitle: '水煮後烘烤,紮實有嚼勁', cat: 'bread', storage: 'AMBIENT',
    variants: [['原味', 65], ['芝麻', 70], ['藍莓乳酪', 85], ['六入綜合', 400]] },
  { key: 'toast', title: '蔓越莓核桃吐司', subtitle: '酸甜果乾配烤香核桃', cat: 'bread', storage: 'AMBIENT',
    variants: [['一條', 180], ['半條', 95]] },
  { key: 'baguette', title: '全麥法棍', subtitle: '外脆內軟,配湯剛好', cat: 'bread', storage: 'AMBIENT',
    variants: [['一根', 120]] },
  { key: 'cinnamon', title: '肉桂捲', subtitle: '錫蘭肉桂與乳酪糖霜', cat: 'sweet', storage: 'CHILLED',
    variants: [['單顆', 90], ['四入盒', 340]] },
  { key: 'redbean', title: '紅豆麵包', subtitle: '自己熬的萬丹紅豆餡', cat: 'sweet', storage: 'AMBIENT',
    variants: [['單顆', 55], ['四入', 200]] },
  { key: 'kefir', title: '克非爾優格 原味', subtitle: '每週現做,無糖無添加', cat: 'kefir', storage: 'CHILLED',
    variants: [['500ml', 140], ['1000ml', 260]] },
  { key: 'kefirBerry', title: '克非爾優格 莓果', subtitle: '手熬莓果醬另外裝', cat: 'kefir', storage: 'CHILLED',
    variants: [['500ml', 165]] },
]

const DESCRIPTION_MD = `每一顆都從自己養的酵母開始。低溫慢慢發酵 48 小時,麥香跟微酸是時間給的。

## 這一款

- **原味**:只有麵粉、水、鹽,外殼酥脆、內裡濕潤
- **核桃無花果**:烤過的核桃配上泡過蘭姆酒的無花果乾
- **半顆裝**:一兩個人剛好吃完的份量`
const SPEC_MD = `本產品含有小麥、堅果類及其製品。

### 保存方式

- 常溫:出爐後 2 天內享用完畢
- 冷凍:14 天。回烤前不需退冰,180°C 烤 6–8 分鐘`
const SHIPPING_MD = `### 配送方式

- **宅配**:常溫宅配,出貨後 1–2 天送達
- **自取**:依梯次日期到店,報訂單編號即可

截單時間依各梯次標示為準。`

// 全部虛構
const PEOPLE = [
  { name: '林語晴', email: SHOPPER.email, phone: '0912000101', city: '臺中市', district: '西區', postal: '403', street: '麥香路 28 號 5 樓' },
  { name: '陳柏翰', email: 'bohan.chen@example.com', phone: '0912000102', city: '臺北市', district: '大安區', postal: '106', street: '晨光街 12 巷 3 號' },
  { name: '張雅筑', email: 'yachu.chang@example.com', phone: '0912000103', city: '新竹市', district: '東區', postal: '300', street: '穀倉路 66 號' },
  { name: '黃子宸', email: 'zichen.huang@example.com', phone: '0912000104', city: '臺中市', district: '南屯區', postal: '408', street: '小麥二街 9 號' },
  { name: '吳佩珊', email: 'peishan.wu@example.com', phone: '0912000105', city: '高雄市', district: '鼓山區', postal: '804', street: '酵母路 101 號 8 樓' },
  { name: '許家瑋', email: 'chiawei.hsu@example.com', phone: '0912000106', city: '臺南市', district: '東區', postal: '701', street: '烘焙巷 7 號' },
]

const WEEK = ['日', '一', '二', '三', '四', '五', '六']
const dayUtc = (offset) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + offset); return d }
const hoursAgo = (h) => new Date(Date.now() - h * 3600e3)
const slotLabel = (d, method) => `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WEEK[d.getUTCDay()]})${method === 'SHIPPING' ? '宅配出貨' : '店面自取'}`
const ymd = (d) => d.toISOString().slice(0, 10).replaceAll('-', '')

async function seed() {
  const require = createRequire(join(SRC, 'package.json'))
  const { PrismaClient } = require('@prisma/client')
  const { hash } = require('@node-rs/argon2')
  const db = new PrismaClient({ datasourceUrl: DB_URL })
  try {
    const admin = await db.adminUser.findFirstOrThrow({ where: { email: ADMIN.email } })

    // 清掉可重建的東西（管理員與 Setting 留著）
    for (const m of ['orderEvent', 'paymentProof', 'orderItem', 'orderShipment', 'order', 'orderCounter', 'notification', 'feedback',
      'cartNotice', 'cartItem', 'cart', 'wishlistItem', 'address', 'passwordResetToken', 'customer', 'announcement',
      'slotVariantLimit', 'fulfillmentSlot', 'productVariant', 'productImage', 'productCategory', 'product', 'category']) {
      await db[m].deleteMany({})
    }

    await db.setting.update({
      where: { id: 1 },
      data: {
        contactEmail: 'hello@moonhalf.tw', contactPhone: '', storeAddress: '',
        pickupAddress: '臺中市西區麥香路 12 號', pickupHours: '週六日 11:00–18:00', pickupNote: '到店報訂單編號就好,不用列印。',
        shippingFee: 150, freeShippingThreshold: 1500, chilledSurcharge: 60, orderExpireHours: 24,
        bankAccounts: [{ bankName: '範例銀行', bankCode: '999', accountName: '月半烘焙示範帳戶', accountNo: '0123-456-789012' }],
      },
    })

    const cats = {}
    for (const [i, c] of [['bread', '麵包', 'CARAMEL'], ['sweet', '甜麵包', 'CARAMEL'], ['kefir', '克非爾優格', 'BLUE']].entries()) {
      cats[c[0]] = await db.category.create({ data: { slug: c[0], name: c[1], accentColor: c[2], sortOrder: i } })
    }

    // 梯次：+2 宅配、+3 自取、+4 宅配、+6 自取、+7 宅配；截單＝出貨日前 2 天的台北 23:59
    const SLOT_PLAN = [[2, 'SHIPPING'], [3, 'PICKUP'], [4, 'SHIPPING'], [6, 'PICKUP'], [7, 'SHIPPING']]
    const RESERVED = [[31, 18, 9, 4, 0], [36, 22, 12, 6, 2], [40, 15, 7, 3, 0], [12, 9, 5, 0, 0], [28, 20, 11, 5, 1], [19, 10, 6, 2, 0], [33, 14, 8, 3, 0], [22, 11, 4, 1, 0]]
    const P = {}
    for (const [i, c] of CATALOG.entries()) {
      const product = await db.product.create({
        data: {
          slug: c.title.replaceAll(' ', '-'), title: c.title, subtitle: c.subtitle, type: 'PREORDER', status: 'ACTIVE',
          storageType: c.storage, primaryCategoryId: cats[c.cat].id, sortOrder: i, publishedAt: hoursAgo(24 * 20),
          descriptionMd: DESCRIPTION_MD, specMd: SPEC_MD, shippingMd: SHIPPING_MD,
          categories: { create: [{ categoryId: cats[c.cat].id }] },
          images: { create: [{ r2Key: `demo/${c.key}.png`, alt: c.title, width: 1200, height: 1500, sortOrder: 0 }] },
          variants: { create: c.variants.map(([name, price], j) => ({ name, price, sku: `DEMO-${c.key.toUpperCase()}-${j + 1}`, sortOrder: j })) },
          slots: {
            create: SLOT_PLAN.map(([off, method], j) => {
              const date = dayUtc(off)
              const cutoffAt = new Date(dayUtc(off - 2).getTime() + (15 * 60 + 59) * 60e3)
              return { date, method, label: slotLabel(date, method), capacity: 40, reserved: RESERVED[i][j], cutoffAt, isActive: true }
            }),
          },
        },
        include: { variants: { orderBy: { sortOrder: 'asc' } }, slots: { orderBy: { date: 'asc' } } },
      })
      P[c.key] = product
    }

    const pw = await hash(SHOPPER.password)
    const C = []
    for (const p of PEOPLE) {
      C.push(await db.customer.create({
        data: {
          email: p.email, phone: p.phone, name: p.name, passwordHash: pw, emailVerifiedAt: hoursAgo(24 * 30), createdAt: hoursAgo(24 * 40),
          addresses: { create: [{ label: '家', recipientName: p.name, recipientPhone: p.phone, postalCode: p.postal, city: p.city, district: p.district, street: p.street, isDefault: true }] },
        },
      }))
    }
    await db.wishlistItem.createMany({ data: [P.cinnamon, P.kefirBerry].map((p) => ({ customerId: C[0].id, productId: p.id })) })

    await db.announcement.create({ data: { content: '12 月聖誕史多倫開放預購,數量有限', linkUrl: null, startAt: hoursAgo(48), isActive: true } })
    const wishes = ['希望可以出鹽可頌,每次路過別家都在排隊。', '克非爾可以出 1000ml 家庭號嗎?一週喝不夠。', '肉桂捲好吃!想許願伯爵茶口味。', '可以增加週三晚上的自取時段嗎?下班比較趕得上。']
    for (const [i, message] of wishes.entries()) {
      await db.feedback.create({ data: { message, contactEmail: i % 2 ? PEOPLE[i].email : null, customerId: C[i + 1].id, createdAt: hoursAgo(5 + i * 19), readAt: i > 1 ? hoursAgo(2) : null } })
    }

    // ── 訂單 ──
    // lines: [商品 key, 品項 index, 數量]；slot：SLOT_PLAN 的 index
    const ORDERS = [
      { who: 1, h: 1.2, slot: 0, lines: [['sourdough', 1, 2], ['bagel', 3, 1]], status: 'PAYMENT_SUBMITTED', note: '請幫我切片,謝謝!' },
      { who: 2, h: 2.6, slot: 1, lines: [['toast', 0, 1], ['kefir', 0, 2]], status: 'PAYMENT_SUBMITTED' },
      { who: 4, h: 3.5, slot: 2, lines: [['cinnamon', 1, 2], ['kefirBerry', 0, 2], ['sourdough', 0, 1]], status: 'PAYMENT_SUBMITTED' },
      { who: 3, h: 0.4, slot: 0, lines: [['baguette', 0, 2], ['redbean', 1, 1]], status: 'PENDING_PAYMENT' },
      { who: 0, h: 5, slot: 0, lines: [['sourdough', 0, 1], ['bagel', 2, 4], ['kefir', 0, 1]], status: 'PENDING_PAYMENT', note: '貝果不用切,謝謝。' },
      { who: 5, h: 20, slot: 0, lines: [['bagel', 3, 2], ['toast', 0, 1]], status: 'PAID' },
      { who: 1, h: 26, slot: 1, lines: [['sourdough', 2, 2], ['redbean', 0, 4]], status: 'PAID' },
      { who: 4, h: 30, slot: 0, lines: [['kefir', 1, 2], ['cinnamon', 0, 4]], status: 'FULFILLING' },
      { who: 0, h: 24 * 8, slot: -1, lines: [['toast', 0, 1], ['kefir', 0, 2], ['baguette', 0, 1]], status: 'COMPLETED' },
      { who: 2, h: 24 * 9, slot: -1, lines: [['bagel', 3, 1], ['sourdough', 1, 1]], status: 'COMPLETED' },
      { who: 3, h: 24 * 6, slot: -2, lines: [['redbean', 1, 2]], status: 'CANCELLED' },
    ]
    const setting = await db.setting.findUniqueOrThrow({ where: { id: 1 } })
    const seqByDay = new Map()
    const made = []
    const proofs = []
    for (const o of [...ORDERS].sort((a, b) => b.h - a.h)) {
      const customer = C[o.who]; const person = PEOPLE[o.who]
      const createdAt = hoursAgo(o.h)
      const taipei = new Date(createdAt.getTime() + 8 * 3600e3)
      const dayKey = ymd(taipei)
      const seq = (seqByDay.get(dayKey) ?? 0) + 1
      seqByDay.set(dayKey, seq)
      const orderNo = `MH-${dayKey}-${String(seq).padStart(4, '0')}`

      const past = o.slot < 0
      const [off, method] = past ? [o.slot === -1 ? -5 : -3, o.slot === -1 ? 'SHIPPING' : 'PICKUP'] : SLOT_PLAN[o.slot]
      const date = dayUtc(off)
      const label = slotLabel(date, method)
      const items = o.lines.map(([key, vi, quantity]) => {
        const product = P[key]; const variant = product.variants[vi]
        return {
          productId: product.id, variantId: variant.id, slotId: past ? null : product.slots[o.slot].id,
          productTitle: product.title, variantName: variant.name, slotLabel: label,
          unitPrice: variant.price, quantity, subtotal: variant.price * quantity,
          chilled: product.storageType === 'CHILLED',
        }
      })
      const subtotal = items.reduce((s, it) => s + it.subtotal, 0)
      let fee = 0; let feeBasis = 'PICKUP'; let waived = 0
      if (method === 'SHIPPING') {
        const base = setting.shippingFee + (items.some((it) => it.chilled) ? setting.chilledSurcharge : 0)
        if (subtotal >= setting.freeShippingThreshold) { feeBasis = 'FREE_THRESHOLD'; waived = base } else { feeBasis = 'CHARGED'; fee = base }
      }
      const total = subtotal + fee
      const paidAt = ['PAID', 'FULFILLING', 'COMPLETED'].includes(o.status) ? new Date(createdAt.getTime() + 3 * 3600e3) : null
      const shipStatus = { PENDING_PAYMENT: 'PENDING', PAYMENT_SUBMITTED: 'PENDING', PAID: 'PREPARING', FULFILLING: method === 'SHIPPING' ? 'SHIPPED' : 'READY', COMPLETED: 'COMPLETED', CANCELLED: 'CANCELLED' }[o.status]
      const shippedAt = ['FULFILLING', 'COMPLETED'].includes(o.status) ? (o.status === 'FULFILLING' ? hoursAgo(2) : new Date(date.getTime() + 2 * 3600e3)) : null
      const completedAt = o.status === 'COMPLETED' ? new Date(date.getTime() + 30 * 3600e3) : null

      const order = await db.order.create({
        data: {
          orderNo, customerId: customer.id, status: o.status, subtotal, shippingTotal: fee, total,
          customerNote: o.note ?? null, createdAt,
          expiresAt: o.status === 'PENDING_PAYMENT' ? new Date(createdAt.getTime() + 24 * 3600e3) : null,
          paidAt, completedAt,
          cancelledAt: o.status === 'CANCELLED' ? new Date(createdAt.getTime() + 5 * 3600e3) : null,
          cancelReason: o.status === 'CANCELLED' ? '臨時要出差,那天沒辦法取貨' : null,
          shipments: {
            create: [{
              sequence: 1, status: shipStatus, method, fulfillmentDate: date, shippingFee: fee, feeBasis, shippingFeeWaived: waived,
              recipientName: person.name, recipientPhone: person.phone,
              ...(method === 'SHIPPING' ? { postalCode: person.postal, city: person.city, district: person.district, street: person.street } : { pickupNote: setting.pickupNote }),
              carrier: shippedAt && method === 'SHIPPING' ? '黑貓宅急便' : null,
              trackingNo: shippedAt && method === 'SHIPPING' ? `9${String(Math.round(o.h * 7919)).padStart(4, '0')}1024${o.who}68` : null,
              shippedAt, completedAt,
            }],
          },
        },
        include: { shipments: true },
      })
      await db.orderItem.createMany({ data: items.map(({ chilled, ...it }) => ({ ...it, orderId: order.id, shipmentId: order.shipments[0].id })) })

      const ev = (type, fromStatus, toStatus, actorType, at, message) => ({ orderId: order.id, type, fromStatus, toStatus, actorType, actorId: actorType === 'ADMIN' ? admin.id : actorType === 'CUSTOMER' ? customer.id : null, message, createdAt: at })
      const events = [ev('ORDER_CREATED', null, 'PENDING_PAYMENT', 'CUSTOMER', createdAt, '訂單成立')]
      if (!['PENDING_PAYMENT', 'CANCELLED'].includes(o.status)) {
        const proofAt = new Date(createdAt.getTime() + Math.min(o.h * 0.5, 1.5) * 3600e3)
        const reviewed = o.status !== 'PAYMENT_SUBMITTED'
        await db.paymentProof.create({
          data: {
            orderId: order.id, imageKey: `demo/proofs/${orderNo}.png`, bankLast5: String(48213 + o.who * 10407).slice(-5),
            transferAmount: total, transferredAt: new Date(proofAt.getTime() - 6 * 60e3), note: null,
            status: reviewed ? 'APPROVED' : 'SUBMITTED', reviewedById: reviewed ? admin.id : null, reviewedAt: reviewed ? paidAt : null, createdAt: proofAt,
          },
        })
        const tp = new Date(proofAt.getTime() - 6 * 60e3 + 8 * 3600e3).toISOString()
        proofs.push({ orderNo, amount: total, last5: String(48213 + o.who * 10407).slice(-5), time: `${tp.slice(0, 10).replaceAll('-', '/')} ${tp.slice(11, 16)}` })
        events.push(ev('PAYMENT_PROOF_SUBMITTED', 'PENDING_PAYMENT', 'PAYMENT_SUBMITTED', 'CUSTOMER', proofAt, '顧客上傳匯款憑證'))
        if (reviewed) events.push(ev('PAYMENT_APPROVED', 'PAYMENT_SUBMITTED', 'PAID', 'ADMIN', paidAt, '店家確認收款'))
        if (shippedAt) events.push(ev(method === 'SHIPPING' ? 'SHIPMENT_SHIPPED' : 'SHIPMENT_READY', 'PAID', 'FULFILLING', 'ADMIN', shippedAt, method === 'SHIPPING' ? '已出貨' : '可以來取貨了'))
        if (completedAt) events.push(ev('ORDER_COMPLETED', 'FULFILLING', 'COMPLETED', 'ADMIN', completedAt, '訂單完成'))
      }
      if (o.status === 'CANCELLED') events.push(ev('ORDER_CANCELLED', 'PENDING_PAYMENT', 'CANCELLED', 'CUSTOMER', order.cancelledAt, '顧客取消訂單'))
      await db.orderEvent.createMany({ data: events })
      made.push({ orderNo, status: o.status, who: person.name, total })
    }
    for (const [k, seq] of seqByDay) {
      await db.orderCounter.create({ data: { date: new Date(`${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6)}T00:00:00.000Z`), seq } })
    }

    // 逛街顧客的購物車留空（錄影從加入購物車開始）；通知幾則
    await db.notification.createMany({
      data: [
        { customerId: C[0].id, type: 'ORDER_COMPLETED', title: '訂單已完成', body: '謝謝你,希望麵包合你的口味。', createdAt: hoursAgo(24 * 3) },
        { customerId: C[0].id, type: 'ORDER_CREATED', title: '訂單成立,請在 24 小時內完成匯款', body: '匯款後記得回來上傳截圖,我們確認後就會開始準備。', createdAt: hoursAgo(5) },
      ],
    })
    writeFileSync(join(RAW_ROOT, SLUG, 'seed-orders.json'), JSON.stringify(made, null, 2))
    console.table(made)
    await renderProofs(proofs)
  } finally {
    await db.$disconnect()
  }
}

// ───────────────────────── 擷取 ─────────────────────────

const HIDE_DEV = `nextjs-portal, [data-nextjs-toast], #__next-build-watcher { display: none !important; }`

/** 商品圖與匯款截圖：攔下來回本機插畫 */
async function mockImages(context) {
  const art = (key) => {
    const m = key.match(/demo\/((?:proofs\/)?[\w-]+\.png)/)
    if (!m) return null
    const path = join(ART, m[1])
    return existsSync(path) ? readFileSync(path) : null
  }
  const handler = async (route) => {
    const url = decodeURIComponent(route.request().url())
    const body = art(url)
    if (body) return route.fulfill({ status: 200, contentType: 'image/png', body })
    return route.fallback()
  }
  await context.route(/\/_next\/image\?/, handler)
  await context.route(/cdn\.moonhalf\.tw/, handler)
  await context.route(/r2\.cloudflarestorage\.com/, handler)
}

async function prep(context, page) {
  await mockImages(context)
  await context.addInitScript((css) => {
    const add = () => { const s = document.createElement('style'); s.textContent = css; document.documentElement.appendChild(s) }
    if (document.documentElement) add(); else document.addEventListener('DOMContentLoaded', add)
  }, HIDE_DEV)
  page.setDefaultTimeout(60000)
  page.setDefaultNavigationTimeout(90000)
}

const go = async (page, path, wait = 1200) => {
  await page.goto(BASE + path, { waitUntil: 'load' })
  await page.waitForTimeout(wait)
  await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r }))))
}

async function loginCustomer(page) {
  await go(page, '/login')
  await page.fill('input[name="identifier"], input[type="email"], input[name="email"]', SHOPPER.email)
  await page.fill('input[type="password"]', SHOPPER.password)
  await page.click('button[type="submit"]')
  await page.waitForURL((u) => !u.pathname.startsWith('/login'))
}
async function loginAdmin(page) {
  await go(page, '/admin/login')
  await page.fill('input[type="email"]', ADMIN.email)
  await page.fill('input[type="password"]', ADMIN.password)
  await page.click('button[type="submit"]')
  await page.waitForURL((u) => u.pathname.startsWith('/admin') && !u.pathname.includes('login'))
}

/** headless Chromium 的日期欄位是 mm/dd/yyyy，換成台灣習慣的寫法（只改顯示） */
const prettyDates = (page) => page.evaluate(() => {
  document.querySelectorAll('input[type=date],input[type=datetime-local],input[type=time]').forEach((el) => {
    const v = el.value; const t = el.type
    el.type = 'text'
    el.value = v ? v.replace('T', ' ').replaceAll('-', '/') : ''
    if (!v) el.placeholder = t === 'date' ? '年 / 月 / 日' : t === 'datetime-local' ? '年 / 月 / 日 時:分' : ''
  })
})

async function clearCart() {
  const require = createRequire(join(SRC, 'package.json'))
  const { PrismaClient } = require('@prisma/client')
  const db = new PrismaClient({ datasourceUrl: DB_URL })
  try {
    await db.cartItem.deleteMany({ where: { cart: { customer: { email: SHOPPER.email } } } })
    const pending = await db.order.findFirstOrThrow({ where: { status: 'PENDING_PAYMENT', customer: { email: SHOPPER.email } }, select: { orderNo: true } })
    const product = await db.product.findFirstOrThrow({ where: { title: '酸種鄉村麵包' }, select: { id: true } })
    return { pendingOrderNo: pending.orderNo, productId: product.id }
  } finally { await db.$disconnect() }
}

/** 同樣 16:10、但視窗放大一點，一張圖裝得下更多內容（輸出仍是 1920×1200） */
const big = (page, width) => page.setViewportSize({ width, height: Math.round(width / 1.6) })

const productPath = (title) => '/products/' + encodeURIComponent(title.replaceAll(' ', '-'))

async function shots() {
  const { pendingOrderNo, productId } = await clearCart()

  // ── 前台（未登入也看得到的頁面＋登入後的匯款頁） ──
  if (['storefront', 'product', 'payment'].some(want)) {
    const { browser, context, page } = await openPage({ kind: 'web', colorScheme: 'light' })
    await prep(context, page)
    if (want('storefront')) {
      await big(page, 1800)
      await go(page, '/')
      await shot(page, SLUG, 1, 'storefront')
    }
    if (want('product')) {
      await big(page, 1680)
      await go(page, productPath('酸種鄉村麵包'))
      await page.locator('label', { hasText: '核桃無花果' }).first().click()
      await page.locator('label', { hasText: '宅配出貨' }).first().click()
      await page.getByRole('button', { name: '增加一份' }).click()
      await shot(page, SLUG, 2, 'product')
    }
    if (want('payment')) {
      await big(page, 1920)
      await loginCustomer(page)
      await go(page, `/checkout/${pendingOrderNo}/payment`)
      const inputs = page.locator('main input:not([type=file]):not([type=datetime-local])')
      await inputs.nth(0).fill('48213')
      await inputs.nth(1).fill('910')
      await prettyDates(page)
      await page.evaluate(() => { document.activeElement?.blur(); const h = [...document.querySelectorAll('h1')].find((e) => e.textContent.includes('完成匯款')); window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 30) })
      // 檔案欄位在 headless Chromium 是英文的 Choose File，換成中文（只改顯示）
      await page.evaluate(() => { const f = document.querySelector('main input[type=file]'); if (f) { f.type = 'text'; f.value = '選擇檔案　轉帳成功截圖.png' } })
      await shot(page, SLUG, 3, 'payment-proof')
    }
    await browser.close()
  }

  // ── 後台 ──
  if (['admin-payments', 'admin-slots'].some(want)) {
    const { browser, context, page } = await openPage({ kind: 'web', colorScheme: 'light' })
    await prep(context, page)
    await loginAdmin(page)
    if (want('admin-payments')) {
      await go(page, '/admin/payments')
      await shot(page, SLUG, 4, 'admin-payments')
    }
    if (want('admin-slots')) {
      await big(page, 1800)
      await go(page, `/admin/products/${productId}?tab=slots`)
      await prettyDates(page)
      await shot(page, SLUG, 5, 'admin-slots')
    }
    await browser.close()
  }

  // ── 手機 ──
  if (want('mobile-storefront')) {
    const { browser, context, page } = await openPage({ kind: 'phone', colorScheme: 'light' })
    await prep(context, page)
    await go(page, '/')
    await shot(page, SLUG, 6, 'mobile-storefront', { kind: 'phone' })
    await browser.close()
  }

  // ── 錄影：選品項與梯次 → 加入購物車 → 購物車 → 結帳（不送出訂單） ──
  if (want('flow-checkout')) {
    await record({ kind: 'web' }, SLUG, 7, 'flow-checkout', async (page) => {
      await page.waitForTimeout(900)
      await page.locator('label', { hasText: '核桃無花果' }).first().click()
      await page.waitForTimeout(900)
      await page.locator('label', { hasText: '宅配出貨' }).first().click()
      await page.waitForTimeout(900)
      await page.getByRole('button', { name: '加入購物車' }).click()
      await page.waitForTimeout(1600)
      await page.goto(BASE + '/cart', { waitUntil: 'load' })
      await page.waitForTimeout(2200)
      await page.getByRole('link', { name: '前往結帳' }).or(page.getByRole('button', { name: '前往結帳' })).first().click()
      await page.waitForURL(/\/checkout/)
      await page.waitForTimeout(2600)
    }, {
      colorScheme: 'light',
      maxSeconds: 11,
      prepare: async (page) => {
        await prep(page.context(), page)
        await loginCustomer(page)
        // 先把購物車與結帳頁編譯過一次，錄的時候才不會卡在 dev 編譯
        await go(page, '/cart'); await go(page, '/checkout').catch(() => {})
        await go(page, productPath('酸種鄉村麵包'))
      },
    })
    await clearCart()
  }
}

const cmd = process.argv[2] || 'all'
if (cmd === 'art' || cmd === 'all') await renderArt()
if (cmd === 'seed' || cmd === 'all') await seed()
if (cmd === 'shots' || cmd === 'all') await shots()
