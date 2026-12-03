/**
 * 作品清單。擁有者：MW-5（整個 src/content/projects/ 資料夾）。
 * 一個專案一個檔，在這裡匯出成陣列；順序不重要（用 tier＋order 排）。
 * 文案依據：docs/redesign/projects/<slug>/facts.md；寫法原則：docs/redesign/content-strategy.md。
 * 海運專案（maritime）還沒有事實，先不建（素材清單在 media/，check 會出一則 warn）。
 */
import type { Project } from '../schema'
// 暫時隱藏（2026-12-03）：CADASU Pro、CADASU 雲端版、Ghost Desktop（Agar）三個作品先不上站。
// 檔案保留；要還原就把下面三行 import 和陣列裡三個名字的註解拿掉，並同步還原 media/index.ts 與
// scripts/generate-resume.ts 的 highlightPortfolio，再跑 npm run content:summary。
// 經歷（profile 的 experienceId 'cadasu'）不受影響。
// import { cadasuPro } from './cadasu-pro'
// import { cadasuSaas } from './cadasu-saas'
// import { ghost } from './ghost'
import { cegCommunity } from './ceg-community'
import { shangliu } from './shangliu'
import { hypelink } from './hypelink'
import { moonhalf } from './moonhalf'
import { keyMan } from './key-man'
import { laushu } from './laushu'
import { educraft } from './educraft'
import { bocchiRock } from './bocchi-rock'
import { hanaline } from './hanaline'
import { tianwei } from './tianwei'
import { better2025 } from './better2025'
import { lonelyIsland } from './lonely-island'
import { virsody } from './virsody'
import { mangachat } from './mangachat'
import { authme } from './authme'
import { icybox } from './icybox'
import { customsForms } from './customs-forms'
import { hr } from './hr'
import { gamePlatformA } from './game-platform-a'
import { gameCenter } from './game-center'
import { cryptoExchange } from './crypto-exchange'
import { sportsDataPlatform } from './sports-data-platform'
import { realtimeChat } from './realtime-chat'
import { adminConsole } from './admin-console'

/** 暫時隱藏、不上站的作品（檔案還在這個資料夾） */
export const HIDDEN_PROJECT_SLUGS: readonly string[] = ['cadasu-pro', 'cadasu-saas', 'ghost']

export const projects: Project[] = [
  // cadasuPro, cadasuSaas, ghost —— 暫時隱藏，見上方註解
  cegCommunity,
  shangliu,
  hypelink,
  moonhalf,
  keyMan,
  laushu,
  educraft,
  bocchiRock,
  hanaline,
  tianwei,
  better2025,
  lonelyIsland,
  virsody,
  mangachat,
  authme,
  icybox,
  customsForms,
  hr,
  gamePlatformA,
  gameCenter,
  cryptoExchange,
  sportsDataPlatform,
  realtimeChat,
  adminConsole,
]
