/** 機庫面板的狀態（純函式，有測試）。MW-22。 */
import type { UnlockId } from '../types'

export type HangarTab = 'paint' | 'parts' | 'glow' | 'logbook'

export interface PanelState {
  tab: HangarTab
  /** 「還原預設」按了第一次，等第二次確認 */
  confirmReset: boolean
  /** 目前聚焦／hover 的鎖住選項（底下顯示解鎖提示） */
  lockedHint: UnlockId | null
  /** 看過的新解鎖選項（青色小點消失） */
  seen: readonly UnlockId[]
}

export type PanelAction =
  | { type: 'tab'; tab: HangarTab }
  | { type: 'reset:ask' }
  | { type: 'reset:cancel' }
  | { type: 'reset:done' }
  | { type: 'hint'; id: UnlockId | null }
  | { type: 'seen'; id: UnlockId }

export const initialPanel = (tab: HangarTab = 'paint', seen: readonly UnlockId[] = []): PanelState => ({
  tab,
  confirmReset: false,
  lockedHint: null,
  seen,
})

export function panelReducer(state: PanelState, action: PanelAction): PanelState {
  switch (action.type) {
    case 'tab':
      return state.tab === action.tab ? state : { ...state, tab: action.tab, lockedHint: null, confirmReset: false }
    case 'reset:ask':
      return { ...state, confirmReset: true }
    case 'reset:cancel':
    case 'reset:done':
      return state.confirmReset ? { ...state, confirmReset: false } : state
    case 'hint':
      return state.lockedHint === action.id ? state : { ...state, lockedHint: action.id }
    case 'seen':
      return state.seen.includes(action.id) ? state : { ...state, seen: [...state.seen, action.id] }
  }
}

/** radiogroup 的方向鍵：回傳下一個索引（頭尾相接）；不是方向鍵回 null */
export function nextIndex(key: string, index: number, count: number): number | null {
  if (count <= 0) return null
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}
