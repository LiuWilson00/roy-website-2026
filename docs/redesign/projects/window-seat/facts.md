# Window Seat｜同時指揮多個 AI 開發 session 的本機中控台（slug: window-seat）

> MW-30 新增（2026-12-09）。每個數字的指令在 `docs/features/MW-30_window-seat/research-window-seat.md`（下稱「研究筆記」）。
> 使用者決定內容全部可公開；repo（GitHub `window-seat`）目前私有，所以網站先不放連結。

- 一句話：常駐在本機的服務，把票、worktree、每個 Claude Code／Codex session、PR、測試環境鎖、帳號用量合成一份看板，再用 MCP 工具讓每個 agent 知道別人在做什麼。
- 給誰用：同時跑很多 AI coding agent 的工程師；目前是使用者自己，每天用在十多個專案（座位）上。
- 問題：多個 AI session 並行時會撞票、開票撞號、交接丟脈絡、agent 自己 merge 紅燈 PR、閒置 session 吃光記憶體、密鑰漏進對話紀錄、Windows QA 要人手動跑。
- 我的角色與負責範圍：個人專案，從設計到開發都是使用者；commit 作者全部是使用者（370 個），其中 43 個帶 AI co-author 標記，程式多數由 agent 產出、使用者指揮與審查。
- 團隊規模：1 人。
- 時間：首筆 commit 2026-10-15（那一筆就有 91 檔、7,465 行，之前可能在別處寫過，起點不可考），持續開發中；網站期間寫 2026-10～至今。
- 技術棧：Node.js ≥22（ESM、純 JS、無前端框架）、`node:sqlite`、MCP SDK、zod；Swift（Touch ID 金鑰服務）、PowerShell（Windows runner）；Cloudflare Workers＋R2（分享）；測試 `node --test`。
- 架構重點：
  - 常駐 daemon（HTTP＋MCP）＋SQLite；座位 manifest `.windowseat/workspace.json`；票來源 Notion／Linear／本機單子，票號由 hub 統一發。
  - 分段接棒：spec → 審設計 → 實作 → QA → review，一棒一個 session，`handoff.md` 交接，hub 自動開下一棒；要人決定的變成選擇題。
  - merge 閘門：重抓 PR、釘住檢查過的 head commit；CI 全綠＋最後一次改程式之後的 smoke／QA 報告 PASS；只准合進整合分支，main 永遠不合。
  - 記憶體守門：normal／warn／critical 三級帶遲滯，先暫停低優先 session、再凍結重的子程序、自動解凍；閒置 session 收起、之後 resume。
  - 密鑰：執行時才注入、輸出遮罩；Touch ID 分級。
  - Windows 遠端 QA runner：桌面 session 跑 runner＋檔案 inbox/outbox。
- 規模數字（研究筆記有指令）：
  - 2026-10-25～12-09 派出 1,804 次 session、涵蓋 732 張票。
  - 合併的 PR 433 個（2026-10-16～12-06，依 PR 號去重；不同 repo 同號會被併，是下限），其中 367 個由 agent 通過 merge 閘門自己合、62 個使用者在 hub 上合。
  - 測試檔 431 個、約 4,100 個測試案例（regex 粗估，網站寫 4,000+）。
  - MCP 工具 32 個；skill 14 個；web UI 35 個分頁。
- 亮點功能：多 session 共用看板、merge 閘門、記憶體守門與休眠、密鑰不進對話、自動任務鏈、Windows QA runner。
- 素材清單：`board`、`ticket-drawer`、`merge-gate`、`guard`（全部是虛構的示範資料，腳本 `tools/capture/projects/window-seat/capture.mjs`）。
- 需要插圖：是（已畫）。主題插圖 `src/illustrations/themes/window-seat.tsx`：一排靠窗座位、每個座位一個 agent、接棒線通到 merge 閘門；架構圖 `archSpecs['window-seat']`。
- 可公開程度：public（使用者 2026-12-09 決定）；但畫面上的第三方資料（客戶名、真實 email、密鑰名稱、其他座位的專案名）一律不能出現。

## 不可宣稱
- 開發了幾週（起點不可考）；「手寫幾萬行」；「同時跑幾十個 session」（沒量過同時的峰值）；437 這個數字（那是事件數，沒去重）。

## 待確認
- repo 什麼時候公開（公開後補 `links`）；要不要寫進履歷 PDF。
