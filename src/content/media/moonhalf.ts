/**
 * 月半烘焙（MoonHalf）線上訂購系統 — 素材清單（MW-2）
 * 擷取腳本：tools/capture/projects/moonhalf.mjs；事實表：docs/redesign/projects/moonhalf/facts.md
 * 全部是本機 seed 的假資料；商品圖是擷取腳本畫的插畫（不是真的商品照片）。產品只有淺色主題。
 */
import type { ProjectMedia } from '../schema'

export const moonhalfMedia: ProjectMedia = {
  slug: 'moonhalf',
  coverId: 'storefront',
  items: [
    {
      id: 'storefront',
      kind: 'screenshot',
      src: '/media/projects/moonhalf/01-storefront.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '前台首頁：出爐日曆列出未來幾天的宅配與自取梯次和剩餘份數，下方是開放預購的商品卡',
        en: 'Storefront home: a bake calendar listing upcoming delivery and pickup slots with remaining capacity, above the pre-order product grid',
      },
      caption: { zh: '出爐日曆＋預購商品', en: 'Bake calendar and pre-order catalogue' },
      demoData: true,
    },
    {
      id: 'product',
      kind: 'screenshot',
      src: '/media/projects/moonhalf/02-product.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '商品頁：選品項、選出貨梯次（顯示每個梯次剩幾份）、數量，再加入購物車',
        en: 'Product page: pick a variant, a fulfilment slot (each showing remaining capacity) and quantity, then add to cart',
      },
      caption: { zh: '品項 × 出貨梯次', en: 'Variants × fulfilment slots' },
      demoData: true,
    },
    {
      id: 'payment-proof',
      kind: 'screenshot',
      src: '/media/projects/moonhalf/03-payment-proof.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '匯款頁：應付金額、付款倒數、可一鍵複製的匯款帳號，以及上傳匯款截圖與帳號末五碼的表單',
        en: 'Payment page: amount due, payment countdown, copyable bank details, and the form for uploading a transfer screenshot with the last five account digits',
      },
      caption: { zh: '下單後上傳匯款截圖', en: 'Upload the transfer proof after ordering' },
      demoData: true,
    },
    {
      id: 'admin-payments',
      kind: 'screenshot',
      src: '/media/projects/moonhalf/04-admin-payments.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '後台待審匯款：每筆訂單的匯款截圖、帳號末五碼、金額比對結果，可用鍵盤核准或駁回',
        en: 'Admin payment review queue: each order with its transfer screenshot, last five digits and amount check, approvable or rejectable by keyboard',
      },
      caption: { zh: '人工對帳佇列', en: 'Manual reconciliation queue' },
      demoData: true,
    },
    {
      id: 'admin-slots',
      kind: 'screenshot',
      src: '/media/projects/moonhalf/05-admin-slots.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '後台商品編輯的出貨梯次分頁：依日期區間與星期幾批次建立梯次，並列出每個梯次的產能、已佔用與截單時間',
        en: 'Admin product editor, slots tab: bulk-create slots by date range and weekdays, with capacity, reserved count and cut-off time per slot',
      },
      caption: { zh: '出貨梯次與產能設定', en: 'Fulfilment slots and capacity' },
      demoData: true,
    },
    {
      id: 'mobile-storefront',
      kind: 'screenshot',
      src: '/media/projects/moonhalf/06-mobile-storefront.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: '手機版前台首頁：公告列、可橫向滑動的出爐日曆與商品卡',
        en: 'Mobile storefront home: announcement bar, horizontally scrollable bake calendar and product cards',
      },
      demoData: true,
    },
    {
      id: 'flow-checkout',
      kind: 'video',
      src: '/media/projects/moonhalf/07-flow-checkout.mp4',
      poster: '/media/projects/moonhalf/07-flow-checkout.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'browser',
      alt: {
        zh: '錄影：在商品頁選品項與出貨梯次、加入購物車，進購物車再到結帳頁看到依出貨批次計算的運費',
        en: 'Recording: choosing a variant and slot, adding to cart, then moving from cart to checkout where shipping is computed per shipment',
      },
      caption: { zh: '加入購物車 → 結帳', en: 'Add to cart → checkout' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '（截圖足夠，這段給 MW-6 畫主題插圖用）主題是「預購制訂單的一生」。畫一條由左到右的藍圖線稿流程：' +
    '① 一排日曆格（出爐日曆），每格標宅配／自取與「剩 N 份」的產能條，其中一格被選中；' +
    '② 購物車裡的品項依日期分成兩個出貨批次的盒子（一張訂單、多個批次、只匯一次款）；' +
    '③ 一支手機畫面上是「轉帳成功」截圖，箭頭往上傳到訂單，旁邊有 24 小時倒數的小圓環；' +
    '④ 後台的對帳卡片：截圖縮圖＋帳號末五碼＋金額相符的勾，兩顆按鍵「核准／駁回」（可標鍵盤 A／R）；' +
    '⑤ 麵包出爐裝箱、貨車或店面取貨。流程下方畫訂單狀態機的節點：待付款 → 待確認款項 → 備貨中 → 出貨中 → 已完成，' +
    '另有往下的分支「逾期自動取消、名額釋出」。重點互動：選梯次時產能條減少、上傳截圖後狀態節點亮起。暖色點綴用麵包的焦糖色。',
}
