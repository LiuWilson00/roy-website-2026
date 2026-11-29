/** trail 的 Dom → Scene：目前在第幾個航標（−1＝不在這一區）。 */
import { createStore } from './kit'

export const activeBeacon = createStore(-1)
