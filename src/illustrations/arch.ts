/**
 * 架構圖的資料格式與連線幾何（純函式，有測試）。不 import React。
 */
import type { Localized } from '../content/schema'

export interface ArchNode {
  id: string
  x: number
  y: number
  w: number
  h: number
  label: Localized | string
  sub?: Localized | string
  /** mine＝我負責（強調色＋淡填）；grey＝別人做的 */
  tone?: 'mine' | 'normal' | 'grey'
  shape?: 'box' | 'cloud'
}

export interface ArchEdge {
  from: string
  to: string
  label?: Localized | string
  /** 資料流：虛線循環流動 */
  flow?: boolean
  tone?: 'grey'
}

export interface ArchGroup {
  x: number
  y: number
  w: number
  h: number
  label: Localized | string
}

export interface ArchSpec {
  nodes: ArchNode[]
  edges: ArchEdge[]
  groups?: ArchGroup[]
}

export const node = (
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  label: Localized | string,
  sub?: Localized | string,
  tone?: ArchNode['tone'],
  shape?: ArchNode['shape'],
): ArchNode => ({ id, x, y, w, h, label, sub, tone, shape })

export interface EdgeGeometry {
  d: string
  /** 標籤位置（線的中點） */
  mx: number
  my: number
  vertical: boolean
  /** 箭頭尖端與角度（度） */
  ax: number
  ay: number
  angle: number
}

const overlap = (a0: number, a1: number, b0: number, b1: number): [number, number] | null => {
  const lo = Math.max(a0, b0)
  const hi = Math.min(a1, b1)
  return hi - lo > 8 ? [lo, hi] : null
}

/** 從中心朝目標射出去，跟自己的矩形邊界的交點 */
const clip = (n: ArchNode, tx: number, ty: number): [number, number] => {
  const cx = n.x + n.w / 2
  const cy = n.y + n.h / 2
  const dx = tx - cx
  const dy = ty - cy
  if (dx === 0 && dy === 0) return [cx, cy]
  const k = Math.min(dx === 0 ? Infinity : n.w / 2 / Math.abs(dx), dy === 0 ? Infinity : n.h / 2 / Math.abs(dy))
  return [cx + dx * k, cy + dy * k]
}

/**
 * 兩個方塊之間的連線：x 範圍有重疊就畫垂直線、y 範圍有重疊就畫水平線（都在重疊處的中點），
 * 都沒有就中心對中心、裁到邊界。
 */
export function edgePath(from: ArchNode, to: ArchNode): EdgeGeometry {
  const xs = overlap(from.x, from.x + from.w, to.x, to.x + to.w)
  const ys = overlap(from.y, from.y + from.h, to.y, to.y + to.h)
  let x1: number, y1: number, x2: number, y2: number
  if (xs && !ys) {
    x1 = x2 = (xs[0] + xs[1]) / 2
    const down = to.y >= from.y
    y1 = down ? from.y + from.h : from.y
    y2 = down ? to.y : to.y + to.h
  } else if (ys && !xs) {
    y1 = y2 = (ys[0] + ys[1]) / 2
    const right = to.x >= from.x
    x1 = right ? from.x + from.w : from.x
    x2 = right ? to.x : to.x + to.w
  } else {
    ;[x1, y1] = clip(from, to.x + to.w / 2, to.y + to.h / 2)
    ;[x2, y2] = clip(to, from.x + from.w / 2, from.y + from.h / 2)
  }
  const r = (v: number) => Math.round(v * 10) / 10
  return {
    d: `M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}`,
    mx: r((x1 + x2) / 2),
    my: r((y1 + y2) / 2),
    vertical: Math.abs(x2 - x1) < Math.abs(y2 - y1),
    ax: r(x2),
    ay: r(y2),
    angle: r((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI),
  }
}

/** 檢查 spec：id 唯一、連線兩端存在、方塊在畫面內且互不重疊 */
export function validateArch(spec: ArchSpec, width = 1600, height = 1000): string[] {
  const issues: string[] = []
  const ids = new Set<string>()
  for (const n of spec.nodes) {
    if (ids.has(n.id)) issues.push(`node ${n.id} 重複`)
    ids.add(n.id)
    if (n.x < 0 || n.y < 0 || n.x + n.w > width || n.y + n.h > height - 80) issues.push(`node ${n.id} 超出畫面`)
  }
  for (let i = 0; i < spec.nodes.length; i++) {
    for (let j = i + 1; j < spec.nodes.length; j++) {
      const a = spec.nodes[i]
      const b = spec.nodes[j]
      if (overlap(a.x, a.x + a.w, b.x, b.x + b.w) && overlap(a.y, a.y + a.h, b.y, b.y + b.h)) issues.push(`node ${a.id} 與 ${b.id} 重疊`)
    }
  }
  for (const e of spec.edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) issues.push(`edge ${e.from}→${e.to} 找不到端點`)
  }
  return issues
}
