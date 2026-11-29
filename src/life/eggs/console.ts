/**
 * 給工程師的 console 介面（MW-23，LIFE.md §5.3）：彩蛋 chunk 載入時印一次招呼，掛 `window.iris`。
 * 不印個資、金鑰、內部網址。
 */
import { EGGS, lifeStore } from '..'

declare global {
  interface Window {
    iris?: Record<string, () => unknown>
  }
}

const CYAN = 'color:#3de8ff;font-family:monospace'
const FAINT = 'color:#8b95a8;font-family:monospace'

const ASCII = String.raw`
      .-""""-.
     /  .--.  \      IRIS-01
    |  ( ◉  )  |     hello, fellow engineer.
     \  '--'  /
  ===='-....-'====
`

export interface ConsoleHooks {
  hello: () => void
  hangar: () => void
  logbook: () => void
}

let greeted = false

export function installConsole(hooks: ConsoleHooks): () => void {
  if (!greeted) {
    greeted = true
    console.info('%c   ◉ IRIS online.\n%c   看原始碼的人你好。這個網站是 React 19 + three.js + GSAP 做的。\n   試試 %ciris.help()', CYAN, FAINT, CYAN)
  }
  const api = {
    help() {
      console.info(
        '%ciris.hello()%c    打個招呼\n%ciris.hangar()%c   打開機庫\n%ciris.logbook()%c  打開航行日誌\n%ciris.status()%c   目前的外觀與進度',
        CYAN, FAINT, CYAN, FAINT, CYAN, FAINT, CYAN, FAINT,
      )
    },
    hello() {
      console.info(`%c${ASCII}`, CYAN)
      hooks.hello()
    },
    hangar() {
      hooks.hangar()
    },
    logbook() {
      hooks.logbook()
    },
    status() {
      const { appearance, progress } = lifeStore.get()
      const found = EGGS.filter((e) => progress.eggs[e.id]).length
      console.info(`%c${appearance.name}%c  paint=${appearance.paint} glow=${appearance.glow} trail=${appearance.trail}\n  parts=${JSON.stringify(appearance.parts)}\n  secrets ${found}/${EGGS.length} · residents met ${Object.keys(progress.met).length}`, CYAN, FAINT)
    },
  }
  // 回傳 undefined，console 不會多印一行 "undefined" 以外的東西
  const wrapped = Object.fromEntries(Object.entries(api).map(([k, fn]) => [k, () => void fn()]))
  window.iris = wrapped
  return () => {
    if (window.iris === wrapped) delete window.iris
  }
}
