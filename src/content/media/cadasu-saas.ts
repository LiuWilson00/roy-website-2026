/**
 * CADASU SaaS（v2，內部代號 OSLO）素材清單（MW-2）。
 * 擷取腳本：tools/capture/projects/cadasu-saas.mjs（只起前端，REST／WebSocket 全部由 Playwright mock；
 * 工程圖是腳本畫的合成圖，公司、人名、供應商、價格都是虛構資料）。
 * 事實表：docs/redesign/projects/cadasu-saas/facts.md。
 */
import type { ProjectMedia } from '../schema'

export const cadasuSaasMedia: ProjectMedia = {
  slug: 'cadasu-saas',
  coverId: 'inspection-sheet',
  items: [
    {
      id: 'inspection-sheet',
      kind: 'screenshot',
      src: '/media/projects/cadasu-saas/01-inspection-sheet.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '品檢表頁：左側法蘭工程圖上每個尺寸旁標著藍色編號球標，右側表格列出各球標的圖面位置、類別、公稱尺寸、公差與數量，下方有自動辨識全圖與下載品檢表按鈕',
        en: 'Inspection sheet view: a flange drawing with numbered blue balloons beside each dimension, and a table on the right listing every balloon with its zone, type, nominal size, tolerance and quantity, plus buttons to auto-detect the whole drawing and download the sheet',
      },
      caption: {
        zh: 'AI 讀出圖上的尺寸與公差，自動編球標、產生品檢表',
        en: 'AI reads dimensions and tolerances off the drawing, numbers the balloons and builds the inspection sheet',
      },
      demoData: true,
    },
    {
      id: 'drawing-library',
      kind: 'screenshot',
      src: '/media/projects/cadasu-saas/02-drawing-library.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '工程圖管理頁：上方是關鍵字搜尋列、上傳工程圖與搜尋相似工程圖按鈕，下方以卡片牆列出工程圖縮圖、檔名、圖號與品名，底部有分頁',
        en: 'Drawing library: a keyword search bar with upload and similar-drawing search buttons, and a card wall of drawing thumbnails with file name, drawing number and part name, paginated at the bottom',
      },
      caption: {
        zh: '整間公司的工程圖集中在雲端圖庫，可用圖號、材質或一張圖來找',
        en: 'A cloud library for the whole company’s drawings, searchable by number, material or by image',
      },
      demoData: true,
    },
    {
      id: 'ai-assistant',
      kind: 'screenshot',
      src: '/media/projects/cadasu-saas/03-ai-assistant.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '智能助手對話頁：使用者請 AI 找相似工程圖並整理詢價紀錄，AI 列出三個已完成的工具步驟，再以表格回覆圖號、品名、材質、相似度與最近詢價，並附上差異重點與建議單價區間',
        en: 'AI assistant chat: the user asks for similar drawings and past inquiries; the assistant shows three completed tool steps, then replies with a table of drawing number, part name, material, similarity and latest inquiry price, followed by key differences and a suggested price range',
      },
      caption: {
        zh: '用對話操作圖庫：找相似件、查歷史詢價、估合理單價',
        en: 'Work the library by chat: find similar parts, pull past inquiries, estimate a fair price',
      },
      demoData: true,
    },
    {
      id: 'drawing-info',
      kind: 'screenshot',
      src: '/media/projects/cadasu-saas/04-drawing-info.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '工程圖詳情頁：左側是傳動主軸的工程圖與浮動工具列（廠內圖框、公英制轉換、下載），右側面板列出從圖框辨識出的檔名、圖號、品名、料號、材質、表面處理與熱處理等欄位',
        en: 'Drawing detail: a drive-shaft drawing with a floating toolbar (in-house title block, metric conversion, download) and a side panel listing fields extracted from the title block — file name, drawing number, part name, part number, material, surface and heat treatment',
      },
      caption: {
        zh: '上傳後自動讀圖框，圖號、材質、處理方式變成可搜尋的欄位',
        en: 'The title block is read on upload, turning number, material and treatments into searchable fields',
      },
      demoData: true,
    },
    {
      id: 'revision-compare',
      kind: 'screenshot',
      src: '/media/projects/cadasu-saas/05-revision-compare.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '比較圖檔視窗：同一張法蘭的兩個版次上下並排，有變動的尺寸以黃色與藍色色塊標出，右側列出五處標註差異的前後數值與 AI 總結',
        en: 'Drawing comparison dialog: two revisions of the same flange stacked, changed dimensions highlighted in yellow and blue, with a list of the five differing values and an AI summary on the right',
      },
      caption: {
        zh: '兩個版次並排，AI 標出每一處改過的尺寸',
        en: 'Two revisions side by side, with every changed dimension flagged by AI',
      },
      demoData: true,
    },
    {
      id: 'access-control',
      kind: 'screenshot',
      src: '/media/projects/cadasu-saas/06-access-control.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '設定頁的帳號管理：表格列出每位成員的角色（管理者、業務、品管、現場）與有效權限標籤，包含附件、價格、圖面可否查看或編輯，以及能否下載圖檔',
        en: 'Account management in settings: a table of members with their role (admin, sales, QC, shop floor) and effective-permission tags covering attachments, prices, drawing access and whether drawings can be downloaded',
      },
      caption: {
        zh: '依角色控管誰能看價格、看附件、下載原圖',
        en: 'Role-based control over who sees prices, attachments and original files',
      },
      demoData: true,
    },
    {
      id: 'flow-ai-search',
      kind: 'video',
      src: '/media/projects/cadasu-saas/07-flow-ai-search.mp4',
      poster: '/media/projects/cadasu-saas/07-flow-ai-search.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'browser',
      alt: {
        zh: '錄影：在智能助手輸入「找跟某圖號相似的工程圖並整理詢價紀錄」，AI 依序顯示查詢工程圖資訊、找相似圖、查詢價格紀錄三個步驟，接著逐字串流出含表格的回覆',
        en: 'Recording: typing a request for similar drawings and past inquiries into the AI assistant; it steps through reading drawing info, finding similar drawings and querying price records, then streams a reply with a table',
      },
      caption: {
        zh: '一句話問，AI 分步查圖庫與詢價紀錄再回答',
        en: 'Ask once; the assistant works through the library and price history, then answers',
      },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '主題插圖「雲端上的工程圖管線」：畫面左側一張 A3 工程圖（法蘭正視圖＋剖面、圖框在右下），從圖紙往右上方的雲朵輪廓拉出三條虛線資料流，分別經過三個等角方塊節點：①「轉檔 PDF／DWG→影像」②「YOLO 偵測尺寸標註」③「CLIP 向量＋pgvector」。圖上的尺寸文字依序亮起小框，框旁長出編號球標（①②③…），球標再沿引線匯入右側一張品檢表線稿（表頭：編號／位置／公稱尺寸／公差）。雲朵下方畫三個並排的小租戶方塊（公司 A／B／C，各自一小疊圖紙），用細線接到同一朵雲，表示多租戶。右下角一個對話泡泡線稿，裡面是一行查詢與一個三列小表格，代表 AI 助手。重點互動：資料流虛線循環流動；尺寸框與球標依 data-step 逐一亮起；滑過租戶方塊時只有該租戶的圖紙發亮。架構圖另畫：瀏覽器（React＋Konva）→ Django（REST／WebSocket／SSE）→ Redis／SQS 佇列 → 影像處理服務（轉檔、YOLO、CLIP）→ 回呼 Django → PostgreSQL＋pgvector、S3；Django 另接 LLM（OpenAI／Gemini）做標註解讀與對話 agent。',
}
