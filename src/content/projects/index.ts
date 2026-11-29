/**
 * 作品清單。擁有者：MW-5（整個 src/content/projects/ 資料夾）。
 * 一個專案一個檔，在這裡匯出成陣列；順序不重要（用 tier＋order 排）。
 */
import type { Project } from '../schema'
import { cadasuPro } from './cadasu-pro'
import { gamePlatformA } from './game-platform-a'

export const projects: Project[] = [cadasuPro, gamePlatformA]
