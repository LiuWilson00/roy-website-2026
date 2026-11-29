/** origin 的 Dom ↔ Scene：目前展開的是第幾個核心價值（−1＝還在 About）；Scene 點衛星時發 request。 */
import { createStore } from '../trail/kit'

/** Dom 寫、Scene 讀 */
export const activeValue = createStore(-1)
/** Scene 寫（點了第幾顆衛星，附一個遞增的序號讓同一顆可以重複點）、Dom 讀 */
export const moonRequest = createStore<{ index: number; n: number } | null>(null)
