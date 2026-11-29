/**
 * 區域註冊表：七個區域的順序＝src/content/voyage.ts 的 SECTORS。
 * **只有 MW-3 改這個檔**；MW-6／MW-7 只改各自資料夾裡的內容（OWNERSHIP.md §2）。
 */
import type { SectorModule } from '../engine'
import belt from './belt'
import constellation from './constellation'
import launch from './launch'
import origin from './origin'
import signal from './signal'
import trail from './trail'
import works from './works'

export const sectors: readonly SectorModule[] = [launch, origin, trail, constellation, works, belt, signal]
