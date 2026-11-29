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
    '主題插圖（藍圖線稿，強調色 #3DE8FF）：畫面中央是一張被「讀懂」的工程圖——法蘭盤的正視圖（外圓、內孔、6 個螺栓孔與節圓中心線）加一個剖面圖，尺寸標註線（Ø125、Ø45 H7、PCD 90）用琥珀色，逐一被掃描線點亮。左側畫一個本機資料夾樹（D:\\工程資料 → 圖面／報價單／標準書），虛線資料流進入中間等角 30° 的方塊「sidecar（本機索引）」，方塊內標 OCR／分類／向量；再一條虛線往上接到雲朵外框的「cloud-api（LLM 代理）」，強調金鑰只在雲端、檔案留在本機（可在本機方塊旁畫一個鎖）。右側是對話氣泡：使用者一句話「找法蘭盤最新圖面與上次報價」→ AI 回覆卡，卡上有一張小表格與一枚指向工程圖的引線標籤（來源）。重點互動（可用 --c-magenta 一處）：回覆卡上的「來源」引線連回工程圖上被框起來的尺寸。不要畫真實商標與任何公司名。',
}
