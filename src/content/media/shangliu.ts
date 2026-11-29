/**
 * 上流物業 UpperClass 素材清單（MW-2）。
 * 產生方式：tools/capture/projects/shangliu.mjs（全部是 mock／seed 假資料，沒連正式後端）。
 * 事實表：docs/redesign/projects/shangliu/facts.md
 */
import type { ProjectMedia } from '../schema'

export const shangliuMedia: ProjectMedia = {
  slug: 'shangliu',
  coverId: 'home',
  items: [
    {
      id: 'home',
      kind: 'screenshot',
      src: '/media/projects/shangliu/01-home.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '上流物業前台首頁：深色室內照片主視覺、品牌標語，下方是日租／月租切換的房源搜尋列',
        en: 'UpperClass storefront home: dark interior hero with the brand tagline and a daily / monthly rental search bar',
      },
      caption: { zh: '前台首頁與房源搜尋', en: 'Storefront home and listing search' },
      demoData: true,
    },
    {
      id: 'listing',
      kind: 'screenshot',
      src: '/media/projects/shangliu/02-listing.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '月租物件搜尋結果：左側是房型、家具、家電等條件篩選，右側是含照片、坪數、標籤與月租金的物件卡片',
        en: 'Monthly rental search results: filter sidebar for room type, furniture and appliances, with listing cards showing photo, size, tags and monthly rent',
      },
      caption: { zh: '物件搜尋與條件篩選', en: 'Listing search with filters' },
      demoData: true,
    },
    {
      id: 'detail',
      kind: 'screenshot',
      src: '/media/projects/shangliu/03-detail.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '物件詳情頁：大圖相簿、物件名稱與月租金、坪數格局，右側是選起租與退租日期的預訂卡',
        en: 'Listing detail page: photo gallery, title and monthly rent, floor plan summary, and a booking card with move-in and move-out dates',
      },
      caption: { zh: '物件詳情與預訂卡', en: 'Listing detail and booking card' },
      demoData: true,
    },
    {
      id: 'admin-overview',
      kind: 'screenshot',
      src: '/media/projects/shangliu/04-admin-overview.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '管理後台儀表板（深色）：待審核物件、物件總數、訂單總數、平台會員四張數字卡，近 12 個月日租／月租訂單趨勢、物件審核狀態環圖、本月收入與月租收款進度',
        en: 'Admin dashboard (dark): KPI cards for pending reviews, listings, orders and members, a 12-month daily / monthly order trend, listing review donut, monthly revenue and rent collection progress',
      },
      caption: { zh: '管理後台儀表板', en: 'Admin dashboard' },
      demoData: true,
    },
    {
      id: 'landlord-dashboard',
      kind: 'screenshot',
      src: '/media/projects/shangliu/05-landlord-dashboard.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: '房東 App 儀表板：近 6 個月日租與月租收入堆疊長條圖、物件／帳務／合約／報修四個管理入口、重要處理事項',
        en: 'Landlord app dashboard: six-month stacked revenue chart for daily and monthly rentals, shortcuts to listings, billing, contracts and repairs, and a to-do list',
      },
      caption: { zh: '房東 App：收入儀表板', en: 'Landlord app: revenue dashboard' },
      demoData: true,
    },
    {
      id: 'tenant-payments',
      kind: 'screenshot',
      src: '/media/projects/shangliu/06-tenant-payments.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: '租客 App 繳費中心：待繳帳單卡片，顯示逾期提醒、應繳金額、前往付款按鈕、自動扣繳設定與繳費期限',
        en: 'Tenant app payment center: bill cards with an overdue notice, amount due, pay button, auto-debit setting and due date',
      },
      caption: { zh: '租客 App：繳費中心', en: 'Tenant app: payment center' },
      demoData: true,
    },
    {
      id: 'flow-booking',
      kind: 'video',
      src: '/media/projects/shangliu/07-flow-booking.mp4',
      poster: '/media/projects/shangliu/07-flow-booking.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'browser',
      alt: {
        zh: '錄影：從日租物件列表點進物件詳情，按下預訂後進入下訂精靈，系統建立訂單並帶入租客資料',
        en: 'Recording: from the daily rental list into a listing, pressing Book, and landing in the booking wizard with the order created and tenant details prefilled',
      },
      caption: { zh: '瀏覽物件 → 預訂 → 下訂精靈', en: 'Browse → book → checkout wizard' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '主題插圖（藍圖線稿，強調色 #E8C98A）：畫面中央是一棟等角 30° 的公寓樓剖面，三到四層、每層一格房間（線稿的床、沙發、窗）。' +
    '樓的左側站三個角色節點——租客、房東、代管公司——各用引線標籤連到樓裡的房間；右側是「平台」等角方塊，上面疊三張小卡：合約（一頁紙＋簽名線）、帳單（列表＋金額用 --c-amber 的等寬數字）、金流（信用卡輪廓）。' +
    '資料流用虛線：租客 → 下訂 → 合約簽署 → 每月帳單 → 付款 → 房東收入；虛線沿著路徑循環流動（stroke-dashoffset），付款抵達房東節點時那一格房間用強調色 8% 淡填亮一下。' +
    '屋頂呼應產品 logo 的「屋頂折線」；樓旁加一支電表與門禁卡小圖示（智慧家居），用 --c-text-dim 次線。重點脈動一處用 --c-magenta：逾期帳單的提醒點。' +
    '架構圖（若要畫）：左邊兩個前端方塊（Web 前台＋App UI／Admin 後台，Next.js），中間 REST API 方塊（Spring Boot，旁邊淡線畫一個「NestJS → Java 1:1 移植」的替換箭頭，Prisma 仍管 schema），下方 PostgreSQL，右側三個外部介面抽象：金流 gateway（ECPay／mock）、儲存（local／S3）、簡訊信件 driver。',
}
