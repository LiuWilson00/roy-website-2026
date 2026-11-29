/**
 * Virsody｜線上策展平台（featured，MW-12）的素材清單。事實表：docs/redesign/projects/virsody/facts.md
 * 截圖來源：未登入就看得到的公開頁面，腳本 tools/capture/projects/_archive-sites.mjs。畫面沒有帳號或客戶資料，所以 demoData 標 true。
 * 11–14 是公開站上官方帳號的公開展間（未登入），腳本 tools/capture/projects/virsody-3d.mjs；畫面裡有該展覽的名稱與海報，上線前請使用者確認可用。
 * 21–24 是 MW-12 補的：使用者做的新版首頁與定價頁（公開行銷頁、未登入），腳本 tools/capture/projects/virsody-site.mjs。
 * 注意：11–14 的 3D 展間引擎是團隊做的，不是使用者的作品——caption 已寫明是「產品現況」，文案不要拿它們當成使用者的成果。
 * 實景展間（Matterport）原型拍不到：原型用的 SDK 金鑰已停用（見 facts.md），那一段用主題插圖與架構圖說明。
 */
import type { ProjectMedia } from '../schema'

export const virsodyMedia: ProjectMedia = {
  slug: 'virsody',
  coverId: 'site-solutions',
  items: [
    {
      id: 'landing',
      kind: 'screenshot',
      src: '/media/projects/virsody/01-landing.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: 'Virsody 官網首頁：三分鐘建立屬於你的成果展', en: 'Virsody landing page: build your own online exhibition in three minutes' },
      demoData: true,
    },
    {
      id: 'landing-mobile',
      kind: 'screenshot',
      src: '/media/projects/virsody/02-landing-mobile.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: { zh: 'Virsody 官網首頁（手機版）', en: 'Virsody landing page on mobile' },
      demoData: true,
    },
    {
      id: 'exhibition-entry',
      kind: 'screenshot',
      src: '/media/projects/virsody/11-exhibition-entry.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '3D 展間入口與操作說明', en: '3D exhibition entry dialog with controls' },
      caption: { zh: '產品現況：展間入口（展間引擎由團隊開發）', en: 'The product today: exhibition entry (engine built by the team)' },
      demoData: true,
    },
    {
      id: 'exhibition-3d',
      kind: 'screenshot',
      src: '/media/projects/virsody/12-exhibition-3d.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '瀏覽器裡的 3D 線上展間', en: 'In-browser 3D virtual gallery' },
      caption: { zh: '產品現況：瀏覽器裡的 3D 展間（展間引擎由團隊開發）', en: 'The product today: an in-browser 3D exhibition (engine built by the team)' },
      demoData: true,
    },
    {
      id: 'exhibition-walk',
      kind: 'screenshot',
      src: '/media/projects/virsody/13-exhibition-walk.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '走近展牆看作品', en: 'Walking up to the exhibit wall' },
      caption: { zh: '產品現況：走近展牆（展間引擎由團隊開發）', en: 'The product today: walking up to a wall (engine built by the team)' },
      demoData: true,
    },
    {
      id: 'flow-walkthrough',
      kind: 'video',
      src: '/media/projects/virsody/14-flow-walkthrough.mp4',
      poster: '/media/projects/virsody/14-flow-walkthrough.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'browser',
      alt: { zh: '在 3D 展間內走動環視', en: 'Walking and looking around inside the 3D gallery' },
      caption: { zh: '產品現況：在展間裡走動（展間引擎由團隊開發）', en: 'The product today: walking through an exhibition (engine built by the team)' },
      demoData: true,
    },
    {
      id: 'site-solutions',
      kind: 'screenshot',
      src: '/media/projects/virsody/21-site-solutions.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: 'Virsody 新版首頁的「適用情境」區塊：左邊四個可展開的情境卡（社團與畢業製作展、個人創作展、作品集展示、產品發表），右邊是深色 3D 展間的預覽圖',
        en: 'The "use cases" section of the new Virsody home page: four expandable cards on the left (student showcases, solo shows, portfolios, product launches) and a dark 3D gallery preview on the right',
      },
      caption: { zh: '新版首頁：適用情境區塊', en: 'New home page: use-case section' },
      demoData: true,
    },
    {
      id: 'site-steps',
      kind: 'screenshot',
      src: '/media/projects/virsody/22-site-steps.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: 'Virsody 新版首頁的「策展三步驟」：第一步選擇空間主題，左邊是兩張疊在一起的展間預覽，右邊是說明文字與「操作說明」「開始體驗」按鈕',
        en: 'The "three steps" tutorial on the new Virsody home page: step one, pick a space theme, with stacked gallery previews on the left and copy plus two buttons on the right',
      },
      caption: { zh: '新版首頁：策展三步驟', en: 'New home page: three-step tutorial' },
      demoData: true,
    },
    {
      id: 'site-pricing',
      kind: 'screenshot',
      src: '/media/projects/virsody/23-site-pricing.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: 'Virsody 定價頁：「輕量方案」分組下的兩張方案卡，各有原價刪除線、現價、功能清單與「開始體驗」按鈕',
        en: 'Virsody pricing page: two plan cards under the "Lite" group, each with a struck-through list price, current price, feature list and a start button',
      },
      caption: { zh: '定價頁：方案由後端的資料驅動', en: 'Pricing page: plans driven by backend data' },
      demoData: true,
    },
    {
      id: 'flow-site-scroll',
      kind: 'video',
      src: '/media/projects/virsody/24-flow-site-scroll.mp4',
      poster: '/media/projects/virsody/24-flow-site-scroll.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'browser',
      alt: {
        zh: '錄影：從 Virsody 新版首頁的開場一路往下捲，經過適用情境、策展工具、三步驟教學，到方案表',
        en: 'Recording: scrolling the new Virsody home page from the intro through use cases, tools and the three-step tutorial down to the plans table',
      },
      caption: { zh: '新版首頁從頭捲到方案表', en: 'The new home page, top to plans' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '等角視角的展間線框：三面牆上掛著畫框（圖片／影片播放鍵／3D 模型線框各一），地面格線；一條虛線路徑代表觀眾動線，角落標註「瀏覽器直接開啟」。',
}
