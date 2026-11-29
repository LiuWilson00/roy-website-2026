import type { ProjectMedia } from '../schema'

export const lonelyIslandMedia: ProjectMedia = {
  slug: 'lonely-island',
  coverId: 'home',
  items: [
    {
      id: 'home',
      kind: 'screenshot',
      src: '/media/projects/lonely-island/01-home.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: 'Lonely Island 活動官網首頁：粉綠配色的插畫主視覺與活動日期、場地、報名連結',
        en: 'Lonely Island event site home page: pastel illustrated key visual with the event date, venue and sign-up link',
      },
      demoData: true,
    },
    {
      id: 'introduction',
      kind: 'screenshot',
      src: '/media/projects/lonely-island/02-introduction.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '活動介紹頁：三段圖文說明參加者可以分享創作、上台表演或單純來放鬆',
        en: 'Introduction page: three illustrated sections on sharing your work, taking the stage, or just coming to chill',
      },
      demoData: true,
    },
    {
      id: 'home-mobile',
      kind: 'screenshot',
      src: '/media/projects/lonely-island/03-home-mobile.webp',
      width: 780,
      height: 1688,
      frame: 'phone',
      alt: {
        zh: '手機版首頁：主視覺滿版，下方是日期、時間與報名表單',
        en: 'Mobile home page: full-bleed key visual with date, time and the sign-up form link below',
      },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '一座小島的等高線線稿浮在格線海面上，島上立著幾塊展板（方框裡是簡單的色塊格）與一座燈塔；燈塔的光束（淡填扇形）掃過海面上幾張小卡片，每張卡片是一張邀請卡（頭像圓圈＋一行暱稱佔位線），卡片用虛線資料流連回島上。標註「08.17」「14:00–23:00」用 amber；重點脈動放在燈塔的燈。',
}
