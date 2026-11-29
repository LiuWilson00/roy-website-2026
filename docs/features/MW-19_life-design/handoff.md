# MW-19 生態與彩蛋設計 — 交接

## 2026-11-29 22:40 MW-19 任務鏈
- 做了：本鏈的設計與共用介面（commit 見 `git log feat/MW-19`，`feat(MW-19): …` 一筆＋merge 進 `redesign`）。
  - `docs/redesign/LIFE.md`：居民（19 種：4 船＋4 生物＋11 在地）、三層景深與禁區、近景事件、3D 資產規格、IRIS 機庫、14 個彩蛋與收集冊、技術預算、tier 降級、無障礙、各票驗收重點。
  - `docs/redesign/OWNERSHIP.md` §5：MW-20～24 的路徑歸屬、共用介面由誰定義、MW-21∥MW-22 的交界。
  - `src/life/`：`types.ts`（型別、`LifeEvent`）、`catalog.ts`（居民／零件／塗裝／彩蛋清單與中英文案）、`bus.ts`（事件 bus `life`）、`store.ts`（外觀與進度，`localStorage` `life-v1`）、`LifeRoot.tsx`（DOM 的縫，已掛在 `App.tsx`）、`life.test.ts`（13 個測試）。
  - 分鏡／概念圖：https://hub-share.roy-a7c.workers.dev/s/IufRQ0U7OBeoaOv2X4Cp0A/（原始檔 `docs/redesign/life/index.html`）。
- 怎麼跑／怎麼測：
  - `npx vitest run src/life`（清單一致性、bus、store）
  - `npm run lint && npm run build && npm test && node tools/perf/checks.mjs`（checks 要先 `cd tools/capture && npm install`）
  - 入口 chunk：137.8 → 138.0 KB gz（`npm run build` 輸出的 `index-*.js` 最大那個）。現在畫面上**沒有任何變化**：`LifeRoot` 找不到 `Dom.tsx` 就什麼都不掛。
- 替使用者做的假設：（完整表在 LIFE.md §9）
  - 點 IRIS＝開機庫，取代 DESIGN §4.6 寫的「點 IRIS 開星圖」（那個一直沒做）。
  - 居民不擋內容優先於熱鬧：中近景只在天體那一側，面板側是禁區；到站 2.5 秒內不搶戲。
  - 機庫用主畫面的 IRIS 當預覽（不開第二個 canvas）；塗裝是 8 組預設配色，不給自由選色。
  - 14 個彩蛋不主動提示；唯一的主動提示是 IRIS 在 origin 說一次「點我換塗裝」。收集冊入口在找到第一個之前不顯示。
  - 沒有音效；進度只存 localStorage。
  - 票上只要求「型別先寫進 repo」，我多寫了 bus／store／清單資料與 `LifeRoot` 縫：MW-21∥MW-22 並行、MW-23 在後，這些不先存在兩邊會各寫一份。
  - 台詞與彩蛋文案（中英）是我寫的初稿，沒有給使用者看過。
- 後面的票要知道：
  - **全部**：共用的東西只從 `src/life`（`index.ts`）import；`src/life/{types,catalog,bus,store}` 不可以 import three，入口 chunk 不可以 import `src/life/index`（會把 4KB 的文案拉進首屏）。three 只能在 `src/life/scene/**`（ESLint 已放行）。
  - **MW-20**：節點／clip 名稱照 `RESIDENTS[].model` 與 `PARTS[].node` 一字不差（`life.test.ts` 會檢查 clip 以節點名稱開頭、零件節點是 `Part_<slot>_<id>`；成對的再加 `_L`／`_R`）。`PadTug` 在 `ships` pack（開場要用）。要在 `iris.py` 加 `CharmMount` 空節點並重產 `iris.glb`。`wisp`／`link-courier`／`plankton` 沒有模型（`model: null`），只要圖鑑圖。大小上限在 LIFE.md §3.1。
  - **MW-21**：放 `src/life/residents/Dom.tsx`（預設匯出，吃 `{ tier }`）就會被掛上；3D 自己在 `src/engine/scene/index.tsx` 加一行 lazy。`scene/index.tsx` 請順手用 `import.meta.glob('./{iris,eggs}/index.tsx')` 掛 MW-22／MW-23 的 3D。只發事件（`life.emit`），不記進度（那是 MW-23）。`keepOut()` 要有測試。canvas 事件從 `#root` 收：指標在面板上時居民不可以反應。
  - **MW-22**：`lifeStore.setAppearance()` 會自動擋掉鎖住的選項並發 `iris:change`；用 `isUnlocked('paint:gold')` 畫鎖。鎖住選項的提示＝`getEgg(def.unlockedBy).hint`（`'all-eggs'` 要自己寫一句）。主捲動鎖住時 `frameloop='demand'`，機庫要自己 `invalidate()`。`iris:sleep`／`iris:wake` 由你在 `Guide.tsx` 發。
  - **MW-23**：`lifeStore.findEgg(id)` 第一次回 true 並自動解鎖、發 `egg:found`；全部找齊會多給 `charm:crown`。`resident:poke` → `lifeStore.meet(kind)` 由你接。`body:knock` 由 MW-21 發。測試覆寫 `?life-hour=` 由你做；`?debug=1` 的 `window.__life = { bus, store }` 由 MW-21 掛（LIFE.md §5.1）。
  - `LifeRoot` 用 `requestIdleCallback`（最晚 4 秒）才載三個 `Dom.tsx`——寫驗收腳本時要等它，不要一進頁面就找按鈕。
  - `life.test.ts` 鎖了幾個設計規則（每顆作品星球剛好一種在地居民、每個鎖住的東西都有彩蛋解、台詞 ≤ 20 字、IRIS 台詞 ≤ 24 字、彩蛋 8–15 個）：改清單時它紅了就是違反 LIFE.md。
- 還沒做到的驗收條件：無。（分鏡是 SVG 草圖，不是 3D 渲染的概念圖。）
