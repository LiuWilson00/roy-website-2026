# MW-13 手機航跡重做 — 交接

## 2026-11-29 19:55 MW-13 任務鏈
- 做了：手機直式的經歷區重新構圖——面板改底部抽屜（上緣固定在 42svh，矮螢幕 37svh），引擎直式相機改成拉高俯視、沿航跡往前飛，目前的航標落在抽屜上方、後面兩三顆往遠處排上去；每顆航標有面向相機的定位環與跟著走的年份標籤；刻度尺按鈕本身 ≥ 44×44；手機的 trail 捲動長度不再縮成 0.7 倍。分支 `feat/MW-13`（`feat(MW-13): …` 一筆＋merge）。
- 怎麼跑／怎麼測：
  - `npm ci && npm run lint && npm run build && npm test && npm run content:check`、`node tools/perf/checks.mjs`（先 `cd tools/capture && npm install`）——全綠
  - 截圖：`node docs/features/MW-13_mobile-trail/screens.mjs <before|after> [iphone|android|small|desktop|static]` → `docs/redesign/screens/trail-<組>-b<第幾顆>-<before|after>.png`，同時印出按鈕尺寸、面板上緣、目前航標標籤的位置
  - 手動看：`npm run dev` → 手機尺寸（寬高比 < 0.8）開 `/?tier=mid#trail`
  - 前後對照頁：`docs/redesign/screens/trail-mobile-report.html`
- 替使用者做的假設：
  - 兩個方向（垂直往前飛／底部抽屜）都做了，合在一起
  - 抽屜高度固定、一次只顯示目前這筆；矮螢幕放不下時在抽屜裡捲（不是把抽屜撐高）
  - 抽屜裡拿掉「// SECTOR 02 · TRAIL」那行與引言（底部航段讀數已有區域代號），大標縮成一行
  - 手機的航跡捲動長度從 168vh 改回 240vh（每顆航標 8vh → 20vh），手機全站總長因此多 72vh
  - 年份標籤只標目前這顆與前面兩顆（再遠的擠在一起）；標籤是裝飾（aria-hidden），資訊在刻度尺與面板裡都有
  - 寬度 < 360px 的手機，8 顆 44px 的按鈕放不下，刻度尺改橫向捲（自動把目前那格捲到中間）
  - 橫放的手機（寬 < 900 但寬高比 ≥ 0.8）沿用原本版面，只把按鈕補到 44px
- 後面的票要知道：
  - **動了引擎兩個檔**：`engine/galaxy.ts`（新增 `trailPose(i, portrait)`、`TRAIL_PORTRAIT`；`buildCameraKeys` 的 trail 段改呼叫它，橫式的數值沒變）、`engine/layout.ts`（新增 `MOBILE_FULL_LENGTH = ['trail']`，`planHeights(0.7)[2]` 現在是 240）
  - 構圖有三個地方要一起調：`TRAIL_PORTRAIT`（相機）、`trail.css` 的 `--trail-drawer-top`（抽屜上緣）、`galaxy.test.ts`「手機直式的航跡構圖」的 NDC 範圍
  - 「直式」的條件三處要一致：引擎 `CameraRig`（寬高比 < 0.8）、`trail.css` 的 `(max-width: 899px) and (max-aspect-ratio: 4/5)`、`trail/Scene.tsx` 的 `portrait`
  - 年份標籤：Dom 渲染 `.trail__labels > .trail__label`，位置由 `trail/Scene.tsx` 的 `useFrame` 投影後直接寫 `style.transform／opacity`（不進 React state）；static tier 沒有
  - 手機直式下沒輪到的 `.trail__entry` 是 `display: none`（桌機仍是疊在同一格 `visibility: hidden`）
  - 桌機刻度尺沒動（視覺 30px 高、熱區外擴）
- 還沒做到的驗收條件：
  - 實體手機沒測（iOS Safari 網址列伸縮、觸控手感、幀率）；截圖是 Playwright 的 iPhone 14／Pixel 7／iPhone SE 模擬
  - IRIS 在直式固定在右上，有時會壓到遠處航標的標籤（沒處理）
