/**
 * 素材清單。擁有者：MW-2（整個 src/content/media/ 資料夾與 public/media/）。
 * 一個專案一個檔（檔名＝slug），在這裡匯出成陣列。前六個是 featured 候選（順序同 DESIGN.md §4.4），其餘照 slug 排。
 * 事實表：docs/redesign/projects/<slug>/facts.md；擷取腳本：tools/capture/projects/。
 */
import type { ProjectMedia } from '../schema'
// 暫時隱藏（2026-12-03）：跟 projects/index.ts 一起拿掉 cadasu-pro、cadasu-saas、ghost 的素材清單（檔案與 public/media 保留）。
// import { cadasuProMedia } from './cadasu-pro'
// import { cadasuSaasMedia } from './cadasu-saas'
// import { ghostMedia } from './ghost'
import { cegCommunityMedia } from './ceg-community'
import { shangliuMedia } from './shangliu'
import { hypelinkMedia } from './hypelink'
import { adminConsoleMedia } from './admin-console'
import { authmeMedia } from './authme'
import { better2025Media } from './better2025'
import { bocchiRockMedia } from './bocchi-rock'
import { cryptoExchangeMedia } from './crypto-exchange'
import { educraftMedia } from './educraft'
import { gameCenterMedia } from './game-center'
import { gamePlatformAMedia } from './game-platform-a'
import { hanalineMedia } from './hanaline'
import { hrMedia } from './hr'
import { icyboxMedia } from './icybox'
import { keyManMedia } from './key-man'
import { laushuMedia } from './laushu'
import { lonelyIslandMedia } from './lonely-island'
import { mangachatMedia } from './mangachat'
import { maritimeMedia } from './maritime'
import { moonhalfMedia } from './moonhalf'
import { realtimeChatMedia } from './realtime-chat'
import { sportsDataPlatformMedia } from './sports-data-platform'
import { tianweiMedia } from './tianwei'
import { virsodyMedia } from './virsody'
import { customsFormsMedia } from './customs-forms'

export const media: ProjectMedia[] = [
  // cadasuProMedia, cadasuSaasMedia, ghostMedia —— 暫時隱藏
  cegCommunityMedia,
  shangliuMedia,
  hypelinkMedia,
  adminConsoleMedia,
  authmeMedia,
  better2025Media,
  bocchiRockMedia,
  cryptoExchangeMedia,
  educraftMedia,
  gameCenterMedia,
  gamePlatformAMedia,
  hanalineMedia,
  hrMedia,
  icyboxMedia,
  keyManMedia,
  laushuMedia,
  lonelyIslandMedia,
  mangachatMedia,
  maritimeMedia,
  moonhalfMedia,
  realtimeChatMedia,
  sportsDataPlatformMedia,
  tianweiMedia,
  virsodyMedia,
  customsFormsMedia,
]
