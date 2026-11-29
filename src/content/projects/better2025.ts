/**
 * Gummy B 線上試聽會（archive）。事實來源：docs/redesign/projects/better2025/facts.md。
 */
import type { Project } from '../schema'

export const better2025: Project = {
  slug: 'better2025',
  tier: 'archive',
  order: 80,
  status: 'ready',
  title: { zh: "Gummy B 線上試聽會", en: "Gummy B Online Listening Party" },
  tagline: { zh: "模擬復古 Mac 桌面的專輯試聽網站", en: "An album listening site disguised as a retro Mac desktop" },
  category: 'campaign',
  period: { start: '2025-08', end: '2025-10' },
  experienceId: 'beardo',
  role: { zh: "獨立開發", en: "Solo developer" },
  responsibilities: [
    { zh: "視窗系統、檔案系統模擬、播放器與 RWD", en: "Window manager, simulated file system, player and responsive layout" },
  ],
  stack: ['React', 'TypeScript', 'Vite', 'Zustand'],
  metrics: [],
  highlights: [
    { zh: "輸入通行碼進到「桌面」，開資料夾聽歌看影片", en: "Enter a passcode, then open folders on the \"desktop\" to play songs and videos" },
    { zh: "純前端的視窗與檔案系統", en: "Window manager and file system built entirely in the front end" },
  ],
  links: [],
  disclosure: 'public',
}
