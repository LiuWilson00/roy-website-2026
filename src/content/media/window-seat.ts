/**
 * Window Seat（featured，MW-30）的素材清單。事實表：docs/redesign/projects/window-seat/facts.md
 * 截圖：tools/capture/projects/window-seat/capture.mjs。看板資料全部是 demo-board.mjs 的虛構資料（專案、票、PR、帳號都是假的），
 * 其他 API 一律擋掉；腳本截圖前會掃畫面文字，有真實名稱就不出圖。所以 demoData 標 true。
 */
import type { ProjectMedia } from '../schema'

export const windowSeatMedia: ProjectMedia = {
  slug: 'window-seat',
  coverId: 'board',
  items: [
    {
      id: 'board',
      kind: 'screenshot',
      src: '/media/projects/window-seat/01-board.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: 'Window Seat 工作面板：三個專案的票依階段排成預計處理、開發中、要 QA 三欄，每張卡顯示正在跑的 session、進度與 PR 狀態（示範資料）',
        en: 'Window Seat work board: tickets from three projects in planned, in-progress and QA columns, each card showing its live session, progress and PR status (demo data)',
      },
      caption: { zh: '一份看板看全部：每張票在哪一段、誰在做、PR 綠不綠', en: 'One board for everything: which leg each ticket is on, who is on it, whether the PR is green' },
      demoData: true,
    },
    {
      id: 'ticket-drawer',
      kind: 'screenshot',
      src: '/media/projects/window-seat/02-ticket-drawer.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '票的抽屜：實作 5/9、PR 跑 CI 中，下一步寫在交接裡，下面是直接做、分析、測試等開工按鈕（示範資料）',
        en: 'Ticket drawer: implementation 5/9 with CI running, the next step taken from the hand-off, and buttons to start the next leg (demo data)',
      },
      caption: { zh: '分段接棒：上一棒的交接就是下一棒的起點', en: 'A relay: one leg’s hand-off is where the next one starts' },
      demoData: true,
    },
    {
      id: 'merge-gate',
      kind: 'screenshot',
      src: '/media/projects/window-seat/03-merge-gate.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: 'PR review 中的票：bot review 已回覆、CI 全綠，等 merge 閘門；可以開本機測試或自動化 QA（示範資料）',
        en: 'A ticket in PR review: bot comments answered, CI green, waiting for the merge gate, with local and automated QA actions (demo data)',
      },
      caption: { zh: '閘門而不是信任：CI 綠、QA 寫 PASS 才合', en: 'Gates, not trust: green CI and a QA PASS before any merge' },
      demoData: true,
    },
    {
      id: 'guard',
      kind: 'screenshot',
      src: '/media/projects/window-seat/04-guard.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '記憶體保護：剩 13% 吃緊，最近的判斷是請低優先的 session 暫停，下面列出每個 session 的記憶體與最重的子程序（示範資料）',
        en: 'Memory guard: 13% free, a recent decision pausing a low-priority session, and per-session memory with the heaviest child process (demo data)',
      },
      caption: { zh: '讓機器撐得住：吃緊時先停最不急的那個', en: 'Keeping the machine alive: pause the least urgent session first' },
      demoData: true,
    },
  ],
  needsIllustration: true,
  illustrationBrief: '一排窗邊座位，每個座位上一個 agent；中間一條接棒線（spec → 審設計 → 實作 → QA → review）通到 merge 閘門。',
}
