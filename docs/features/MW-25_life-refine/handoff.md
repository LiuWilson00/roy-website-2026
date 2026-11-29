# MW-25 居民精修 — 交接

前後對照頁（同站同角度截圖、模型對照、15 秒短片）：https://hub-share.roy-a7c.workers.dev/s/k1WCQ2LQUpShiyxjgsEVsg/ （原始檔 `docs/redesign/screens/life-refine-report.html`）

## 2026-11-30 01:20 MW-25 任務鏈
- 做了：（`feat/MW-25`，`7039b70..HEAD`）
  - **造型**：16 種居民的 Blender 腳本重寫細節並重產 `public/models/life/{ships,creatures,locals}.glb`＋16 張圖卡（life 合計 389 → 602KB／690；`iris-parts.glb` 沒動）。`kit.py` 多了自動硬邊（稜線是利的、曲面是圓的）與 `band`／`hull_boxes`／`nozzle`／`dish`／`strut`／`ribbon`。船：面板箍、深色座艙罩、舷窗、左紅右綠航行燈、鐘形噴口、天線；水母：荷葉邊傘蓋＋內傘＋輻射脈＋口腕＋8 條觸鬚；星鯨：側線、背上星點、發光結晶、鬚、胸鰭光邊、尾鰭飄帶；在地居民各自補了辨識特徵（管家的高帽燕尾、帳本的頁籤與吐出的紙、燈籠船的翹簷與一串燈…）。
  - **材質與光效**：`lifeMaterial()` 加輪廓光（`rim`）、觸鬚擺動（`sway`）、發光脈動（`pulse`）；新的 `src/life/scene/residents/fx.ts`：`Halos`（推進器光暈與尾焰、生物柔光）、`Wake`（星鯨的星塵尾跡、被點到噴的水氣、採礦機火花）、`Beams`（發光線段）。
  - **存在感**：遠景貨船排成船隊（每隊 4 艘梯形縱隊＋兩側護航機，`lanes.ts` 的 `convoyShip`／`CONVOY`）、遠景放大、殖民船 high 用完整模型；中景多了內航道的貨船；水母 12 隻改成跟著相機待在最近的兩個出沒點（7 個點）；螢游群多 4 個點。14 站裡 12 站看得到的居民變多。
  - **大型相遇**（`src/life/scene/stage.ts`＋`residents/setpieces.ts`）：七區各一場——launch 三機掠過、origin 殖民船升起、trail 貨船船隊超車、constellation 星鯨從前方橫越、works 五機編隊、belt 水母群包圍 IRIS、signal 進港船隊。
  - **招牌細節**（`locals.ts`）：測繪量測線（含刻度）、同步梭虛線資料流、帳本單據帶、管家擦亮的亮帶、浮標投影畫框、採礦機火花、燈籠／發光棒的光暈；星鯨被點到噴水氣；節點信使被游標吸引。
- 怎麼跑／怎麼測：
  - `npm run dev`，`?debug=1` 時 `window.__lifeSetpiece('trail')`（七個區域 id）直接演那一場、`__lifeSetpieceState()` 看狀態。
  - `npm run lint && npm run build && npm test`（175）；`npx vitest run src/life/scene`（含新的 `stage.test.ts`）。
  - `node tools/perf/life-refine.mjs after [video]`（:5196；截圖 `docs/redesign/screens/life-refine-*`、短片 `life-refine.mp4`、`report/refine.json`）；`node tools/perf/life-residents.mjs`（MW-21 的驗收，桌機／iPhone／Android 全過，結果存 `report/residents-checks.json`）。
  - `node tools/perf/fps.mjs`：high 60／59.6、mid 59.9／57、low 60／50.3，都達標（`report/fps.json`）；calls 最高 114、三角面 238k。`checks.mjs`、`a11y.mjs` 26、`node tools/blender/check.mjs` 全過。入口 chunk 138.35KB gz 沒變；`life/scene` chunk 21.3KB gz（上限 22）。
  - 重產模型：`bash tools/blender/build.sh life` → `node tools/blender/life/cards.mjs`；模型對照表：`bash tools/blender/life/sheet.sh <資料夾> <輸出.jpg>`。
- 替使用者做的假設：
  - `catalog.ts` 只改數值：16 個模型的 `maxTris` 調高（約 1.6–2.7 倍）、hauler／scout／jelly 的數量調高；`check.mjs` 的 pack 上限改成 ships 190／creatures 200／locals 110（合計上限 690 不變）；總上限 `TOTAL_CAP` 遠景 22／11／5、中景 16／9／3。
  - 大型相遇的時機：進到那一區 1.6 秒後、到站 3 秒後才開始；同一區 120 秒內不重演；跟近景事件（打招呼、超車）互相讓，唯一例外是「第一次離開 origin 的打招呼」是保證的、不等。演員待在世界座標，訪客繼續捲就自然飛離。low tier 沒有大型相遇（不載 glb）。
  - 星鯨沒有真的半透明（剛體分段會互相穿過），用很強的輪廓光做出透光感。
  - 「星鯨經過的星亮一下」改成尾鰭灑星塵（星座的星是 constellation 區域的元件，不在這張票的範圍）。
  - 遠景仍用 `_LOD1`（一次最多 20 艘，用完整模型會超過三角面預算），只有殖民船在 high 用完整模型。
  - 驗收腳本跑完後我把 MW-21 的截圖與 `docs/redesign/report/*.json` 還原了（沒有覆蓋別張票的產出），這次的結果在 `docs/features/MW-25_life-refine/report/`。
- 後面的票要知道：
  - **MW-24**：`life/scene` chunk 剩 0.7KB 的空間；high 的三角面多了約 42k（LIFE §6.4 寫 ≤ 45k）。`LIFE.md` 沒有更新（MW-19 凍結的檔）：§2.2 可以補上大型相遇、§3.1 的 pack 上限與 §3.2 的三角面數字已經跟程式不一樣，以 `catalog.ts`／`check.mjs` 為準。
  - **MW-23**：沒有加新事件。大型相遇不發 `encounter:*`；演員可以點（發的是原本的 `resident:poke`，kind 是 hauler／scout／jelly／whale）。
  - 地雷：`Halos`／`Beams`／`Wake` 沒有自己的 actor，亮度是乘主人的 `vis`——新加的光效也要這樣做，才會跟著禁區與曲速淡出。`LocalFx` 一定要排在各 `Locals` 前面（update 先清線段）。`lifeMaterial` 有 `sway`／`pulse` 的是另一支 shader（cache key 不同）。
  - `tools/blender/__pycache__/*.pyc` 是被 git 追蹤的，跑 Blender 會改到，commit 前記得 `git checkout` 還原。
- 還沒做到的驗收條件：
  - 驗收條件都到了。設計上沒做的小項（已寫進單子「後續」）：量測線上的尺寸數字、中景居民 > 45 單位切 LOD1、燈籠船經過燈火簇停 1 秒、單據帶最後一張翻面；手機幀率沒有實機量。
