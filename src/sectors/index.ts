/**
 * 區域註冊表：七個區域的順序＝src/content/voyage.ts 的 SECTORS。
 *
 * 首屏 JS 預算（DESIGN.md §9.4）：只有 launch 的 DOM 跟入口 chunk 一起載；其餘六區的 DOM 在
 * ./rest（一個 lazy chunk，main.tsx 在首屏畫完後就預載）。每區的捲動長度是引擎排的，
 * 內容晚一點掛上不會跳版。3D 佈景（Scene）本來就是各自 lazy。
 */
import { lazy, type ComponentType } from 'react'
import type { SectorModule } from '../engine'
import launch from './launch'

type Rest = typeof import('./rest')

/** 預載其餘區域（重複呼叫只會載一次） */
export const preloadSectors = (): Promise<Rest> => import('./rest')

const dom = (id: keyof Rest): ComponentType => lazy(() => preloadSectors().then((m) => ({ default: m[id].Dom })))

export const sectors: readonly SectorModule[] = [
  launch,
  { id: 'origin', Dom: dom('origin'), Scene: lazy(() => import('./origin/Scene')) },
  { id: 'trail', Dom: dom('trail'), Scene: lazy(() => import('./trail/Scene')) },
  { id: 'constellation', Dom: dom('constellation') },
  { id: 'works', Dom: dom('works') },
  { id: 'belt', Dom: dom('belt') },
  { id: 'signal', Dom: dom('signal'), Scene: lazy(() => import('./signal/Scene')) },
]
