/**
 * MW-18：手機直式時，航跡線（3D 管子）在底部抽屜的範圍內淡出，不再斜穿過抽屜裡的文字。
 * 抽屜上緣（DOM，CSS px，從畫面頂端算）→ shader 用的 gl_FragCoord.y（framebuffer px，從底部算）。
 * canvas 是 position: fixed; inset: 0（engine.css 的 .voyage-canvas），所以 viewport 高＝canvas 高。
 * 回 0 表示不淡出（抽屜不在畫面上，或根本沒有抽屜）。
 */
export function drawerFadeLine(rect: { top: number; bottom: number } | null, viewportHeight: number, dpr: number): number {
  if (!rect || rect.top >= viewportHeight || rect.bottom <= 0) return 0
  return Math.max(0, viewportHeight - rect.top) * dpr
}
