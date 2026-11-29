# MW-4 3D 資產 — 交接

## 2026-11-29 10:55 MW-4 任務鏈

- 做了：IRIS glb（Blender 程式建模、5 個 clip、Meshopt，89KB）、網格天體 glb ×4（launchpad／beacon／signal-station／asteroids）、shader 星球 ×7（homeworld＋6 顆作品星球）、`src/assets3d/index.ts`（11 個 BodyId 的 lazy 元件）、海報圖 ×13、產生／檢查／冒煙腳本、`docs/redesign/assets-credits.md`。commit 見 `git log feat/MW-4`（`feat(MW-4): …` 一筆＋merge）。
- 怎麼跑／怎麼測：
  - `npm run lint && npm run build && npm test && npm run content:check`
  - `node tools/blender/check.mjs`（大小上限、IRIS 節點／clip／獨立材質、Meshopt、海報齊不齊）
  - `bash tools/blender/build.sh`（重產全部 glb；需要 Blender 5.x、npx）
  - `cd tools/capture && npm install`（一次）→ `node tools/blender/posters/render.mjs`（重截海報）、`node tools/blender/posters/smoke.mjs`（引擎逐站截圖，console 有錯 exit 1）
  - 單看一個天體：`npm run dev` → `http://localhost:5173/src/assets3d/dev/posters.html?body=planet-ghost&bg=1`（`body=iris&clip=scan` 看 IRIS 的 clip；`tier=mid`）
  - 驗收報告：`docs/features/MW-4_3d-assets/report/index.html`（分享連結見 hub_note）
- 替使用者做的假設：
  - 壓縮用 Meshopt（設計聖經），不是 Draco；完全不用貼圖，所以沒有 KTX2。
  - 星球造型與顏色照 DESIGN.md §4.4，沒有依產品實際畫面再調。
  - 星球自己打光（`KEY_LIGHT`，左上前方），不吃場景的燈；全社區用右後方的光讓夜面朝前。
  - `nebula` 不註冊元件（引擎的 sprite 畫霧），只有海報圖。
  - 沒走 hub「素材」分頁的候選流程：引擎照固定路徑讀，檔案直接進 `public/models/`。
  - 沒用外部素材；simplex noise 是 MIT（已記在 credits）。
- 後面的票要知道：
  - **MW-7（origin）**：5 顆衛星用 `src/assets3d/lib/Moon.tsx`（`<Moon tier accent seed proximity focused />`，半徑 1，自己包 group 擺位置縮放）。只能在 `Scene.tsx`／`scene/` import。
  - **MW-7（trail）**：引擎掛的 7 顆航標都是單環（`BodyProps` 沒有「第幾顆」）。長期合作那顆的雙環：在自己的 Scene 於 `BEACONS[0]` 多掛 `import Beacon from '../../assets3d/bodies/beacon'` 的 `<Beacon double … />`，或自己疊一個環。
  - **MW-7（signal）**：訊號站 glb 的節點 `DishJoint`（天線關節）、材質 `GlowDish`（脈衝）；泊位的對接環在模型的 +Z 側（面向來船）。Email 複製成功要發脈衝：目前元件自己每 2.4 秒跳一次，要外部觸發得加 prop（告訴 MW-8 或自己包一層）。
  - **MW-6（belt）**：每個舊專案一顆的小行星用 `src/assets3d/lib/rocks.ts` 的 `useRocks()`（5 顆：0–3 是 320 面、4 是 1280 面）。**幾何是量化過的**，一定要乘 `rock.base`（instancing：`matrix.multiply(rock.base)`；單顆：`<mesh geometry matrix={…} matrixAutoUpdate={false}>`），不然大小位置會錯。引擎掛的 `asteroid-belt` 是背景那 400／150 顆。
  - **MW-6（works）**：星球超出半徑 1 的部分——CADASU Pro 刻度環到 1.67、SaaS 資料環 1.62、上流的環 2.15。`useBodyAnchor` 的 `r` 只算球體。`focused`／`proximity` 已接：focused 時邊緣光與線條變亮。
  - 可重用的積木在 `src/assets3d/lib/kit.tsx`：`useBodyMaterial`（寫 fragment main 就好）、`Atmosphere`、`HudRing`、`Spin`、`useBodyModel`（glb＋`Glow*` 材質換強調色）。
  - `POSTER_FRAME`（`src/assets3d/index.ts`）：每張海報的取景半徑。引擎 low tier 的 `PosterBody` 現在固定 `scale={2.2}`，有環的星球會偏小；改成 `2 × POSTER_FRAME[id]` 就會跟 3D 版一樣大（那是 MW-3／MW-8 的檔，我沒動）。
  - 多一張 `public/models/posters/iris.webp`（static tier 的導覽圖示、OG 圖可用）。
  - **改 glb 的地雷**：見 `tools/blender/README.md`「改模型時要知道」——有名字的網格必須是不帶動畫、沒有子節點的葉子（Meshopt 量化會把名字擠到父節點）；`LensRing` 不上動畫；不要對 IRIS 跑 `gltf-transform optimize`／`dedup`／`join`。
  - 首屏主 chunk 現在 176KB gz（預算 160，ENGINE.md 記的是 154）。`src/assets3d` 的程式都在 lazy chunk（kit 3.1KB＋每顆星球 0.3–1.8KB gz；grep 過主 chunk 沒有這些程式），變大的原因我沒有查，主 chunk 裡有 MW-2 的素材清單。MW-8 要處理。
- 還沒做到的驗收條件：
  - 票上寫的「KTX2 貼圖」「附 Blender 原始檔」：沒有貼圖；`.blend` 照設計聖經不進 repo，腳本即原始檔。
  - 動畫只在檢視頁逐 clip 各截一格確認姿勢不同；引擎裡只確認模型載入、狀態機有切換（debug 面板 guide: scan／dock），沒有逐格檢查引擎裡的播放與 clip 之間的交叉淡入。
  - 視覺上還粗的：航標核心偏白單薄、霧行星在 high（Bloom）下偏亮偏實、IRIS 沒有尾跡與掃描光錐（ENGINE.md §9 已列為引擎後續）。
