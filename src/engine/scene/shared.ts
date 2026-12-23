/** 3D 場景內部共用的每幀狀態與小工具（只在 lazy 的 scene chunk 裡用）。 */
import { Color, Matrix3, Matrix4, Euler, Vector3 } from 'three'
import type { Tier } from '../tier'
import type { Vec3 } from '../math'
import { renderStats } from '../stats'
import { voyage } from '../voyage'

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

/** 直式時 IRIS 的高度（半個畫面高的比例）。矮螢幕的開場，職稱那行就在它底下，要再高一點（MW-31） */
export const portraitGuideY = (aspect: number, launch: boolean): number => (launch && aspect > 0.52 ? 0.79 : 0.66)

export const toVector3 = (v: Vec3, out = new Vector3()): Vector3 => out.set(v[0], v[1], v[2])

const skyMatrix4 = new Matrix4()
const skyMatrix = new Matrix3()
const skyEuler = new Euler()
/** 天球的方向：跟著航程慢慢轉，每一站背後的銀河角度都不同（背景與最遠那層星星共用） */
export function skyRotation(): Matrix3 {
  const p = voyage.state.progress
  return skyMatrix.setFromMatrix4(skyMatrix4.makeRotationFromEuler(skyEuler.set(0.25 - p * 0.5, 0.6 + p * 2.6, 0.15 + p * 0.4)))
}
