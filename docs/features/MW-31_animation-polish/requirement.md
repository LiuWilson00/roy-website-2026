# MW-31 需求摘要

全文與使用者原話：主 checkout 的 `docs/tickets/MW-31_*.md`（未進版控，用絕對路徑讀）。

- 使用者對現況的看法：體驗已經很棒，但**有點亂，需要整理**；**動畫可以更細緻**。在原本概念上提升，不換風格。
- 面試時會打開給面試官看。履歷內容、經歷文字和數字**不改**。
- 支援減少動態；手機要順；效能不可比現在差。
- 不碰線上站；主 checkout 有未 commit 的履歷 PDF，不動。測試瀏覽器只用 headless。
- 交付：本地網址與啟動方式、每一段改前改後對照（完整路徑）、幀率與載入前後數字、參考做法結論、這次沒做的項目。沒驗到的照實寫。

## 驗收條件
- AC1 七區＋九顆星球，桌機／手機都有改前改後對照。
- AC2 幀率：high／mid／low 三級（含 CPU 降速）整趟平均不低於改前（量測誤差 1fps 內）。
- AC3 載入：LCP、傳輸量、首屏 JS 不比改前差（首屏 JS ≤ 160 KB gz）；JS heap 不明顯增加。
- AC4 主角不被擋：每一站停留時，天體與面板都沒有被居民、別顆星球或 HUD 標籤蓋住。
- AC5 `?tier=static`／prefers-reduced-motion 內容完整、不載 three。
- AC6 `npm test`、`lint`、`build`、`content:check`、`tools/perf/checks.mjs` 通過。
- AC7 `git diff` 不含履歷內容、經歷文字、數字與 `public/resume/`。
