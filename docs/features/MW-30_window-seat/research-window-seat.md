# Window Seat 研究筆記（MW-30，2026-12-09）

程式在 `/Users/weiliu/Desktop/Projects/remotenc/tools/hub`（下稱 `H/`），是獨立 git repo（remote `github.com/LiuWilson00/window-seat`）。全部只讀查證。

## 一句話
本機常駐 daemon（`127.0.0.1:7777`）：把「票 × worktree × 每個 Claude／Codex session × PR × 測試環境鎖 × 帳號用量」合成一份看板，再用 MCP 工具 `hub_*` 讓每個 agent session 知道別人在做什麼（`H/README.md`、`H/protocol/hub.md`）。

## 問題
同時跑很多 AI session：不知道誰在改同一張票／檔、開票撞號、交接脈絡丟失、agent 自己 merge 紅燈 PR、閒置 session 吃光 Mac 記憶體（約 650MB／個，`H/src/park.js`）、密鑰漏進對話紀錄、Windows QA 要人手動跑。

## 架構
- 核心：`src/daemon.js`、`server.js`（HTTP）、`mcp.js`（MCP）、`store.js`（`node:sqlite`，`~/.config/remotenc-hub/hub.sqlite`）
- 座位：每個專案 `.windowseat/workspace.json`；登記在 `~/.config/remotenc-hub/workspaces.json`（`src/workspaces.js`）
- 票：Notion／Linear／本機單子（`src/collectors/notion.js`、`src/tickets-local.js`），票號由 hub 統一發；Notion 狀態流轉 `src/advance.js`（使用者按了才改）
- 分段接棒：spec → implement → qa → review，一棒一個 session，`handoff.md` 交接，hub 自動開下一棒
- Skills：`H/skills/` 14 個（feature-spec、review-design、implement、qa、pre-pr-review、create-pr、review-reply、quick-fix、smoke-test…）；`H/prompts/` 54 個階段提示詞
- 任務鏈：`src/chain.js`，依 `hub_deps` 相依圖並行開票（maxParallel 1–6）
- Merge 閘門：`src/merge.js`；QA 回報：`src/qa-share.js`
- 分享：`src/share.js` → Cloudflare Worker＋R2（`share-worker/worker.js`；版本、密碼、TTL、Range）
- Windows 遠端 runner：`src/remote.js`（Tailscale＋SSH）＋`remote/runner.ps1`（桌面 session、檔案 inbox/outbox）
- 密鑰：`src/secrets.js`（`hub with`）、`keyd/hub-keyd.swift`（Touch ID 分級）、`src/secret-scan.js`
- cmux 側邊欄 `sidebar/hub.js`；手機 PWA `web/m/`
- 技術棧：Node ≥22.13 ESM、純 JS 無前端框架；依賴只有 `@modelcontextprotocol/sdk`、`zod`、`mermaid`、`lucide-static`；Swift、PowerShell、Cloudflare Workers/R2；測試 `node --test`

## 亮點（附證據）
1. Merge 閘門：merge 前重抓 GitHub、`--match-head-commit` 釘住檢查過的 head；只准合進 dev／feature，main／master 永遠不合；CI 全綠＋最後一次改程式之後的 smoke／QA 報告寫 PASS（`src/merge.js` `mergeBlockers`、`NEVER_BASES`）
2. 記憶體守門與 park：normal／warn／critical 三級帶遲滯；warn 軟暫停低優先、critical 對重子程序 SIGSTOP 後自動解凍；閒置 session 關掉、之後 `claude --resume`（`src/guard.js`、`src/park.js`）
3. 密鑰不進對話：`hub with NAME -- cmd` 注入環境變數、輸出遮罩成 «NAME»；keyd P 級每次 Touch ID、S 級螢幕解鎖後可用
4. 任務鏈：依相依圖排程，優先開高優先、最長路徑的票；session 之間互傳訊息（`src/chain.js`）
5. Windows QA runner：繞過 SSH 在 session 0 看不到畫面的問題，結果自動變 QA 報告
6. session 存活判斷：三個來源合併，處理 PID 重用（`src/collectors/sessions.js`）

## 規模數字（指令可重跑）
git（在 `H/`）：
- `git log --oneline | wc -l` → 370；`--no-merges` → 368；作者全是 Roy Liu
- PR 編號最高 #466（commit 標題 `(#N)`）
- 活躍天數 `git log --format=%ad --date=short | sort -u | wc -l` → 34
- 首筆 2026-10-15（`7b83177`，一次 91 檔／7,465 行，之前可能在別處寫過）；末筆 2026-12-09
程式：
- 測試檔 431 個 .js；`grep -rhoE "\b(test|it)\(['\"\`]" test | wc -l` → 約 4,100 個案例；測試約 63k 行
- 程式碼 src／bin／sidebar／remote／worker 約 61k 行，web 約 17.7k 行；`src/` 197 個模組
- MCP 工具：`grep -oE "['\"]hub_[a-z_]+['\"]" src/mcp.js | sort -u | wc -l` → 32
- Web UI 35 個分頁（`web/js/app.js` TABS）
使用紀錄（`sqlite3 -readonly 'file:hub.sqlite?mode=ro'`，launches 2026-10-25～2026-12-09）：
- 開過 1,804 次 session，涵蓋 732 張票（claude 1,767、codex 36；6 個帳號）
- `pr:merged` 437 筆事件、381 張票；依「#N → base」去重 433 個 PR（2026-10-16～12-06），其中 367 個 body 寫「agent …」（agent 通過 hub_merge 閘門自己合）、62 個「使用者在 hub」；指令：`sqlite3 -readonly 'file:hub.sqlite?mode=ro' "select body from sessions_log where event='pr:merged'" | grep -oE '^#[0-9]+ → [A-Za-z0-9/_.-]+' | sort -u | wc -l`（不同 repo 同號會被併掉，所以是下限）
- QA：qa:pass 160、qa:fail 89（129 張票）；Windows 遠端 QA 52 次
- hub_note 3,273 則；任務鏈訊息 4,099 則（69 條鏈）
- 座位：外部 9 個＋remotenc 主座位＋hub 自己

## 素材
- 截圖工具：`npm run shot -- --tab <id> --board <json>` 可整份換假資料 JSON（`src/shot.js`）；fixture 在 `test/fixtures/`
- 好看的頁：總覽、工作面板（kanban）、票的抽屜（merge 按鈕／QA 分享）、任務鏈、測試環境（記憶體）、帳號用量、cmux 側邊欄、手機 PWA
- 沒有內建 demo 模式；`guide/images/1-4*.png` 有 setup 畫面

## 敏感資料（截圖一律用 `--board` 假資料）
remotenc／Cadasu／kame／RemoteNC-CAM、`api(-test).cadasu.com`、`roy@remotenc.com`、客戶分頁（CRM）、求職／通話紀錄／日常／名詞庫分頁、AWS 告警、Notion id、GitHub org／PR 號、Windows 主機與 Tailscale、帳號名稱、座位專案名（laushu、key-man、bocchi-rock、agar、ghost-desktop、MoonHalf、CEG-Community）、家目錄路徑、密鑰名稱與末四碼、真實票標題與 hub_note 內容。

## 不可宣稱／注意
- 「8 週從零寫完」：首筆 commit 就有 7,465 行，起點可能更早 → 寫「2026-10 起」不寫週數。
- 43 個 commit 帶 Claude co-author、多數程式是 agent 產出、由使用者指揮與審查 → 不寫「手寫 6 萬行」；這正好是案例要講的重點（用自己的工具做自己的工具）。
- 使用紀錄數字是使用者個人跨所有專案的量，期間只有約 6 週（launches 從 2026-10-25 起）。
