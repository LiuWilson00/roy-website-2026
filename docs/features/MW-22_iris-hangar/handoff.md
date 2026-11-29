# MW-22 IRIS 機庫 — 交接

截圖與短片報告：見本檔最後一行的分享連結（原始檔 `docs/redesign/screens/life-hangar-report.html`）。

## 2026-11-29 23:35 MW-22 任務鏈
- 做了：點 IRIS 開機庫（塗裝 8、零件 4 槽×4、發光色 6、尾跡 7、命名），用主畫面的 IRIS 即時預覽，存 `localStorage`（`life-v1`），整趟航程套用（含尾跡與推進器顏色、HUD 泡泡的名字），有「還原預設」、鎖住的選項與解鎖提示。commit：`feat(MW-22): …` 一筆（`git log feat/MW-22`）。
  - DOM：`src/life/hangar/`——`Dom.tsx`（IRIS 按鈕、快捷鍵 H、存檔→引擎、睡／醒事件、origin 的一句提示）、`Panel.tsx`（對話框，打開才載）、`Schematic.tsx`（static 的線稿預覽）、`look.ts`／`reducer.ts`（純函式）、`strings.ts`、`hangar.css`。
  - 3D：`src/life/scene/iris/IrisLook.tsx`（塗裝改材質、零件換裝）、`math.ts`（純函式）。
  - 引擎：`src/engine/guide.ts` 多了 `guide.state.look`／`guide.state.hangar`、`guide.setLook()`／`setHangar()`；`Guide.tsx`（機庫姿勢、暗幕、發光色讀外觀、照材質名稱找發光件、lazy 掛 `IrisLook`）；`GuideFx.tsx`（尾跡顏色、彩虹）；`src/ui/Hud.tsx`（泡泡的名字）。
  - 驗收工具：`tools/perf/a11y.mjs` 加 6 項機庫檢查（桌機＋手機）；新的 `tools/perf/hangar.mjs`（三種 tier 的截圖＋存檔冒煙）。
- 怎麼跑／怎麼測：
  - `npm run dev` → 點右下角的 IRIS（或按 `H`、或 Tab 到最後一顆按鈕按 Enter）。`?tier=static` 看線稿版；`?debug=1` 時 console 可以 `__life.store.findEgg('konami')` 解鎖東西、`__hangar.open('parts')`。
  - `npx vitest run src/life/hangar`（15 個：外觀→材質參數、姿勢、reducer）；整包 `npm run lint && npm run build && npx vitest run --maxWorkers=2`（125 全過）。
  - `npm run build && node tools/perf/a11y.mjs`（26/26）、`node tools/perf/checks.mjs`（全過）、`node tools/perf/hangar.mjs`（重拍 `docs/redesign/screens/life-hangar-*`；短片是 webm，要進 repo 用 ffmpeg 轉 mp4）。
  - 入口 chunk 138.0 → 138.28 KB gz（`guide.ts` 多的狀態；上限 +0.5）。`Panel` 5.7 KB、`IrisLook` 2.5 KB、`hangar/Dom` 12.4 KB gz（**含**共用的 life catalog／store 約 11 KB——MW-21／23 的 Dom 也 import 之後 Vite 會把它拆成共享 chunk）、CSS 2.0 KB。
- 替使用者做的假設：
  - **尾跡／推進器的「青」（預設）＝跟著區域強調色**，也就是 MW-14 原本的樣子；選了別的顏色才固定成那個顏色。這樣沒進過機庫的人看到的畫面跟之前完全一樣。
  - 機庫開著時**內容面板、航段讀數淡出**（`html.is-hangar`）：預覽用的是主畫面 canvas 上的 IRIS，DOM 面板會蓋住它。暗幕是 3D 裡一片在 IRIS 後面的暗色面片（不透明度 0.68，設計寫 35%，太淡看不出差別）。
  - 轉盤的線框與角度讀數是 DOM（SVG）畫的，不在 3D 裡。拖曳放手後回到「最近一圈」的 3/4 正面（轉三圈不會倒轉三圈回來）；沒有做真的慣性。
  - 換塗裝用 0.4 秒顏色內插（設計允許的替代做法），沒做掃描線。換零件：新零件從 0.6 彈到 1＋發光件閃一下；舊零件直接消失、沒有 `ClickSpark`。
  - 點預覽區（沒有拖動）＝點面板外＝關閉，照設計。
  - 外觀的 3D chunk（`IrisLook`）與 `iris-parts.glb`：外觀不是原廠或開過機庫才載。存檔的外觀要等 `LifeRoot` 閒置載入 `hangar/Dom` 後才套上，所以重新整理後前 1–4 秒 IRIS 是原廠樣子再變過去。
  - 鎖住的選項的提示用彩蛋的 `hint`；`all-eggs`（船長冠）用自己的一句「把這片宇宙的祕密全部找齊。」
  - 「新解鎖」的青色小點記在 `localStorage` 的 `life-hangar-seen`（聚焦或 hover 過就算看過）。
  - 關閉沒有另外的退場動畫（面板直接消失、IRIS 飛回原位）。
- 後面的票要知道：
  - **MW-21**：你的 `src/life/scene/index.tsx` **不用**掛 `./iris/index.tsx`——IRIS 的外觀是 `Guide.tsx` 自己 lazy 掛 `src/life/scene/iris/IrisLook.tsx`（它要拿 `Guide` 裡的模型 ref），我沒有放 `iris/index.tsx`。機庫開著會發 `hangar:open`／`hangar:close`，`voyage.state.locked` 也是 true，`<html>` 有 `is-hangar`；居民請照 LIFE §2.5 淡出。機庫開著時 `Guide.tsx` 每幀 `invalidate()`，所以 frameloop 雖然是 demand，實際上每幀都在畫（你的 `useFrame` 也會跑）。
  - **MW-23**：
    - console 介面用 `window.__hangar.open(tab?)`／`.close()`（`tab`：`'paint' | 'parts' | 'glow' | 'logbook'`）。`?debug=1` 時 `window.__life = { bus, store }` 我這邊也有掛。
    - 收集冊分頁：在 `Panel.tsx` 的 `TABS` 加 `'logbook'`、在 tabpanel 裡加一段 `panel.tab === 'logbook' && <Logbook />`（型別與文案 `S.tab.logbook` 已經有）。「點了跳到機庫那個選項」可以 `dispatch({ type: 'tab', tab })`。
    - 事件：`hangar:open`／`hangar:close`；`hangar:spin {turns}` 在**一次拖曳**每多轉滿一圈時發一次（turns＝這次拖曳累積的圈數，3 圈就是 `turns >= 3`）；`iris:sleep`／`iris:wake {sleptMs}`（在 `hangar/Dom.tsx` 聽引擎的模式切換發的，不在 `Guide.tsx`）；命名走 `lifeStore.setAppearance` → `iris:change`（`SUDO` 自己比對）。
    - IRIS 的回饋動畫可以用 `guide.state.hangar.shakeAt = performance.now() / 1000`（搖頭 0.5 秒，只在機庫開著時有效）、`.pulseAt`（發光件閃一下，隨時有效）。鏡頭變綠之類要改 `guide.state.look`（`guide.setLook({ ...guide.state.look, glow: '#5cffb0' })`，記得改回來）。
    - 解鎖後機庫會自己更新（`useSyncExternalStore(lifeStore…)`），不用通知。
  - 引擎不 import life 的清單：外觀先在 `hangar/look.ts` 的 `resolveLook()` 解析成色碼與節點名稱，再 `guide.setLook()`。要讓別的東西影響 IRIS 外觀，走這條。
  - 地雷：`guide.state.look` 沒被設過時是 `DEFAULT_LOOK`（同一個物件），`Guide.tsx` 用 `!== DEFAULT_LOOK` 判斷要不要載 `IrisLook`。塗裝改的是 drei 快取共用的那份材質（原值存在 `material.userData.irisOrig`，卸載時還原）。零件掛在樞紐下的一層 `Group`（名字 `IrisPart_<slot>_<i>`），縮放動畫在那層。
  - Playwright 點鎖住的選項要 `click({ force: true })`（`aria-disabled`）。debug 面板會蓋住右下角的 IRIS，腳本要先收起來（`hangar.mjs` 的 `collapseDebug`）。
- 還沒做到的驗收條件：
  - `low` tier 與 placeholder 版 IRIS 沒有另外截圖驗（程式路徑相同：placeholder 只會套發光色，塗裝與零件找不到具名材質／掛點就跳過）。
  - 實機觸控沒測（Playwright 的觸控模擬有過：tap 開、tap 選、tap 關）。
  - 設計裡沒做到的小項：塗裝掃描線、舊零件縮小淡出、`ClickSpark`、退場動畫三拍、hover 時按鈕外圈的 `// HANGAR` 標在手機上沒有 hover 所以看不到（鍵盤聚焦時有）。都記在單子的「後續」。

報告：https://hub-share.roy-a7c.workers.dev/s/sHHyNbr5xROo8YuJqmNl3Q/
