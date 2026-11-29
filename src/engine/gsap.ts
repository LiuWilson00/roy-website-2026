/**
 * GSAP 的唯一入口：外掛在這裡註冊一次。區域與小模組 `import { gsap, SplitText … } from '../engine/gsap'`
 * （或從 '../engine'），不要各自 registerPlugin。
 *
 * 首屏只放這四個外掛。MorphSVG／MotionPath／Flip／Draggable 用到的區域自己 import 並 registerPlugin
 * （放在 lazy 的元件裡，不要進首屏）。
 */
import { gsap } from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, DrawSVGPlugin, useGSAP)

/** ScrambleText 用的字元集（HUD 風） */
export const SCRAMBLE_CHARS = '01<>/\\_-+*#'

export { gsap, ScrollTrigger, SplitText, ScrambleTextPlugin, DrawSVGPlugin, useGSAP }
