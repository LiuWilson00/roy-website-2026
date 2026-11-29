/**
 * 引擎對外的介面（DESIGN.md §10、docs/redesign/ENGINE.md）。區域與小模組只從這裡 import。
 * 這個檔不可以（直接或間接）import three：3D 都在 ./scene（lazy chunk）。
 */
export { Voyage, type SectorModule } from './VoyageRoot'
export { voyage, scrollLock, type VoyageState, type GoToOptions } from './voyage'
export {
  ABSENT,
  SectorContext,
  sectorTitleId,
  useBodyAnchor,
  useEnterTimeline,
  useSectorId,
  useSectorProgress,
  useStation,
  useStationPresent,
  type EnterBeats,
  type EnterOptions,
} from './hooks'
export { motion, charStagger, itemStagger } from './motion'
export { useTier, useReducedMotion, tierStore, isReduced, isTouch, type Tier } from './tier'
export { guide, type GuideMode, type GuideTarget } from './guide'
export { useHashRoute, hashRoute, parseHash } from './hashRoute'
export { anchorStore, type ScreenAnchor } from './anchors'
export { BODY_ANCHORS, BEACONS, FAR_STAR, bodyAccent, type BodyAnchor } from './galaxy'
export { bodySlug, type Layout, type SectorLayout, type Station } from './layout'
export { gsap, ScrollTrigger, SplitText, useGSAP, SCRAMBLE_CHARS } from './gsap'
