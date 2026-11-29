/**
 * 外觀（lifeStore 的 id）→ 引擎吃的顏色與節點（`GuideLook`）。純函式，有測試。MW-22，LIFE.md §4.3。
 * 引擎（Guide.tsx／GuideFx.tsx／scene/iris）不 import 清單，只讀這裡解析好的結果。
 */
import type { GuideLook, GuidePart } from '../../engine/guide'
import { DEFAULT_APPEARANCE, GLOWS, PAINTS, PARTS, PART_SLOTS } from '..'
import type { IrisAppearance, PartSlot } from '../types'

const glowColor = (id: string): string => GLOWS.find((g) => g.id === id)?.color ?? GLOWS[0].color

export const isDefaultAppearance = (a: IrisAppearance): boolean => JSON.stringify(a) === JSON.stringify(DEFAULT_APPEARANCE)

export function resolveLook(a: IrisAppearance): GuideLook {
  const paint = PAINTS.find((p) => p.id === a.paint)
  const part = (slot: PartSlot): GuidePart | null => {
    const def = PARTS.find((p) => p.slot === slot && p.id === a.parts[slot])
    return def?.node ? { node: def.node, paired: def.paired } : null
  }
  return {
    name: a.name,
    glow: glowColor(a.glow),
    // 預設的尾跡（青）＝跟著區域強調色走，這是 MW-14 原本的行為；選了別的顏色才固定
    trail: a.trail === 'rainbow' ? 'rainbow' : a.trail === DEFAULT_APPEARANCE.trail ? null : glowColor(a.trail),
    // 出廠塗裝＝不動模型原本的材質
    paint:
      !paint || paint.id === DEFAULT_APPEARANCE.paint
        ? null
        : { hull: paint.hull, nacelle: paint.nacelle, wing: paint.wing, dark: paint.dark, finish: paint.finish },
    parts: Object.fromEntries(PART_SLOTS.map((slot) => [slot, part(slot)])) as GuideLook['parts'],
  }
}

/** 機庫姿勢：預覽區的中心（NDC）與 IRIS 佔螢幕高的比例。桌機在面板左邊的空間中央，手機在上方 38svh */
export function hangarPose(width: number, height: number): { cx: number; cy: number; size: number } {
  if (width < 900) {
    return { cx: 0, cy: 1 - 2 * 0.2, size: Math.min(0.17, (0.42 * width) / height) }
  }
  const stage = width - PANEL_WIDTH - PANEL_GAP * 2
  return { cx: stage / width - 1, cy: 0.04, size: Math.min(0.26, (0.36 * stage) / height) }
}
export const PANEL_WIDTH = 420
export const PANEL_GAP = 24

/** 選了哪個槽，IRIS 轉到看得見那個零件的角度（相對 3/4 正面的 yaw，弧度） */
export const SLOT_YAW: Record<PartSlot, number> = { thruster: 2.3, antenna: 0.5, wing: -0.35, charm: 1.5 }

/** 放手後回到最近的那一圈的 rest 角度（轉了三圈不用倒轉三圈回來） */
export const nearestRest = (yaw: number, rest = 0): number => rest + Math.round((yaw - rest) / (Math.PI * 2)) * Math.PI * 2
