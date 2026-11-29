/**
 * 數位教科書編輯平台（archive）。事實來源：docs/redesign/projects/educraft/facts.md。
 */
import type { Project } from '../schema'

export const educraft: Project = {
  slug: 'educraft',
  tier: 'archive',
  order: 40,
  status: 'ready',
  title: { zh: "數位教科書編輯平台", en: "Digital Textbook Editor" },
  tagline: { zh: "老師在瀏覽器裡用畫布排課本頁面，再直接用來上課", en: "Teachers lay out textbook pages on a canvas in the browser, then teach from them" },
  category: 'web',
  period: { start: '2025-11', end: '2026-03' },
  role: { zh: "前端主要開發者", en: "Lead frontend developer" },
  responsibilities: [
    { zh: "多畫布編輯器、書櫃、單元樹、閱讀模式", en: "Multi-canvas editor, bookshelf, unit tree and reading mode" },
    { zh: "與宿主 App 的 postMessage 整合、依規格串接後端", en: "postMessage integration with the host app and spec-driven API integration" },
  ],
  stack: ['Next.js', 'React', 'TypeScript', 'Fabric.js', 'Zustand', 'Ant Design'],
  metrics: [],
  highlights: [
    { zh: "一頁切成 1–6 張畫布、9 種版型，比例一致", en: "Pages split into 1–6 canvases across 9 layouts with consistent scale" },
    { zh: "影片、聲音、網頁以 HTML 層疊在畫布上", en: "Video, audio and web embeds layered as HTML over the canvas" },
    { zh: "每張畫布各自的 Undo／Redo 與自動儲存", en: "Per-canvas undo/redo and autosave" },
  ],
  links: [],
  disclosure: 'masked',
}
