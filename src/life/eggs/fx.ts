/**
 * 彩蛋回饋的共用狀態（MW-23）：DOM（eggs/Dom.tsx）寫、3D（scene/eggs）每幀讀。很小、不 import 任何東西，
 * 所以 3D 那邊 import 它不會把 DOM 的 chunk 拉進來。時間都是 performance.now() 秒。
 */
import type { BodyId, EggId } from '../types'

export const eggFx = {
  /** konami：彩虹星線開始的時間 */
  rainbowAt: -10,
  /** night-sky：深夜特別天空（極光帶＋流星 ×4）開著 */
  aurora: false,
  /** planet-knock：被敲的星球與時間、第幾下 */
  knockBody: null as BodyId | null,
  knockAt: -10,
  knockCount: 0,
  /** full-voyage：訊號站天線連發三道脈衝的開始時間 */
  voyageAt: -10,
  /** 收集冊打開時要捲到哪一格（點通知開的） */
  focusEgg: null as EggId | null,
}

export const nowSec = () => performance.now() / 1000
