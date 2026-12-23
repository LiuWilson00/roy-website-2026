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
