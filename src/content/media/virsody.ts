/**
 * Virsody｜線上策展平台（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/virsody/facts.md
 * 截圖來源：未登入就看得到的公開頁面，腳本 tools/capture/projects/_archive-sites.mjs。畫面沒有帳號或客戶資料，所以 demoData 標 true。
 * 11–14 是公開站上官方帳號的公開展間（未登入），腳本 tools/capture/projects/virsody-3d.mjs；畫面裡有該展覽的名稱與海報，上線前請使用者確認可用。
 */
import type { ProjectMedia } from '../schema'

export const virsodyMedia: ProjectMedia = {
  slug: 'virsody',
  coverId: 'exhibition-3d',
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
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '等角視角的展間線框：三面牆上掛著畫框（圖片／影片播放鍵／3D 模型線框各一），地面格線；一條虛線路徑代表觀眾動線，角落標註「瀏覽器直接開啟」。',
}
