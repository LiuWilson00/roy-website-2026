/**
 * 內容的唯一入口。區域元件只從這裡 import，不要直接讀 projects/、media/ 或 resume.json。
 *
 * 作品不從這裡匯出（首屏 JS 預算）：
 * - 摘要（星球 HUD 卡、小行星帶；沒有 `story`、`responsibilities`、未確認的數字與完整素材清單）→ './catalog'
 * - 完整資料（lazy 的 case study、scripts、測試）→ './full'
 * - 引擎排站只用下面的 `PLANETS`
 * 改了 projects/ 或 media/ 之後跑 `npm run content:summary`（`npm run build` 會自動跑；測試會擋過期的摘要）。
 */
import planetsJson from './generated/planets.json'
import type { PlanetRef } from './summary'

export * from './schema'
export * from './voyage'
export { contact, coreValues, experience, profile, skills } from './profile'
export { site } from './site'
export type { PlanetRef } from './summary'

/** featured 專案 ↔ 星球（依 order 排）。引擎排站只需要這個，不必帶整份作品摘要 */
export const PLANETS = planetsJson as PlanetRef[]
