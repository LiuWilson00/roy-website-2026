/**
 * IRIS 不插進天體裡（MW-31）：IRIS 住在相機前方固定深度，小顆的星球（CADASU SaaS）鏡頭停得近，球面剛好在那個深度。
 * 把 IRIS 沿著「相機 → IRIS」的視線往鏡頭拉近、大小同比例縮小——畫面上的位置與大小不變，只是不再相交。
 */
import type { BodyId } from '../../content/schema'
import { BODY_ANCHORS } from '../galaxy'

type P3 = { x: number; y: number; z: number }

/** 本體外面還有東西的要多讓一點：CADASU SaaS 的刻度環（其他天體夠遠，環碰不到 IRIS） */
const SHELL: Partial<Record<BodyId, number>> = { 'planet-cadasu-saas': 1.65 }

/** 氣體、空的、平的、很小的不算。環帶行星的環很薄、離本體遠，只算本體 */
const HOLLOW: readonly BodyId[] = ['nebula', 'asteroid-belt', 'beacon', 'launchpad']
export const GUIDE_SOLIDS = (Object.keys(BODY_ANCHORS) as BodyId[])
  .filter((id) => !HOLLOW.includes(id))
  .map((id) => ({ id, x: BODY_ANCHORS[id].pos[0], y: BODY_ANCHORS[id].pos[1], z: BODY_ANCHORS[id].pos[2], r: BODY_ANCHORS[id].radius * (SHELL[id] ?? 1.06) }))

/**
 * 回傳 0…1 的倍率 f：放在 cam ＋ f ×（at − cam）、大小也乘 f，半徑 reach × f 的 IRIS 就不會碰到任何天體。
 */
export function guideClearance(cam: P3, at: P3, reach: number): number {
  const px = at.x - cam.x
  const py = at.y - cam.y
  const pz = at.z - cam.z
  const pp = px * px + py * py + pz * pz
  let f = 1
  for (const s of GUIDE_SOLIDS) {
    const cx = s.x - cam.x
    const cy = s.y - cam.y
    const cz = s.z - cam.z
    const cc = cx * cx + cy * cy + cz * cz
    // 太遠碰不到，或相機已經在裡面
    if (cc > (Math.sqrt(pp) + reach + s.r) ** 2 || cc <= s.r * s.r) continue
    // |f·p − c| ＝ r ＋ reach·f 的較近那個解
    const a = pp - reach * reach
    const b = px * cx + py * cy + pz * cz + s.r * reach
    const disc = b * b - a * (cc - s.r * s.r)
    if (a <= 0 || b <= 0 || disc <= 0) continue
    f = Math.min(f, (b - Math.sqrt(disc)) / a)
  }
  return Math.max(0.25, f)
}
