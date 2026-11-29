/** 3D 場景內部共用的每幀狀態與小工具（只在 lazy 的 scene chunk 裡用）。 */
import { Color, Vector3 } from 'three'
import type { Tier } from '../tier'
import type { Vec3 } from '../math'
import { renderStats } from '../stats'

export type GlTier = Exclude<Tier, 'static'>

export const VOID_COLOR = '#04050a'
export const DPR_MAX: Record<GlTier, number> = { high: 2, mid: 1.5, low: 1 }
export const STAR_COUNT: Record<GlTier, number> = { high: 7000, mid: 3500, low: 1400 }
export const ASTEROID_COUNT: Record<GlTier, number> = { high: 400, mid: 150, low: 0 }
export const BASE_FOV = 50
export const WARP_FOV = 85

/** 每幀由 CameraRig／Backdrop 更新，其他元件讀 */
export const rig = {
  /** 目前的強調色（平滑過） */
  accent: new Color('#3de8ff'),
  /** debug 面板讀的數字 */
  stats: renderStats,
}

export const toVector3 = (v: Vec3, out = new Vector3()): Vector3 => out.set(v[0], v[1], v[2])
