/**
 * 進場動畫先建（MW-31）：SplitText／fromTo 讀樣式很貴，到站才建會掉幀。
 * 首屏忙完、字體好了、使用者沒在捲的時候，一次建一個。還沒輪到就到站的，由 useEnterTimeline 當場建。
 */
import { voyage } from './voyage'

/** 掛上後多久才開始：讓出首屏與 3D 載入 */
const START_MS = 3500
/** 兩個之間留的空檔 */
const GAP_MS = 80
/** 捲動停下多久才算閒著 */
const QUIET_MS = 250

const queue: (() => void)[] = []
let timer = 0
let fontsReady = false
let busyAt = 0
let watching = false

function schedule(ms: number) {
  if (timer || !queue.length) return
  timer = window.setTimeout(run, ms)
}

function run() {
  timer = 0
  if (!queue.length) return
  if (!fontsReady) {
    // 字體沒好就拆行，行會斷在錯的地方
    void document.fonts.ready.then(() => {
      fontsReady = true
      schedule(0)
    })
    return
  }
  if (document.hidden || voyage.state.jumping || performance.now() - busyAt < QUIET_MS) return schedule(QUIET_MS)
  const job = queue.shift()
  // Safari 沒有 requestIdleCallback
  if (window.requestIdleCallback) window.requestIdleCallback(() => job?.(), { timeout: 500 })
  else job?.()
  schedule(GAP_MS)
}

/** 排進閒置佇列；回傳取消函式（可重複呼叫） */
export function prebuild(job: () => void): () => void {
  if (!watching) {
    watching = true
    voyage.onFrame(() => {
      busyAt = performance.now()
    })
  }
  let live = true
  const guarded = () => {
    if (live) job()
  }
  queue.push(guarded)
  schedule(START_MS)
  return () => {
    live = false
    const i = queue.indexOf(guarded)
    if (i >= 0) queue.splice(i, 1)
  }
}
