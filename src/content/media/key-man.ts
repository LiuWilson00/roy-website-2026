import type { ProjectMedia } from '../schema'

export const keyManMedia: ProjectMedia = {
  slug: 'key-man',
  coverId: 'wizard-hello',
  items: [
    {
      id: 'wizard-hello',
      kind: 'screenshot',
      src: '/media/projects/key-man/01-wizard-hello.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: 'key-man 的開始使用精靈歡迎頁：像素風鑰匙吉祥物與「寫進 ERP 前一定先問你」',
        en: 'key-man onboarding wizard welcome screen with a pixel-art key mascot and the promise to always ask before writing to the ERP',
      },
      demoData: true,
    },
    {
      id: 'wizard-pick-agent',
      kind: 'screenshot',
      src: '/media/projects/key-man/02-wizard-pick-agent.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '精靈自動找到這台電腦上的 AI 助理（Claude、Claude Code、Codex），一鍵接上 MCP',
        en: 'The wizard detects AI assistants on this machine (Claude, Claude Code, Codex) and connects them over MCP in one click',
      },
      demoData: true,
    },
    {
      id: 'order-entry',
      kind: 'screenshot',
      src: '/media/projects/key-man/03-order-entry.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '左邊是客戶寄來的訂購單，右邊是 key-man 把 22 列品項自動打進測試 ERP',
        en: 'A customer purchase order on the left and key-man typing its 22 line items into a test ERP on the right',
      },
      caption: {
        zh: '模擬單據＋測試 ERP，實際速度',
        en: 'Simulated document and test ERP, real speed',
      },
      demoData: true,
    },
    {
      id: 'flow-order-entry',
      kind: 'video',
      src: '/media/projects/key-man/04-flow-order-entry.mp4',
      poster: '/media/projects/key-man/04-flow-order-entry.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'desktop',
      alt: {
        zh: 'key-man 一列一列把訂單打進測試 ERP 的錄影',
        en: 'Recording of key-man entering an order into the test ERP row by row',
      },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '左邊一張客戶訂購單（表格線稿、幾列品號與數量），中間是 key-man 的像素鑰匙吉祥物與一個「確認開跑？」對話框，右邊是老式 ERP 視窗，欄位一格一格被填入（虛線資料流從單據流向 ERP 欄位）。上方一條 MCP 連線接到 AI 助理節點（Ghost／Claude）。重點脈動（magenta）放在「寫入前先問人」的確認節點；尺寸標註寫「38 列／36 秒」。',
}
