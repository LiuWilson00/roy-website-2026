/**
 * Authme｜身份驗證 Web SDK（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/authme/facts.md
 * 截圖來源：未登入就看得到的公開頁面，腳本 tools/capture/projects/_archive-sites.mjs。畫面沒有帳號或客戶資料，所以 demoData 標 true。
 */
import type { ProjectMedia } from '../schema'

export const authmeMedia: ProjectMedia = {
  slug: 'authme',
  coverId: 'landing',
  items: [
    {
      id: 'landing',
      kind: 'screenshot',
      src: '/media/projects/authme/01-landing.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: 'Authme 官網首頁：AI 身分驗證與 KYC 解決方案', en: 'Authme marketing site: AI identity verification and KYC' },
      demoData: true,
    },
    {
      id: 'landing-mobile',
      kind: 'screenshot',
      src: '/media/projects/authme/02-landing-mobile.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: { zh: 'Authme 官網首頁（手機版）', en: 'Authme marketing site on mobile' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '手機外框裡一張證件線稿被四個角標框住、一條掃描線橫過；旁邊一個人臉輪廓加活體偵測的橢圓導引框。下方管線：Camera → WebGL 前處理 → Web Worker → WASM 引擎 → 結果，節點用等角方塊、資料流用虛線。',
}
