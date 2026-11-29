# MW-14 視覺加分項 — 交接

## 2026-11-29 19:55 MW-14 任務鏈
- 做了：設計聖經裡沒做的三組加分項（commit 見 `git log feat/MW-14`，`feat(MW-14): …` 一筆＋merge）。
  - **IRIS**：`src/engine/scene/GuideFx.tsx`（新，lazy chunk 2.3KB gz）——cruise／boost 的離子尾跡（粒子存在相機 local 空間，從兩個推進器噴）、scan（到站 2.5 秒）的掃描光錐；`Guide.tsx` 加 look：桌機 idle 時頭微微偏向游標。
  - **作品 HUD 引線**：`src/sectors/works/LeaderLine.tsx`＋`leader.ts`（純函式）——卡片朝星球那一側的邊 → 折點 → 星球邊緣的錨點，`useBodyAnchor` 每幀更新，進場時從卡片描到星球；8 顆星球都有。
  - **SVG morph**：`src/sectors/works/lockMorph.ts`（新，lazy chunk 9.7KB gz，MorphSVGPlugin 在這裡註冊）——星球鎖定環到站時「菱形 → 圓」、hover／focus 時「圓 ↔ 八角鎖定框」。
- 怎麼跑／怎麼測：
  - `npm run lint && npm test && npm run build`（79 個測試；新增 `leader.test.ts`、`guideFxMath.test.ts`）
  - `node tools/perf/checks.mjs`（15 項全過）
  - `node tools/perf/mw14.mjs`：重拍截圖與短片 → `docs/redesign/screens/mw14-*.jpg`、`mw14-desktop.mp4`（12 秒，1280×720，high tier）。要先 `cd tools/capture && npm install`。
  - 手動看：`npm run dev` → `/?tier=high#works`；捲動看尾跡、停下看光錐與引線、滑鼠移動看 IRIS 轉頭、滑到星球上看鎖定框。
  - 首屏 JS：入口 chunk 155.5KB gz（預算 160，跟改之前一樣）。
- 替使用者做的假設：
  - 分級：high＝尾跡 96 顆＋光錐；mid（含所有手機）＝尾跡 40 顆、噴量 45%、沒有光錐（照 DESIGN §4.6「mid 改成鏡頭閃光」，閃光是原本就有的 emissive）；low 不載 GuideFx；static（`prefers-reduced-motion`）本來就沒有 3D、也不畫引線與鎖定環。
  - 看游標只在 mode＝idle、滑鼠（非觸控）、tier 不是 low 時作用；幅度 gain 0.45／0.35（`guideFxMath.ts` 的 `cursorLean`），是在原本的朝向上偏一點，不是整個轉過去。
  - 「SVG morph 挑設計聖經指定的轉場」：聖經只在 §5.6（形狀互換用 MorphSVG）與 §8.3（插圖狀態切換）提到，沒有指定哪一個轉場；選了每顆星球都看得到的鎖定環。插圖的狀態切換沒做（見下）。
  - 引線在星球中心被卡片蓋住、或星球邊緣離卡片不到 12px 時不畫——手機直式目前就是這個情況（卡片蓋到星球），所以**手機上看不到引線**。
  - 截圖用 jpg（q84）而不是 png，15 張共 5MB。
- 後面的票要知道：
  - `PlanetLock` 的軌道從 `<circle>` 改成 `<path class="works-lock__orbit">`（MorphSVG 要 path）；圓的 path 字串在 `works/index.tsx` 的 `LOCK_CIRCLE` 與 `lockMorph.ts` 的 `LOCK_SHAPES.circle` 各一份，要改一起改。
  - 引線的 `<svg class="works-leader">` 是 `aria-hidden`、`pointer-events: none`，不進 tab 順序（MW-10 無障礙不用處理它）。動畫：`.works-leader__halo` 的 ping 在 `prefers-reduced-motion` 的 media query 裡已關。
  - `LeaderLine` 每 20 幀重量一次卡片的位置（只有在場的那一站）；卡片換版面不用通知它。
  - GuideFx 的粒子座標是相機 local（IRIS 跟著相機飛）；要改成世界座標的拖尾會被相機速度甩到鏡頭後面。
  - 沒動 `package.json`（`gsap/MorphSVGPlugin` 是 gsap 內建）、沒動 `engine/gsap.ts`。
- 還沒做到的驗收條件：無。（票以外、聖經 §4.6 還剩的：點 IRIS 開星圖、HUD 框線從光錐碰到的那一角開始描、插圖的 MorphSVG 狀態切換、手機的引線——寫在票的「後續」。）
