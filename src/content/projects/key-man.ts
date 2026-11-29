/**
 * key-man AI 打單工具（archive）。事實來源：docs/redesign/projects/key-man/facts.md。
 */
import type { Project } from '../schema'

export const keyMan: Project = {
  slug: 'key-man',
  tier: 'archive',
  order: 20,
  status: 'ready',
  title: { zh: "key-man AI 打單工具", en: "key-man: AI-driven ERP Data Entry" },
  tagline: { zh: "讓 AI 助理透過 MCP 把客戶單據打進桌面 ERP，寫入前先問人", en: "Lets AI assistants key customer orders into desktop ERPs over MCP — always asking first" },
  category: 'desktop',
  period: { start: '2026-11', end: 'present' },
  experienceId: 'cadasu',
  role: { zh: "主要開發者", en: "Lead developer" },
  responsibilities: [
    { zh: "Rust 核心、Tauri 介面、MCP 工具與流程引擎", en: "Rust core, Tauri UI, MCP tools and the flow engine" },
    { zh: "自建測試 ERP 與 21 題單據題庫、e2e 與跨平台發版", en: "A test ERP with a 21-order exam set, e2e tests and cross-platform releases" },
  ],
  stack: ['Rust', 'Tauri', 'React', 'TypeScript', 'MCP', 'Playwright'],
  metrics: [],
  highlights: [
    { zh: "前三級難度 21/21 張單通過：該存的存對、該問的停下來問", en: "All 21 test orders pass on the first three difficulty levels — saved correctly or stopped to ask" },
    { zh: "38 列訂單 36 秒打完", en: "A 38-line order keyed in 36 seconds" },
    { zh: "一鍵接上本機的 AI 助理", en: "One-click setup for the AI assistants on the machine" },
  ],
  links: [],
  disclosure: 'masked',
}
