/**
 * 3D 資產清單（MW-4）。引擎（src/engine/scene/Bodies.tsx）用 import.meta.glob 找這個檔，
 * 依 BodyId 取元件；沒有的 id 引擎畫自己的 placeholder。介面：docs/redesign/ENGINE.md §7。
 *
 * - shader 星球：bodies/<BodyId>.tsx（homeworld 與 9 顆作品星球）
 * - glb 天體：public/models/bodies/{launchpad,beacon,signal-station,asteroids}.glb（tools/blender/build.sh 產）
 * - `nebula` 不註冊：霧由引擎的 sprite 畫，星座由 constellation 區的 Scene 畫；只有海報圖
 * - 給區域 Scene 用的積木：lib/Moon（衛星）、lib/rocks（石塊）、lib/kit（HudRing、Atmosphere、useBodyModel…）、bodies/beacon（double）
 */
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { BodyId, BodyProps } from '../content'

export const bodies: Partial<Record<BodyId, LazyExoticComponent<ComponentType<BodyProps>>>> = {
  launchpad: lazy(() => import('./bodies/launchpad')),
  homeworld: lazy(() => import('./bodies/homeworld')),
  beacon: lazy(() => import('./bodies/beacon')),
  'planet-cadasu-pro': lazy(() => import('./bodies/planet-cadasu-pro')),
  'planet-cadasu-saas': lazy(() => import('./bodies/planet-cadasu-saas')),
  'planet-ghost': lazy(() => import('./bodies/planet-ghost')),
  'planet-ceg-community': lazy(() => import('./bodies/planet-ceg-community')),
  'planet-shangliu': lazy(() => import('./bodies/planet-shangliu')),
  'planet-laushu': lazy(() => import('./bodies/planet-laushu')),
  'planet-virsody': lazy(() => import('./bodies/planet-virsody')),
  'planet-hypelink': lazy(() => import('./bodies/planet-hypelink')),
  'planet-window-seat': lazy(() => import('./bodies/planet-window-seat')),
  'asteroid-belt': lazy(() => import('./bodies/asteroid-belt')),
  'signal-station': lazy(() => import('./bodies/signal-station')),
}

/** glb 的路徑（預載、檢查用） */
export const MODELS = {
  guide: '/models/guide/iris.glb',
  launchpad: '/models/bodies/launchpad.glb',
  beacon: '/models/bodies/beacon.glb',
  'signal-station': '/models/bodies/signal-station.glb',
  asteroids: '/models/bodies/asteroids.glb',
} as const

/**
 * 海報圖的取景：圖的半邊長對應幾個「天體半徑」。海報貼成面片／當插圖時，邊長＝2 × frame × 天體半徑，大小才會跟 3D 版一致
 * （有環的星球取景比較寬）。tools/blender/posters/render.mjs 截圖時用的就是這組數字。
 */
export const POSTER_FRAME: Record<BodyId, number> = {
  launchpad: 1.2,
  homeworld: 1.24,
  beacon: 1.12,
  nebula: 1,
  'planet-cadasu-pro': 1.78,
  'planet-cadasu-saas': 1.72,
  'planet-ghost': 1.36,
  'planet-ceg-community': 1.24,
  'planet-shangliu': 2.22,
  'planet-laushu': 1.9,
  'planet-virsody': 1.56,
  'planet-hypelink': 1.16,
  'planet-window-seat': 1.62,
  'asteroid-belt': 1.15,
  'signal-station': 1.12,
}
