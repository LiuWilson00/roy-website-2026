/**
 * Laushu 勞贖｜雲端記帳事務所（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/laushu/facts.md
 * 截圖來源：未登入就看得到的公開頁面，腳本 tools/capture/projects/_archive-sites.mjs。畫面沒有帳號或客戶資料，所以 demoData 標 true。
 */
import type { ProjectMedia } from '../schema'

export const laushuMedia: ProjectMedia = {
  slug: 'laushu',
  coverId: 'landing',
  items: [
    {
      id: 'landing',
      kind: 'screenshot',
      src: '/media/projects/laushu/01-landing.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: 'Laushu 勞贖官網首頁：打造未來雲端事務所', en: 'Laushu marketing site hero: the cloud office for accounting firms' },
      demoData: true,
    },
    {
      id: 'landing-mobile',
      kind: 'screenshot',
      src: '/media/projects/laushu/02-landing-mobile.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: { zh: 'Laushu 官網首頁（手機版）', en: 'Laushu marketing site hero on mobile' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '一疊勞報單／發票從左側流進中央的「雲端事務所」方塊（等角 30°），右側分流到三個端點：事務所、公司客戶、工作者；資料流用虛線，標註「勞報單 → 對帳 → LINE 通知」。',
}
