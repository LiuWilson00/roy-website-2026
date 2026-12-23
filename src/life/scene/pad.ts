/**
 * MW-31：發射平台地勤車的路線（純函式，有測試）。
 * 在起降墊（半徑 0.56）與夾臂塔（0.78 起）之間的環形車道上繞，車身整台都在甲板上；
 * 每走四分之一圈就在兩座塔之間停下來作業一會兒再開走。幾台車等距、同一個時間表，永遠不會撞在一起。
 */
import { BODY_ANCHORS } from '../../engine/galaxy'
import { smooth } from './behaviors'

const PAD = BODY_ANCHORS.launchpad
export const TUG_SCALE = 1.1
/** 車道半徑（世界單位）：0.665 × 平台半徑 */
export const TUG_LANE = PAD.radius * 0.665
/** 停靠點從正前方偏開一點（弧度）：正前方是「SCROLL」提示。離夾臂塔（45°）還有半個車身以上 */
export const TUG_PARK = -0.36
const DRIVE = 6.5
const STOP = 4

/** 第 i 台（共 n 台）在時間 t 的角度；停著的時候 moving＝0 */
export function tugAngle(t: number, i: number, n: number): { ang: number; moving: number } {
  const leg = Math.floor(t / (DRIVE + STOP))
  const e = t - leg * (DRIVE + STOP)
  const u = Math.min(1, e / DRIVE)
  return { ang: TUG_PARK + (leg + smooth(u)) * (Math.PI / 2) + (i / n) * Math.PI * 2, moving: u < 1 ? Math.sin(u * Math.PI) : 0 }
}
