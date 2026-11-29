/**
 * 成就事件 bus（LIFE.md §6.2）。居民與機庫 `life.emit()`，彩蛋 `life.on()`；兩邊不互相 import。
 * 同步派送、聽的人丟錯不影響別人。每幀都會發生的事不要走這裡（那種走 ref）。
 */
import type { LifeEvent, LifeEventOf, LifeEventType } from './types'

type Handler<T extends LifeEventType> = (event: LifeEventOf<T>) => void
type AnyHandler = (event: LifeEvent) => void

export interface LifeBus {
  emit(event: LifeEvent): void
  /** 回傳取消函式 */
  on<T extends LifeEventType>(type: T, handler: Handler<T>): () => void
  /** 聽全部（debug 面板、驗收腳本用） */
  onAny(handler: AnyHandler): () => void
}

export function createBus(): LifeBus {
  const byType = new Map<LifeEventType, Set<AnyHandler>>()
  const any = new Set<AnyHandler>()
  const call = (handler: AnyHandler, event: LifeEvent) => {
    try {
      handler(event)
    } catch (err) {
      console.warn('[life] 事件處理丟錯', event.type, err)
    }
  }
  return {
    emit(event) {
      // 複製一份：handler 裡取消訂閱不影響這一輪
      for (const h of [...(byType.get(event.type) ?? [])]) call(h, event)
      for (const h of [...any]) call(h, event)
    },
    on(type, handler) {
      const set = byType.get(type) ?? new Set<AnyHandler>()
      byType.set(type, set)
      const h = handler as AnyHandler
      set.add(h)
      return () => {
        set.delete(h)
      }
    },
    onAny(handler) {
      any.add(handler)
      return () => {
        any.delete(handler)
      }
    },
  }
}

/** 全站唯一的 bus */
export const life: LifeBus = createBus()
