/**
 * Gummy B 線上試聽會（Better 2025）（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/better2025/facts.md
 * 截圖來源：本機既有的 production build（線上站已下線），腳本 tools/capture/projects/better2025.mjs。畫面沒有個資。
 */
import type { ProjectMedia } from '../schema'

export const better2025Media: ProjectMedia = {
  slug: 'better2025',
  coverId: 'login',
  items: [
    {
      id: 'login',
      kind: 'screenshot',
      src: '/media/projects/better2025/01-login.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '試聽會入口：復古桌面風格的通行碼登入視窗', en: 'Listening-party entrance: retro desktop style passcode window' },
      demoData: true,
    },
    {
      id: 'desktop',
      kind: 'screenshot',
      src: '/media/projects/better2025/02-desktop.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '登入後的復古桌面：音樂、文件、圖片、影片資料夾', en: 'The retro desktop after sign-in with music, documents, images and video folders' },
      demoData: true,
    },
  ],
  needsIllustration: true,
  illustrationBrief:
    '復古桌面線框：頂端選單列、右側一排資料夾圖示，中央兩個交疊的視窗——前面是音樂播放器（波形＋播放鍵），後面是圖片檢視器；視窗標題列有經典的橫條紋，游標箭頭停在拖曳中的視窗上。',
}
