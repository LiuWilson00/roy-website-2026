/**
 * CADASU Pro 素材清單（MW-2）。
 * 擷取腳本：tools/capture/projects/cadasu-pro.mjs（只起 renderer＋mock IPC／API，畫面全是虛構資料）。
 * 事實表：docs/redesign/projects/cadasu-pro/facts.md。
 */
import type { ProjectMedia } from '../schema'

export const cadasuProMedia: ProjectMedia = {
  slug: 'cadasu-pro',
  coverId: 'chat-drawing',
  items: [
    {
      id: 'chat-drawing',
      kind: 'screenshot',
      src: '/media/projects/cadasu-pro/01-chat-drawing.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: 'CADASU Pro 主畫面：左側向 AI 助理詢問法蘭盤圖面與上次報價，回覆以表格整理圖號、材質、單價與交期，右側同步開啟該工程圖的預覽',
        en: 'CADASU Pro main view: asking the AI assistant for a flange drawing and its last quote; the reply tabulates part number, material, unit price and lead time while the engineering drawing opens in the right-hand preview',
      },
      caption: {
        zh: '用一句話找圖：AI 助理回答並附上來源，右側直接開圖',
        en: 'Find a drawing by asking: the assistant answers with sources and opens the drawing alongside',
      },
      demoData: true,
    },
    {
      id: 'drawing-library',
      kind: 'screenshot',
      src: '/media/projects/cadasu-pro/02-drawing-library.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '檔案管理頁：已索引的工程圖以縮圖牆呈現，可搜尋檔名、路徑或圖面文字，右側預覽選取的對刀座墊塊圖面',
        en: 'File library: indexed engineering drawings shown as a thumbnail wall, searchable by file name, path or text on the drawing, with the selected drawing previewed on the right',
      },
      caption: {
        zh: '本機資料夾索引後的工程圖庫，搜尋範圍包含圖面上的文字',
        en: 'The drawing library built from indexed local folders; search also covers text on the drawings',
      },
      demoData: true,
    },
    {
      id: 'quote-list',
      kind: 'screenshot',
      src: '/media/projects/cadasu-pro/03-quote-list.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '報價專案列表：每筆詢價的編號、客戶、標題、階段（新進件、評估中、報價中、等客戶、已轉訂單、失單）、預計交期與負責業務',
        en: 'Quote project list: each inquiry with its code, customer, title, stage (new, evaluating, quoting, waiting, converted, lost), due date and owner',
      },
      caption: {
        zh: '詢價到轉單的報價工作流',
        en: 'The quoting workflow from inquiry to order',
      },
      demoData: true,
    },
    {
      id: 'quote-detail',
      kind: 'screenshot',
      src: '/media/projects/cadasu-pro/04-quote-detail.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '報價專案明細：客戶、狀態、截止日、負責業務與稅率，下方品項表列出料號、品名、材質、表面處理、數量、單價與小計，可直接生成報價單或訂單',
        en: 'Quote project detail: customer, status, deadline, owner and tax rate, with a line-item table of part number, name, material, finish, quantity, unit price and subtotal, plus actions to generate a quotation or order',
      },
      caption: {
        zh: '一案一頁：品項、單價與交期，一鍵生成報價單',
        en: 'One page per case: line items, prices and due dates, with one-click quotation generation',
      },
      demoData: true,
    },
    {
      id: 'flow-find-drawing',
      kind: 'video',
      src: '/media/projects/cadasu-pro/05-flow-find-drawing.mp4',
      poster: '/media/projects/cadasu-pro/05-flow-find-drawing.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'desktop',
      alt: {
        zh: '錄影：在檔案管理輸入「法蘭」，圖庫即時篩出法蘭盤圖面，點一下在右側開啟預覽',
        en: 'Recording: typing a keyword in the file library filters the drawings instantly; one click opens the flange drawing in the side preview',
      },
      caption: {
        zh: '搜尋 → 開圖，約 9 秒',
        en: 'Search to open drawing, about 9 seconds',
      },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '主題插圖：本機資料夾 → 本機索引 → 一句話找到工程圖，回覆附來源。只畫概念，不畫內部元件。',
}
