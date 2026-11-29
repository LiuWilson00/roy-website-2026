# MW-17 手機 TBT — 交接

## 2026-11-29 20:45 MW-17 任務鏈
- 做了：useEnterTimeline 改成 timeline 第一次到站才建（不在場的區域不在首屏建 SplitText／fromTo）；首屏拿掉 GSAP ScrollTrigger（沒有人在用）。手機 TBT 922 → 180–324 ms、效能 77 → 91–96。commit 見 feat/MW-17。
- 怎麼跑／怎麼測：`npm run build && node tools/perf/lighthouse.mjs`（多跑幾次）；`node tools/perf/checks.mjs`；`node tools/perf/a11y.mjs`；`npm test`。
- 替使用者做的假設：
  - 票名寫「入口 JS 執行時間壓到 0.4s」，這次當成「TBT 壓到 0.4s 以下」來做（票的標題開頭是手機 TBT）；入口 scripting 本身約 0.9s，沒到 0.4s。
  - 手機 3D 載入時機（900ms）沒動：改成第一次互動才載會讓 Hero 先沒 3D。
- 後面的票要知道：
  - useEnterTimeline 的 `build` 只在第一次進場才跑：不要在 build 裡做「掛上就要生效」的事（綁事件、設初始狀態給別人讀）。
  - 引擎不再匯出 `ScrollTrigger`；要用就在 lazy 元件自己 `import { ScrollTrigger } from 'gsap/ScrollTrigger'`＋registerPlugin，並接 Lenis 的 scroll。
  - 不在場的區域在第一次到站前，標題還沒被 SplitText 拆開（h2 裡是原始文字）。
- 還沒做到的驗收條件：入口 scripting 0.4s（若票是指這個）——見報告「沒做」。
