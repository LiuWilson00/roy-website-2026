/**
 * Ghost Desktop／Agar 素材清單（MW-2）。
 * 擷取腳本：tools/capture/projects/ghost.mjs
 *   - Ghost 介面：只起 Agar 的 renderer，用 repo 內建的 dev-mock（假資料的 IPC 替身），沒有登入、沒有模型呼叫。
 *   - 加工分析（shifu）：本機後端＋repo 內的範例零件，不用模型金鑰。
 * 事實表：docs/redesign/projects/ghost/facts.md。
 */
import type { ProjectMedia } from '../schema'

export const ghostMedia: ProjectMedia = {
  slug: 'ghost',
  coverId: 'panel-chat',
  items: [
    {
      id: 'panel-chat',
      kind: 'screenshot',
      src: '/media/projects/ghost/01-panel-chat.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: 'Ghost 對話面板：使用者請小鬼擬報價回信，回覆附上草稿與找到的合約兩張成果卡，下方一件背景工作進度 40%；上方是等使用者回答的提問，右側列出進行中的工作與做好的東西',
        en: 'Ghost chat panel: the user asks for a quote reply; the answer carries a draft and a set of found contracts as result cards, with a background task at 40% below; pending questions sit on top, and running tasks and finished results are listed on the right',
      },
      caption: {
        zh: '交代一句話，草稿、檔案與背景工作都回到同一個面板',
        en: 'One request in, and the draft, files and background work all land in the same panel',
      },
      demoData: true,
    },
    {
      id: 'desk-ghost',
      kind: 'screenshot',
      src: '/media/projects/ghost/02-desk-ghost.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '桌面角落的小鬼：滑過去時在旁邊展開會議錄音中、報價單工作進度 40%、剛完成的回覆與成果卡，以及一個輸入框',
        en: 'The ghost in the corner of the desktop: on hover it unfolds a meeting recording in progress, a quote task at 40%, the latest reply with its result cards, and an input box',
      },
      caption: {
        zh: '常駐桌面角落，滑過就能交代事情（深色桌布是擷取時墊的，產品本身是透明視窗）',
        en: 'It lives in the corner of the desktop; hover to hand it work (the dark backdrop was added for capture, the product is a transparent window)',
      },
      demoData: true,
    },
    {
      id: 'result-draft',
      kind: 'screenshot',
      src: '/media/projects/ghost/03-result-draft.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '成果並排檢視：左邊是對話，右邊打開「回覆王經理的草稿」，內含品項、數量、單價、小計的報價表，可編輯、複製、匯出或引用回對話',
        en: 'Result side by side: the conversation on the left, the reply draft open on the right with a quote table of items, quantities, unit prices and subtotals, ready to edit, copy, export or quote back into the chat',
      },
      caption: {
        zh: '成果是可編輯的文件，不是一段聊天文字',
        en: 'Results are editable documents, not a blob of chat text',
      },
      demoData: true,
    },
    {
      id: 'toolbox',
      kind: 'screenshot',
      src: '/media/projects/ghost/04-toolbox.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '應用程式頁：十張功能卡，包含 CAD 轉 PDF、加工分析、品檢表、圖面比對、會議記錄、報價單、鈑金展開、自動打單、文件蓋章與一個外部 agent app',
        en: 'Apps page: ten capability cards including CAD to PDF, machining analysis, inspection sheet, drawing compare, meeting notes, quote sheet, sheet-metal unfold, auto entry, document stamping and an external agent app',
      },
      caption: {
        zh: '專業能力以獨立的 add-on（Culture）安裝與更新（清單為示意資料）',
        en: 'Specialist skills are installed and updated as separate add-ons, called Cultures (the list shown is sample data)',
      },
      demoData: true,
    },
    {
      id: 'settings-permissions',
      kind: 'screenshot',
      src: '/media/projects/ghost/05-settings-permissions.webp',
      width: 1920,
      height: 1200,
      frame: 'desktop',
      alt: {
        zh: '設定的權限與網路頁：螢幕錄製、輔助使用、麥克風三項系統權限的狀態，「完全允許」開關關著（每件要同意的事都先問），以及只套用在小鬼瀏覽器的網站代理',
        en: 'Permissions and network settings: the state of screen recording, accessibility and microphone permissions, the "allow everything" switch turned off (it asks before each action that needs consent), and a site proxy that applies only to the ghost browser',
      },
      caption: {
        zh: '代理能做什麼由使用者決定：預設每件會改東西的事都先問',
        en: 'The user decides what the agent may do: by default it asks before anything that changes things',
      },
      demoData: true,
    },
    {
      id: 'machining-toolpath',
      kind: 'screenshot',
      src: '/media/projects/ghost/06-machining-toolpath.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '加工分析的刀路模擬：虎鉗夾著一塊蓋板零件的 3D 畫面，左側 CAM 瀏覽器列出第 1 次夾持的面銑、開粗、精修、中心鑽、鑽孔五道工序與各自時間',
        en: 'Toolpath simulation in the machining analysis app: a 3D view of a cover plate held in a vise, with the CAM browser on the left listing the five operations of the first setup (facing, roughing, finishing, spot drilling, drilling) and their times',
      },
      caption: {
        zh: 'Ghost 的 app「加工分析」：丟一個 STEP 檔，排做法、算刀路、模擬、估成本（範例零件）',
        en: 'Machining analysis, an app for Ghost: drop in a STEP file to plan operations, compute toolpaths, simulate and estimate cost (sample part)',
      },
      demoData: true,
    },
    {
      id: 'flow-hover',
      kind: 'video',
      src: '/media/projects/ghost/07-flow-hover.mp4',
      poster: '/media/projects/ghost/07-flow-hover.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'desktop',
      alt: {
        zh: '錄影：游標滑到桌面角落的小鬼，進行中的工作、回覆與輸入框在旁邊展開，移開後收回只剩小鬼',
        en: 'Video: the cursor moves onto the ghost in the corner of the desktop; running tasks, the latest reply and the input box unfold beside it, then fold away when the cursor leaves',
      },
      caption: {
        zh: '滑過展開、移開收起，不佔工作畫面',
        en: 'Unfolds on hover, folds away after, never in the way of your work',
      },
      demoData: true,
    },
    {
      id: 'flow-toolpath',
      kind: 'video',
      src: '/media/projects/ghost/08-flow-toolpath.mp4',
      poster: '/media/projects/ghost/08-flow-toolpath.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'browser',
      alt: {
        zh: '錄影：在加工分析按下播放，刀具依序面銑與開粗，零件從胚料被切出口袋形狀，下方時間軸跟著前進',
        en: 'Video: pressing play in the machining analysis app; the tool faces and roughs the stock, the pocket takes shape in the part, and the timeline below advances',
      },
      caption: {
        zh: '刀路切削模擬，全部在本機算',
        en: 'Cutting simulation of the computed toolpaths, all done locally',
      },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '主題插圖「桌面上的半透明助手」：畫面是一張等角 30° 的桌面（螢幕外框＋兩三個只畫輪廓的應用程式視窗：一封 email、一張工程圖、一個資料夾），右下角浮著圓頂、波浪下擺的小鬼（線稿，臉是像素方格拼成的眼睛與微笑，用強調色 #C9B8FF，身體 8% 淡填表示半透明）。step 3：小鬼旁往上疊三張圓角卡片（由下到上：輸入框、帶進度條的工作卡、帶文件圖示的成果卡）。step 4：引線標籤 HOVER TO ASK、BACKGROUND TASK 40%、RESULT。step 5：虛線資料流從工程圖視窗流進小鬼，再從小鬼流出到成果卡，進度條脈動；重點一處洋紅放在成果卡的拖出箭頭（成果可以直接拖進 email）。' +
    '架構圖（另一張）：四個等角方塊由左到右——Interface（桌面殼與畫面）、Agent（工作迴圈）、Petri（培養皿，裡面三個小方塊是各自獨立的 Culture add-on，其中一個標 native、一個標 node）、Gateway（雲端：帳號、模型轉接、雲端工作）；Culture 與 Petri 之間用虛線標 MCP stdio，Agent 到 Gateway 的虛線標 model，Gateway 外側畫一朵雲。尺寸標註用琥珀色寫「sandbox」「signed package」。',
}
