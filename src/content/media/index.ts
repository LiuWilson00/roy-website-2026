/**
 * 素材清單。擁有者：MW-2（整個 src/content/media/ 資料夾與 public/media/）。
 * 一個專案一個檔（檔名＝slug），在這裡匯出成陣列。
 */
import type { ProjectMedia } from '../schema'
import { cadasuProMedia } from './cadasu-pro'

export const media: ProjectMedia[] = [cadasuProMedia]
