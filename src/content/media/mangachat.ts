/**
 * MangaChat 漫話日記（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/mangachat/facts.md
 * 截圖來源：未登入就看得到的公開頁面，腳本 tools/capture/projects/_archive-sites.mjs。畫面沒有帳號或客戶資料，所以 demoData 標 true。
 */
import type { ProjectMedia } from '../schema'

export const mangachatMedia: ProjectMedia = {
  slug: 'mangachat',
  coverId: 'landing',
  items: [
    {
      id: 'landing',
      kind: 'screenshot',
      src: '/media/projects/mangachat/01-landing.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: 'MangaChat 漫話日記的遊戲化地圖首頁', en: 'MangaChat gamified map home screen' },
      demoData: true,
    },
    {
      id: 'landing-mobile',
      kind: 'screenshot',
      src: '/media/projects/mangachat/02-landing-mobile.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: { zh: 'MangaChat 地圖首頁（手機版）', en: 'MangaChat map home screen on mobile' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '左邊一段手寫文字的日記頁，中間一個「AI」節點，右邊展開成四格漫畫分鏡（只有框線與簡筆人物），虛線箭頭表示文字 → 分鏡的轉換；下方一排小頭像表示同學間的分享。',
}
