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

## 2026-12-23 22:20 implement（人造物）→ implement（UI 特效）→ 驗收

結果：tasks 9.1–9.3 做完（commit 6ae059f）。203 測試、lint、tsc、build 通過。UI 特效（task 10）程式還沒動。

改了什麼：
- `src/assets3d/lib/hull.ts`（新）：共用船殼（接縫、板差、磨亮、程式畫的環境反射、發光件中心偏白）。迴轉體用 `polar`，方的用直角格線。`irisHull.ts` 給 IRIS 與換裝零件。居民在 `lifeMaterial({ hull: 節點名 })` 開，生物與 LOD1 不套，low 整套不套。
- `CameraRig.tsx`：high／mid 加固定方向主光、相機燈 0.9 → 0.22、環境光 0.55 → 0.22；low 打光不變。小行星也因此有立體感。
- `Effects.tsx`：顆粒 0.18 → 0.09。它就是船殼上「細雜點」的來源；反光超過 1.5 時還會變黑點，所以 hull.ts 有壓上限。

還沒驗：
- 手機尺寸截圖、換裝機庫（IrisLook 的塗裝與零件）、殖民船與在地機器在場景裡的樣子、減少動態。
- 幀率只量了 mid 一對：CPU 4× 改前（5302 第一版）49.1、改後 50.1；CPU 1× 60 對 58.5（改後有一次 250ms 頓點，可能是第一次跑沒快取，沒確認）。high、low、沒快取首訪、Lighthouse 都沒量。
- 換 tier（FpsGuard 降級）時，天體材質有沒有正確重建沒測。
- `public/models/posters` 的 signal-station／launchpad／beacon／iris 海報是舊材質（low 與 static 用），要不要重產看效果決定。
- 開發模式的主控台有一則 `glGetProgramiv: Expected a program name`，正式 build 沒有；原因沒查。

工具：
- 特寫對照：`npx vite --port 5196` 後 `node node_modules/.mw31/close.mjs <dir> station iris …`（同一頁 `?hull=off` 是改前）；目前的對照在 `hull/closeup-1.jpg`、`closeup-2.jpg`（調主光之前拍的，報告要用請重拍）。
- 場景拼圖：`node_modules/.mw31/spots.sh <dir> 5303`（SET=iphone、COLS、W 可調）。5303 是半成品 build（`dist-wip`），5302 仍是使用者在看的第一版。

## 2026-12-23 23:30 第二次追加 → 已上線

使用者看過後說「我覺得很讚,可以部署了」。0473f5f 已快轉推到 `redesign` 與 `master`，正式站 https://www.roy-dev.com/voyage.html 檢查過。先前「要不要本機 merge」的問題就此解決（直接快轉，沒開 PR）。退回方法：Vercel 把上一版（6d949ef）設回 Production，或 revert。

沒做／沒驗：實體手機、Safari、Firefox；手機太空人揮手；iPhone 兩個面板太滿；low 幀率 31.1 → 29.4。

## 2026-12-24 12:20 落差分析 → implement（手機破版＋流暢度）

結果：分析做完（`analysis.md`、`analysis.html`），網站程式還沒改。報告 https://hub-share.roy-a7c.workers.dev/s/KOyJ4--LvnYGuG2AM6lBYw/

使用者對四個問題的回答，原話：「你幫我決定吧,不要破版就好」。照建議定案：
1. 手機滑動時底部那一排（航程、打招呼、IRIS 對話、通知）淡出，停定再出現。
2. 「3/14」移進頂列同一排。
3. 先給使用者在 iPhone 看本地版，他說可以才上線。**不要推 master（推了就是正式站）。**
4. 併進 MW-31，不另開票。

下一棒要做：analysis.md 第 6 節的修正、第 7 節的驗證。先寫會失敗的重疊檢查，再改。
完成條件（使用者原本的交代）：每段手機截圖沒有重疊、改前改後對照、流暢度前後數字、還沒改的建議清單、iPhone 能開的本地網址（確認過連得到，做不到說明原因）、沒用真機驗的寫明。履歷文字不改，保留原本風格。

要知道：
- 重現位置：393×852，`origin` 的 pinStartVh − 6（s≈94）。母星停定時面板離底 64px，那時離底 13px。
- 分析時沒測快滑、來回滑、真實手勢的網址列收合。模擬器 iPhone 17 Safari：svh 714、lvh 754。
- `?life=off` 不是網站的參數（沒有作用），關掉居民的影響沒量到。
- 首頁文字區多出的可捲範圍，判斷來自 launch.css 的 `.launch__copy::before`（舊版沒有這個現象），還沒改掉驗證過。
- 工具在 `node_modules/.mw31/`（npm ci 會清掉）：`mobile-scan2.mjs <base> <tag> <寬> <高> <zh|en>` 掃進出場重疊；`mobile-perf.mjs base:4 base:4:5301` 量幀率（要單獨跑，機器負載高時不準；預設 5302）；`mobile-prof.mjs` 看作品區長任務；`mobile-iosserve.mjs` 給模擬器 Safari 用，port 5311。輸出在 `scan-out/`，要先建這個資料夾。
- simctl 要帶 `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer`。
- 改前版：目前的 `dist` 就是線上版 0473f5f，重 build 前先複製到 `node_modules/.mw31/dist-live` 留著對照。
- Mac 位址當時是 172.20.10.2；本地版要用 `npx vite preview --host` 才能從手機開。

## 2026-12-24 13:50 implement → 等使用者在 iPhone 看

結果：手機破版與流暢度改好、驗過（`qa-report-3.md`、`mobile-fix.html`）。**還沒推、沒併、沒上線**：使用者定案是先看過本地版再上線，推 master 就是正式站。

改了什麼：
- `engine/voyage.ts`：面板沒釘住時掛 `<html data-dock="away">`，底部那排退掉、頂列墊底；主題色改寫在 HUD 元素（`paintAccent`），不碰 `<html>`。在 `:root` 用 `--c-accent` 算的變數要在 tokens.css 最後那段重新宣告。
- `engine/prebuild.ts`：進場動畫閒置時先建並先跑一次。
- 面板改成內文在捲（`.glass__body`），下面還有就標 `data-more`（`ui/useMoreHint.ts`）。
- 計數用 portal 放進 `.topbar__actions`；3D 畫布高度固定 `100lvh`。

要知道：
- 本地版：`npx vite preview --host 0.0.0.0 --port 5302`。
- 重疊檢查同時最多開兩頁，開到六頁時機器負載到 85、截圖逾時。
- 上線方式跟上次一樣：feat/MW-31 快轉推 `redesign` 與 `master`；`gh` 帳號開不了 PR。

## 2026-12-25 12:00 使用者同意 → 已上線

使用者決定「可以，上線」。cdfe048 快轉推到 `redesign` 與 `master`，正式站檢查通過（`smoke-test-1.md`）。退回：Vercel 把 0473f5f 設回 Production，或 revert。這之後的文件 commit 只在 feat/MW-31。
