import type { ProjectMedia } from '../schema'

/**
 * 全社區（住戶端 App）素材。擷取腳本：tools/capture/projects/ceg-community.mjs
 * 全部是本機 dev server＋Playwright page.route 假資料（虛構社區「青禾苑」、虛構住戶），沒有連任何正式服務。
 * 產品只有淺色主題；管理後台不在使用者負責的 repo，所以沒有後台畫面。
 */
const phone = { kind: 'screenshot', width: 780, height: 1688, frame: 'phone', demoData: true } as const

export const cegCommunityMedia: ProjectMedia = {
  slug: 'ceg-community',
  coverId: 'home',
  items: [
    {
      ...phone,
      id: 'home',
      src: '/media/projects/ceg-community/01-home.webp',
      alt: {
        zh: '住戶 App 首頁：社區與戶號切換、對講機／包裹／公設預約／繳費四張捷徑卡與最新社區公告',
        en: 'Resident app home: community and unit switcher, four shortcut cards (intercom, parcels, facility booking, fees) and the latest bulletins',
      },
      caption: { zh: '首頁：一眼看到包裹、繳費與公告', en: 'Home: parcels, fees and bulletins at a glance' },
    },
    {
      ...phone,
      id: 'community-hub',
      src: '/media/projects/ceg-community/02-community-hub.webp',
      alt: {
        zh: '社區功能總覽：公告、瓦斯抄表、包裹、繳費、公設預約、規約、即時通報、訪客登記、巡邏紀錄、雲端對講機的卡片格',
        en: 'Community hub: card grid for bulletins, gas meter reading, parcels, fees, facility booking, bylaws, incident reports, visitor registration, patrol log and cloud intercom',
      },
      caption: { zh: '社區頁：所有已開通的模組', en: 'Community tab: every enabled module' },
    },
    {
      ...phone,
      id: 'parcels',
      src: '/media/projects/ceg-community/03-parcels.webp',
      alt: {
        zh: '我的包裹：待領取／已領取／待退貨／已退貨分頁，列出包裹編號、類型、存放位置與到件時間',
        en: 'My parcels: tabs for pending, picked up, pending return and returned, listing parcel number, type, storage location and arrival time',
      },
      caption: { zh: '包裹：到件即通知，憑條碼領取', en: 'Parcels: notified on arrival, picked up by barcode' },
    },
    {
      ...phone,
      id: 'fees',
      src: '/media/projects/ceg-community/04-fees.webp',
      alt: {
        zh: '繳費中心：全部／未繳／已繳分頁，每期管理費帳單卡顯示戶號、繳費期限與狀態',
        en: 'Fee centre: all, unpaid and paid tabs with a bill card per period showing the unit, due date and status',
      },
      caption: { zh: '繳費中心：每期管理費與對帳狀態', en: 'Fees: monthly bills and reconciliation status' },
    },
    {
      ...phone,
      id: 'announcements',
      src: '/media/projects/ceg-community/05-announcements.webp',
      alt: {
        zh: '社區公告：置頂的停水通知、標籤篩選列與公告清單',
        en: 'Community bulletins: a pinned water-outage notice, tag filters and the bulletin list',
      },
      caption: { zh: '公告：置頂、標籤篩選、重要程度', en: 'Bulletins: pinning, tag filters and importance' },
    },
    {
      ...phone,
      id: 'notifications',
      src: '/media/projects/ceg-community/06-notifications.webp',
      alt: {
        zh: '通知中心：包裹到件、新公告、繳費提醒、公設預約、報修進度與訪客到訪的通知清單，未讀有紅點',
        en: 'Notification centre: parcel arrival, new bulletin, fee reminder, facility booking, repair progress and visitor arrival, with unread dots',
      },
      caption: { zh: '通知中心：點通知直接到對應的單據', en: 'Notifications: each one deep-links to its record' },
    },
    {
      id: 'flow-tour',
      kind: 'video',
      src: '/media/projects/ceg-community/07-flow-tour.mp4',
      poster: '/media/projects/ceg-community/07-flow-tour.poster.webp',
      width: 1600,
      height: 1000,
      // 影片本身是四個直式手機畫面並排成 16:10，不要再套單一手機框
      frame: 'none',
      alt: {
        zh: '四個手機畫面並排的操作錄影：首頁進包裹清單、社區頁進公告、繳費中心切換分頁、通知中心',
        en: 'Four phone screens side by side: home to parcel list, community hub to bulletins, switching fee tabs, and the notification centre',
      },
      caption: { zh: '住戶端四條日常流程', en: 'Four everyday resident flows' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '主題插圖「聚落行星」：等角 30° 畫一個社區——兩三棟住宅樓（每層幾格亮窗）、一樓管理櫃台、旁邊一格公設（啞鈴圖示）。' +
    '樓棟前方浮一支手機線框（住戶 App），手機與社區之間用虛線資料流連起來，每條線上掛一個小圖示與標籤：' +
    '包裹箱（櫃台 → 手機：到件通知）、公告板（管理中心 → 所有窗戶：公告推播）、帳單／信用卡（手機 → 管委會：繳費回報）、' +
    '話筒（大廳對講機 ↔ 手機：雲端對講 WebRTC）、訪客吊牌（門口 QR → 手機：訪客到訪）。' +
    '重點脈動放在「包裹到件 → 手機亮起通知紅點」這一條（可用 magenta）。尺寸標註可標「10+ 模組」「80 支 API 路由」。' +
    '架構圖（另一張）：手機殼（Expo / React Native WebView，負責推播 token、相機、狀態列）包住 Next.js 住戶端 Web；' +
    'Web 經同源 rewrite 打後端 REST API，對講走 WebSocket signaling＋WebRTC；殼與 Web 之間畫一條雙向的 bridge 線。',
}
