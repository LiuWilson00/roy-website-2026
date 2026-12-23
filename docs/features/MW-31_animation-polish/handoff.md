## 2026-12-23 20:45 階段一、二 → 階段三

結果：review、研究、設計寫完；修了最嚴重的一個畫面問題（聯絡頁）與壞掉的驗收工具。199 測試、lint、build 通過。**看得出來的動畫升級（design A、B）還沒開始。**

下一棒要知道：
- 先讀這個資料夾的 review.md（問題＋檔案位置）、design.md、tasks.md，從 tasks 1 開始。不用重做研究。
- 改前版的 build 在 `node_modules/.mw31/dist-before`（npm ci 會清掉；沒了就 checkout 6d949ef 重 build）。
  `npx vite preview --outDir node_modules/.mw31/dist-before --port 5301`；改後 `npm run build && npx vite preview --port 5302`。
- 看動態：`node tools/perf/probe.mjs --base http://localhost:5302 --out <dir> --stops signal --at 1500,3000,8000`（--set iphone、--s 380,400、--life off）；拼圖 `node_modules/.mw31/sheet.sh out.jpg 3 660 *.jpg`。可以好幾個一起跑。
- `shots.mjs`、`fps.mjs`、`lighthouse.mjs` 會寫進 docs/redesign/report：跑完把結果搬到本資料夾，再還原那邊。shots 四組可拆開但共用 port 5198，要平行先改 port。fps 要單獨跑，不能跟別的一起。
- Lighthouse 改前手機 56、TBT 3350ms，跟 REPORT.md 的 91–96 差很多，原因沒查；前後要連著量。
- 專案硬規則在 worktree 的 CLAUDE.md（不是主 checkout 那份舊的）。

使用者的限制：安排好直接做、中間不用問；先在本地呈現，要不要上線之後再討論；不改履歷內容與數字；不動主 checkout 未 commit 的檔；測試瀏覽器不跳前景；座位設定 autoMerge: true（驗證全過就併回 redesign，不併 master）。

## 2026-12-23 21:00 implement（質感）→ implement（動作＋整理）

結果：tasks 1、2 做完。199 測試、lint、build 通過。曲速、航跡、整理（C9–C13）、驗收、報告、PR 都還沒開始。

改了什麼：
- `src/engine/scene/Sky.tsx`（新）：深空背景，載入後分 16 幀烤成一張貼圖（存遮罩，顏色每幀用強調色配），之後每幀取樣一次。取代 Starfield.tsx 的 Nebulae（已刪）。天球方向由 `shared.ts` 的 `skyRotation()` 跟著航程慢慢轉。
- `Starfield.tsx`：遠近兩層（同一個 draw call）、色溫、亮星十字光芒、遠處淡出。
- `assets3d/lib/glsl.ts`：共用 `bump`／`sunlight`／`aerial`／`NIGHT`、varying `vRelW`／`vLightO`；`kit.tsx` 大氣改成指數衰減＋晨昏線。母星、九顆星球、Moon 都套用。
- `Effects.tsx`：加 SMAA，Vignette 0.72 → 0.62。

試過不行的：
- `EffectComposer multisampling={4}`：飛到作品星球後整個 3D 畫面變黑，之後各站都黑（1440×900，cap 4 兩輪都黑、cap 0 不黑，fps 都 60）。uniform 裡沒有 NaN；為什麼會這樣沒查到底，只確認關掉就好。不要再開。
- 上一則訊息裡一度以為是 HudRing 的 smoothstep(0,0)：不是根因，但那個修正（門檻加 1e-5）留著。

下一棒要知道：
- 沒量過正式的 fps／Lighthouse／heap；三個 tier 都要跟改前版連著量。機器忙的時候（load average 20 以上）數字不準。
- low 用的 `public/models/posters` 還是舊長相，要重產（tasks 5）。
- 還看得到的亂：CADASU Cloud 主角被 Pro 擋（C9）、遠處星球串成一排（C10）、HUD 標籤與 WAVE 壓面板（C11）、trail 面板（C12）、手機開場大貨船與母星壓在文字後面（C13）、HypeLink 球心與 Ghost 核心偏亮可再收。
- 工具：`node_modules/.mw31/load.mjs <取樣上限>`（各站 fps＋是不是黑畫面）、`bisect.mjs`（攔截 shader 二分）。預覽 `npx vite preview --port 5302`。

## 2026-12-23 22:00 implement → review（PR）

結果：tasks 3–7 做完，qa-report-1.md 判定 PASS。數字與沒做的項目在 `report/perf.json`、`report/index.html`。

下一棒要知道：
- 每幀會變的 DOM（航段讀數）不要加模糊 text-shadow：low 降速時整趟少 2.9fps。也不要用 `body:has()`。
- 比較前後幀率要交錯量至少三對；第一次跑新 shader 沒有快取，數字會偏低。
- `Precompile.tsx`：新的 3D 物件包在裡面，shader 會先在背景編譯好才顯示。

## 2026-12-23 22:10 追加需求 → implement

使用者看過第一版：星球滿意（不要再動）；要優化人造物質感，並准許優化 UI（「不用太炫,加一些畫龍點睛的小小特效」）。需求、設計、tasks 9–12 已寫，程式還沒動。

下一棒要知道：
- 分支 feat/MW-31 接著做。**還沒併進 redesign**：gh 登入的 royliu1992 不是 repo 協作者，開不了 PR；問過使用者要不要照舊本機 merge，他還沒回答，不要自己併。
- 報告連結用 update 更新：https://hub-share.roy-a7c.workers.dev/s/I_jT-bl91Q8Hzl1B-aCC6g/ ；內容由 report/build.mjs＋perf.json 產生。
- 量測：`node_modules/.mw31/compare.sh <dir>`（5301 改前、5302 改後要先開 vite preview）、`cold.mjs <port> <tier> 1000`（沒快取）、`look.sh <dir>`（全站拼圖）。改 dist 時不要有人在用 5302 量測。
- 本地預覽 5302 留給使用者看，重 build 會直接換掉他看到的版本：改到一半不要 build 到 dist，用 `npx vite build --outDir node_modules/.mw31/dist-wip` 配 5303。
