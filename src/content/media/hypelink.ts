/**
 * hypelink 素材清單（MW-2）。
 * 來源：hypelink-frontend 分支 ton2024 @ 19e2b62（2024-06-02），本機起前端＋Playwright mock。
 * 擷取腳本：tools/capture/projects/hypelink.mjs（mock 與假資料說明在檔頭）。
 * 畫面上的品牌、訪客、商品、數字全部是假資料；3D 房間模型是 repo 自帶的 Room_Y2Krabbit.glb。
 */
import type { ProjectMedia } from '../schema'

export const hypelinkMedia: ProjectMedia = {
  slug: 'hypelink',
  coverId: 'brand-page',
  items: [
    {
      id: 'brand-page',
      kind: 'screenshot',
      src: '/media/projects/hypelink/01-brand-page.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: 'HypeLink 品牌頁在桌面瀏覽器的樣子：漸層背景中央是手機比例的卡片，有頭像、社群捷徑、介紹文字與一個自動旋轉的 3D 房間預覽',
        en: 'HypeLink brand page on desktop: a phone-sized card on a gradient backdrop with avatar, social shortcuts, intro text and an auto-rotating 3D room preview',
      },
      caption: { zh: '品牌頁：連結、社群與 3D 空間放在同一頁', en: 'Brand page: links, socials and a 3D space on one page' },
      demoData: true,
    },
    {
      id: 'brand-page-mobile',
      kind: 'screenshot',
      src: '/media/projects/hypelink/02-brand-page-mobile.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: '手機上的品牌頁下半部：拱門形視窗裡的 3D 房間、三個 bento 連結方塊與底部的瀏覽數列',
        en: 'Lower half of the brand page on a phone: a 3D room inside an arch-shaped viewport, three bento link tiles and a view counter bar',
      },
      caption: { zh: 'Bento 方塊可放連結、文字或嵌入內容', en: 'Bento tiles hold links, text or embeds' },
      demoData: true,
    },
    {
      id: 'miniapp-store',
      kind: 'screenshot',
      src: '/media/projects/hypelink/03-miniapp-store.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: 'Telegram mini app 的會員商城：已購買的票券與可購買的票券清單，價格以 TON 標示',
        en: 'Member store in the Telegram mini app: owned passes and passes for sale, priced in TON',
      },
      caption: { zh: 'Mini app 會員商城，以 Toncoin 計價', en: 'Mini app member store priced in Toncoin' },
      demoData: true,
    },
    {
      id: 'miniapp-space',
      kind: 'screenshot',
      src: '/media/projects/hypelink/04-miniapp-space.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: 'Mini app 的現場頁：上半是可旋轉的 3D 房間，下半是現場服務按鈕與目前在場的三位訪客',
        en: 'In-venue page of the mini app: a rotatable 3D room on top, on-site service buttons and three visitors currently present below',
      },
      caption: { zh: '現場頁：3D 空間＋現場服務＋誰在店裡', en: 'In-venue page: 3D space, on-site services and who is here' },
      demoData: true,
    },
    {
      id: 'miniapp-buy',
      kind: 'screenshot',
      src: '/media/projects/hypelink/05-miniapp-buy.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: 'Mini app 的購買頁：一日暢遊券 2.2 TON，有 TON 餘額、Connect Wallet 與 Buy with Toncoin 按鈕',
        en: 'Purchase page of the mini app: a one-day pass for 2.2 TON with TON balance, Connect Wallet and Buy with Toncoin buttons',
      },
      caption: { zh: '用 TON Connect 連錢包、以 Toncoin 付款', en: 'Connect a wallet via TON Connect and pay in Toncoin' },
      demoData: true,
    },
    {
      id: 'verse-list',
      kind: 'screenshot',
      src: '/media/projects/hypelink/06-verse-list.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: '後台的「宇宙列表」：三個品牌頁卡片，各有瀏覽數、刪除與分享按鈕，下方是建立新宇宙',
        en: 'The "verse list" in the admin: three brand-page cards with view counts, delete and share buttons, and a create-new button below',
      },
      caption: { zh: '一個帳號可以管理多個品牌頁（宇宙）', en: 'One account manages multiple brand pages ("verses")' },
      demoData: true,
    },
    {
      id: 'space-spin',
      kind: 'video',
      src: '/media/projects/hypelink/07-space-spin.mp4',
      poster: '/media/projects/hypelink/07-space-spin.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'none',
      alt: {
        zh: '錄影：mini app 現場頁的 3D 房間自動環繞一圈，下方是現場服務按鈕',
        en: 'Video: the 3D room on the mini app in-venue page auto-orbits one full turn, with on-site service buttons below',
      },
      caption: { zh: 'React Three Fiber 的 3D 空間，自動環繞一圈', en: '3D space in React Three Fiber, one full auto-orbit' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '主題插圖（藍圖線稿）：畫面中央是一張手機比例的「品牌頁」卡片線框——頭像圓、一排社群圖示膠囊、拱門形視窗；拱門裡是一個等角視角的小房間（兩面牆、窗、桌椅），外面繞一條傾斜的橢圓軌道與兩顆四角星（這是產品本身的視覺母題）。從卡片往外拉出節點連線：左側連到幾個 bento 連結方塊（連結／文字／嵌入三種圖示），右側連到 Telegram 紙飛機圖示的 mini app 框，再往下連到票券與 TON 鑽石符號的錢包節點，表示「連結頁 → 3D 空間 → 會員票券 → 鏈上付款」的資料流。重點互動：房間沿軌道慢慢旋轉、節點連線依序亮起（強調色 #FF4FD8）。',
}
