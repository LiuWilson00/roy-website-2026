# Ghost Desktop／Agar（slug: ghost）

> 版本基準（2026-11-29 擷取，副本在 `worktrees/_sources/`，都 pull 到 origin 最新）：
> ghost-desktop `main` 12d859d（2026-11-17）、agar 產品 repo `dev` d7f4d4d15（2026-11-29，package.json version 1.0.70）、agar 座位根 `main` 8e045d3（2026-11-22，沒有 remote）、shifu `main` be2ca7f（2026-11-11）。

## 先講清楚：三個 repo 各是什麼

| repo | 是什麼 | 關係 |
|---|---|---|
| `ghost-desktop`（remotenc/ghost-desktop） | **Ghost 的第一代**：住在桌面角落的小鬼魂 agent（Electron），v0.1。README：「滑過鬼魂就能打字交代、雙擊可以用說的；它看當下的工作視窗、自己選工具把事做完」 | 原型與展場／客戶 PoC 的實驗場。agar 產品 repo 的第一個 commit 也叫「Ghost Desktop: initial import」（同一天 2026-10-09），Agar 是從它長出來的 |
| `agar`（座位根）＋ `agar/agar`（remotenc/agar，產品 repo） | **Agar ＝ Ghost 的宿主平台**（現行產品，v1.0.x）。README：「負責介面、Agent 工作迴圈、模型 Gateway、權限與工作生命週期。專業能力以獨立的 Culture（add-on）提供，由 Petri 管理安裝、執行與更新」。座位根只放 spec 文件與本機工具（`tools/agar-local` 等），自己一個小 git | 使用者看到的產品還是叫 **Ghost**；Agar／Petri／Culture 是內部與開發者用詞（`agar/PRODUCT.md`、`GLOSSARY.md`） |
| `shifu`（remotenc/shifu） | **加工分析**：Ghost 的一個 app。丟 STEP 檔進去，排做法、夾治具、算刀路、切削模擬、估成本／報價。README：「這套系統自己不思考、不說話，負責算…判斷、討論、查網路都是 Ghost 的事」 | 獨立服務（FastAPI＋React），Ghost 把它的畫面開在面板上、用工具操作它；自己打開網址也能用。**git 紀錄裡沒有我的 commit**，只當「Ghost 能接上的專業 app」的例子 |

結論：**Ghost Desktop 與 Agar 不是兩個獨立產品，是同一個產品（Ghost）的兩代**——第一代單體 app → 第二代「宿主平台＋可獨立發版的 add-on」。case study 可以分兩段：①第一代上的展場互動與客戶 PoC、②Agar 上的原生 add-on runtime 與本機開發環境。

與 CADASU 的關係：Ghost 是同一家公司（CADASU 的開發商）的新產品線，介面上有「by CADASU」，登入與下載頁掛在 CADASU 網域下（`agar/docs/operations/account-signin.md`）；程式上是獨立的 repo 與獨立的雲端（Gateway），不是 CADASU Pro／SaaS 的模組。Ghost 的 add-on 有 CAD 轉 PDF、圖面相關功能，領域延續 CADASU（工程圖／製造業）。

---

- 一句話：住在桌面角落的 AI 代理「小鬼」——看你正在用的視窗、自己選工具把事做完，交回可編輯的文件與實際檔案；背後是一個把專業能力拆成簽章 add-on、在沙盒裡執行的宿主平台。
- 給誰用：在 macOS／Windows 桌面工作的人（`agar/PRODUCT.md`「Users」）；內建與 add-on 的功能偏製造業辦公室——報價回信、工程圖轉檔與比對、品檢表、加工分析、會議記錄（`ghost-desktop/src/renderer/dev-mock.ts` 的 app 清單、shifu README）。
- 問題：辦公室的人在 email、工程圖、資料夾、ERP 之間來回搬資料；一般聊天式 AI 要人把東西貼過去再貼回來。Ghost 要做到「在原本的工作環境裡交代一句話」，而且成果是檔案不是聊天文字（ghost-desktop README 第一段）。平台面的問題：專業功能越加越多、各自發版，還要確保 add-on 拿不到使用者其他檔案（`agar/docs/architecture/security.md`：Culture 一律在 OS sandbox 執行）。
- 我的角色與負責範圍：**團隊成員／功能貢獻者，不是產品主要作者**（推斷，待確認）。依 git 作者 `LiuWilson00`（commit）與 `royliu1992`（GitHub 上合併 PR 的帳號，推斷是同一人，待確認）：
  - **Agar 產品 repo**：46 個非 merge commit＋13 個 PR 合併，集中在 2026-11-19～11-22（`git rev-list --count --no-merges --author=LiuWilson00 HEAD`、`git log --author=royliu1992 --merges`）。動到的地方以 `src/petri`、`tests/petri`、`scripts/dev`、`crates/agar-culture`、`docs/adr` 為主（`git log --author=LiuWilson00 --name-only`）。內容（看 commit 標題）：
    - 原生執行檔的 Culture runtime：ADR 0040 起草到定案、Petri 的 native runtime 試作、版本底線、macOS quarantine 檢查、Windows Authenticode 簽章政策。
    - Culture 開發者工具：開發版 link 模式與 `pnpm dev:cultures`、`addon:check` 檢查原生執行檔、`addon:pack` 打每平台一顆 ZIP、`culture:release` 支援 Cargo。
    - `agar-culture` Rust crate：型別從 `contracts/` 產生，`contracts:check` 擋過期。
    - 本機雲端替身：雲端 worker 改跑本機 docker 容器（`dev:cloud`、`AGAR_LOCAL_CLOUD`）、`accounts:dev` 接 DynamoDB Local、本機 Gateway 選模型來源、本機語音金鑰。
  - **Agar 座位根**：44 個 commit 全是我（`git shortlog -sne`）——spec 文件與一鍵本機環境 `tools/agar-local`、唯讀後台客戶端 `tools/agar-admin`。
  - **ghost-desktop**：`main` 上沒有我的 commit；在功能分支上有 86 個（`git shortlog -sne --all`，2026-11-03～11-11）。內容：展場用的 avatar app（拍照→判斷→組 3D 小人）、「小鬼島」手機 3D 頁、展場視覺攬客、給 app 用的宿主新能力（camera.snap／model.decide／remoteApps.call）；一個製造業客戶 PoC 的整條 demo（手繪管路草圖→路徑→DXF／DWG、電熱計算、依廠內料表拼料、簽核服務）、圖面比對演算法（drawing-compare）、computer-use 的多螢幕截圖與權限修正、demo 一鍵啟動腳本。**這些分支有沒有進正式產品：待確認。**
  - **shifu**：沒有我的 commit。
- 團隊規模：Agar 產品 repo 的 git 作者去掉機器人與同一人的多個身分後約 5 人（`git shortlog -sne HEAD`：3 位主要作者＋我＋1 位零星）；ghost-desktop main 3 人＋我在分支。（推斷，待確認）
- 時間：ghost-desktop 2026-10-09 起（第一個 commit）；Agar 產品 repo 2026-10-09 起、仍在開發（最後 commit 2026-11-29）；我參與的期間 2026-11-03～2026-11-22（之後是否持續：待確認）。shifu 2026-10-02 起。
- 技術棧：
  - Agar：Electron 45、React 19、TypeScript 7、Vite 8、Vitest、zod、motion、`@anthropic-ai/claude-agent-sdk`、`@modelcontextprotocol/sdk`（Culture 經 MCP stdio 接上宿主）、OpenAI SDK（語音）、AWS（DynamoDB、Cognito、SES、ECS——`agar/infra/`）、Rust（`crates/agar-culture`）、pnpm。出處：`agar/package.json`、`GLOSSARY.md`、`infra/`。
  - ghost-desktop：Electron 44、React 19、esbuild／Vite、Swift 原生探針（`native/GhostProbe.swift`）、three.js、replicad／OpenCascade（CAD）、pdf-lib／exceljs／docx／pptxgenjs（產檔）。出處：`ghost-desktop/package.json`、README。
  - shifu：Python（FastAPI／uvicorn）＋React 19、three.js、Vite；自適應開粗有 C++ 原生程式庫。出處：`shifu/README.md`、`frontend/package.json`。
- 架構重點（`agar/docs/ARCHITECTURE.md` 第一句：「桌面 Ghost 負責互動，Agent 執行工作，Petri 管理 Culture，Gateway 處理帳號、模型轉接與雲端入口」）：
  - **桌面殼**：Electron。Shell（很少更新）＋ Interface 程式包（常更新、自家簽章、每版一個資料夾），畫面拿不到模型金鑰、不直接呼叫 Petri（`GLOSSARY.md`）。
  - **Agent runtime**：Claude Agent SDK 的工作迴圈；背景工作可暫停、續做、同時多件；write／send／delete／execute 類操作有確認流程（`docs/architecture/` 的 background-tasks、tool-approvals）。
  - **Petri＋Culture**：add-on 是獨立 repo、各自發版的簽章套件（ZIP＋SHA-256＋Ed25519），經 MCP stdio 接上宿主；正式版一律在 OS 沙盒執行（macOS `sandbox-exec`、Windows AppContainer），沒有沙盒就拒絕啟動（`docs/architecture/security.md`）。
  - **Gateway**：雲端的帳號、模型轉接與計量、雲端工作入口；模型金鑰只在 Gateway，桌面端用登入拿到的權杖（ghost-desktop README「模型…一律經過 Ghost 雲端閘道」）。
- 規模數字：
  - Agar 產品 repo：6,399 個 commit、其中非 merge 4,354（`git rev-list --count [--no-merges] HEAD`，d7f4d4d15）；約 7 週（2026-10-09～11-29）。
  - Agar `src/` 的 TypeScript：1,149 個檔、約 12.3 萬行（`git ls-files 'src/**/*.ts' 'src/**/*.tsx' | xargs cat | wc -l` = 122,901）。
  - Agar `tests/` 834 個檔（`git ls-files 'tests/**' | wc -l`）；ADR 資料夾 35 個檔（`ls docs/adr | wc -l`，含 README）。
  - Agar 版本 1.0.70（`package.json`）。
  - 我在 Agar 產品 repo：46 個非 merge commit、186 檔次、+8,144／−416 行（`git log --author=LiuWilson00 --no-merges --shortstat` 加總）、13 個 PR 合併。
  - ghost-desktop：main 1,088 個 commit（2026-10-09～11-17）；`src/` TypeScript 約 10 萬行（99,671）；我在分支 86 個 commit。
  - shifu：500 個 commit；後端 Python 約 4.8 萬行（47,697）。（非我所寫）
  - 使用者數、安裝數、客戶數：待確認（不從程式碼推）。
- 亮點功能：
  - 滑過小鬼就能打字交代、雙擊用說的；成果是可編輯文件與可拖出的實際檔案（ghost-desktop README）。
  - 背景同時處理多件工作，需要人決定時以卡片浮在小鬼旁等回答（`agar/PRODUCT.md`「行為決定」）。
  - 權限由使用者掌握：預設每件會改東西的事先問；送出、付款、刪除類的網頁點擊要先同意（同上）。
  - add-on（Culture）簽章、沙盒、可獨立更新；支援 Node 與原生執行檔兩種 runtime（ADR 0040，我參與）。
  - 加工分析 app：STEP → 做法、夾治具、刀路、切削模擬、成本，全部本機計算、不用模型金鑰（shifu README）。
- 素材清單：（對應 `src/content/media/ghost.ts`）
  - `panel-chat`（封面）：對話面板，回覆＋成果卡＋背景工作進度。
  - `desk-ghost`：桌面角落的小鬼展開工作、回覆與輸入框。
  - `result-draft`：對話與成果（報價回信草稿）並排。
  - `toolbox`：應用程式（add-on）清單。
  - `settings-permissions`：設定的權限與網路頁。
  - `machining-toolpath`：加工分析的刀路模擬（shifu）。
  - `flow-hover`（影片 10 秒）：滑過小鬼展開、移開收起。
  - `flow-toolpath`（影片 10 秒）：加工分析播放切削模擬。
  - 全部是 demo 資料：Ghost 畫面用 repo 內建的 `dev-mock.ts`（只起 renderer，沒有登入、沒有模型呼叫）；toolbox 的清單是擷取腳本用 `page.route` 回的假資料（名稱取自產品真的有的功能類型，版本號是假的）；shifu 用 repo 的範例零件。mock 裡像真實公司／真人的字已在截圖前換掉。
  - 注意：`desk-ghost` 與 `flow-hover` 的深色背景是擷取時墊的桌布（產品是透明視窗）；toolbox 與設定兩張把面板上方的「需要注意」卡片區藏掉了；shifu 沒有深色主題所以是淺色。
- 需要插圖：否（截圖足夠）。仍附主題插圖 brief：桌面上的半透明小鬼，旁邊疊著輸入框、進度卡、成果卡，資料從工程圖視窗流進小鬼再流到成果；另一張架構圖畫 Interface → Agent → Petri（內含數個 Culture，標 MCP stdio、sandbox、signed package）→ Gateway（雲）。全文在 `src/content/media/ghost.ts` 的 `illustrationBrief`。
- 可公開程度：**masked**（公司的產品、repo 私有、還在開發中；名稱「Ghost」可以放，畫面只用 demo 資料，不放連結）。另外兩件事要避開：①ghost-desktop 分支上的客戶 PoC 有真實客戶名，文案只能寫「某製造業客戶」；②Ghost 的行為規則寫明不對外透露架構、模型與供應商（`agar/PRODUCT.md`「行為決定」），case study 寫到模型供應商、內部模組名（Petri／Culture）前**請先跟公司確認**。
- 建議 tier：**featured**（星球已定「霧行星」#C9B8FF；畫面完整、題材是桌面 AI 代理）。但文案要誠實站在「貢獻者」的位置：主軸建議寫我做的兩塊——原生 add-on runtime＋開發者工具鏈、本機雲端替身與一鍵開發環境——而不是整個產品。如果使用者認為參與比重不夠撐一顆星球，可降 archive。
