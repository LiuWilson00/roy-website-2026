/**
 * GSAP 的唯一入口：外掛在這裡註冊一次。區域與小模組 `import { gsap, SplitText … } from '../engine/gsap'`
 * （或從 '../engine'），不要各自 registerPlugin。
 *
 * 首屏只放這三個外掛。MorphSVG／MotionPath／Flip／Draggable／ScrollTrigger 用到的區域自己 import 並 registerPlugin
 * （放在 lazy 的元件裡，不要進首屏）。MW-17：ScrollTrigger 沒有任何區域在用（捲動是 voyage.ts 自己算），
 * 拿掉省掉它載入時的 refresh／監聽。
 */
import { gsap } from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(SplitText, ScrambleTextPlugin, DrawSVGPlugin, useGSAP)

/** ScrambleText 用的字元集（HUD 風）。不要放 < > &：外掛會把 HTML 實體拆開，畫面上出現「LT;&」 */
export const SCRAMBLE_CHARS = '01/\\_-+*#='

export { gsap, SplitText, ScrambleTextPlugin, DrawSVGPlugin, useGSAP }
