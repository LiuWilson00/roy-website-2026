/**
 * 首屏以外六個區域的 DOM（origin … signal）。由 ./index.ts 用一個動態 import 載入，
 * 打包成同一個 chunk：首屏只帶 launch。
 */
export { default as belt } from './belt'
export { default as constellation } from './constellation'
export { default as origin } from './origin'
export { default as signal } from './signal'
export { default as trail } from './trail'
export { default as works } from './works'
