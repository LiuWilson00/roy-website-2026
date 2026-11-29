# CADASU Pro（slug: cadasu-pro）

> 查證版本：repo `kame-taro-pro`，`origin/dev` @ `df94a148d7`（2026-11-29）。副本在 `worktrees/_sources/kame-taro-pro`，下面的 git 指令都在這份副本跑。
> **注意：這份 repo 是淺複製（shallow，`.git/shallow` 有 26 筆邊界）**，看得到的歷史從 2026-06-12 起；更早的 commit 數與專案真正的起始日查不到。
> 名稱：repo 與文件一律稱「CADASU Pro」（內部代號 kame-taro-pro／龜太郎）；上層 `remotenc/CLAUDE.md` 把舊的 CADASU SaaS 稱為「v2／OSLO」。「CADASU v3」這個叫法在 repo 內沒找到——**待確認**對外要不要用 v3。

- 一句話：給製造業的本機檔案 AI 助理——不把檔案上傳到外部，就能用自然語言找工程圖、報價與 SOP，並直接在同一個桌面 app 裡編圖框、做品檢表、跑報價流程。（出處：`package.json` description「Local file AI assistant for manufacturing — chat with your engineering drawings, quotes, and SOPs」、`PRODUCT.md` Product Purpose）

- 給誰用：製造業公司內部的工程、業務、品保人員；九成以上用 Windows、少數 Mac。（出處：`PRODUCT.md` Users）

- 問題：加工廠的工程圖、報價單、SOP、往來信件散在本機與網路磁碟，找「上次做過的那張圖／當時報多少」靠人記；圖面又不方便上傳到外部服務。舊版 CADASU SaaS（v2）是雲端 Web 架構，Pro 改成桌面 app＋本機索引，檔案留在使用者電腦上，AI 只透過雲端代理呼叫模型。（前半出處：`PRODUCT.md`；「為什麼從 v2 改成 Pro」是推斷，**待確認**）

- 我的角色與負責範圍：（推斷，待確認）主要開發者之一，全端。
  - git 作者 `Roy Liu <（公司信箱）>`／`royliu1992`（三個身分合計）7,893 個 commit（含 merge）／6,491 個（不含 merge），是 23 個作者身分中最多的；全 repo 可見歷史 21,484 個（含 merge）／16,282 個（不含 merge）。（`git shortlog -sne HEAD`、`git log --no-merges --author='（公司信箱）\|royliu1992' --oneline | wc -l`、`git rev-list --count [--no-merges] HEAD`）
  - 改動檔案分布（不含 merge，以檔案異動次數計）：`src/renderer`（React UI）11,049、`sidecar`（本機 Python）10,826、`apps/cloud-api` 8,867、`apps/admin-web` 2,715、`src/main`（Electron 主程序）937、`apps/doctor` 666、`apps/inference-service` 432、`tools/erp-probe` 404、`infra` 338、`e2e` 271。（`git log --no-merges --author=… --name-only --format=` 依頂層目錄統計）
  - commit scope 前幾名：sidecar 1,118、cloud-api 451、renderer 316、keyin（自動打單）226、admin-web 205、drawing-editor 164、i18n 137、piranha（圖檔比對）133、workbench 117、inspection（品檢表）111、line 105。（同上，取 `type(scope)` 的 scope 統計）
  - 職稱、是否為技術負責人、哪些模組是從零做起：**待確認**（git 看不出來）。

- 團隊規模：待確認。git 有 23 個作者身分，去掉同一人的多個信箱與 bot 後，人類開發者約 7–8 人（推斷）。（`git shortlog -sn HEAD | wc -l`）

- 時間：可見歷史 2026-06-12 → 2026-11-29，仍在開發（擷取當天還有 merge）。使用者的 commit 每月：06 月 349、07 月 641、08 月 794、09 月 1,593、10 月 2,015、11 月 1,099。真正起始日**待確認**（淺複製）。（`git log --format=%ad --date=short | tail -1`、`git log --no-merges --author=… --date=format:%Y-%m`）

- 技術棧：
  - 桌面端：Electron 33、React 18、TypeScript 5.6、Vite 5（electron-vite）、Tailwind CSS 3、Konva（2D 圖面註記）、Three.js／react-three-fiber（3D）、pdf.js、Univer（試算表）、@xyflow/react（流程編輯）、i18next。（根目錄 `package.json`）
  - 本機 sidecar：Python、FastAPI、SQLCipher（加密的本機索引庫）、claude-agent-sdk（聊天 agent 跑在 sidecar）。（`sidecar/pyproject.toml`、`docs/local-dev.md` §2）
  - 雲端：FastAPI＋SQLAlchemy（async）＋PostgreSQL、Alembic；自建分類模型服務（inference-service）、OCR 服務、WebSocket relay。（`apps/cloud-api/pyproject.toml`、`docs/architecture.md` §2）
  - 基礎設施：AWS Fargate、RDS、SQS、S3、Lambda（CAD 轉檔）、CloudFront、CloudWatch，Terraform 管理。（`docs/architecture.md`、`docs/local-dev.md` §1、`infra/terraform/`）
  - 測試：Vitest、pytest、Playwright（驅動真實 Electron＋sidecar＋cloud-api 的 e2e）。

- 架構重點：
  - 三層：Electron app（renderer＋main＋本機 Python sidecar）→ cloud-api（認證＋LLM 代理）→ 第三方模型／OCR。**客戶端不持有任何第三方 API key**，LLM／OCR／embedding 全走雲端代理，方便集中管金鑰、計量與換模型。（`docs/architecture.md` §1）
  - 檔案索引、搜尋、檔案 bytes 在本機 sidecar；專案、報價、公司設定、對話等業務資料是 cloud-only，renderer 直連 cloud-api。（`docs/architecture.md` §1 注意事項）
  - 「sidecar-optional」：登入與身分不經 sidecar，本機行程掛掉時 app 仍開得起來、聊天降級走雲端。（`src/renderer/src/contexts/AuthContext.tsx` 檔頭註解、`docs/architecture.md`）
  - 租戶隔離：換公司時 sidecar 以分區（partition）重啟，renderer 的閘門要求 sidecar 對齊目前登入者才放行。（`src/preload/index.ts` `partitionRelaunch` 註解、`src/renderer/src/lib/api/sidecarGate.ts`）
  - monorepo：桌面端、sidecar、cloud-api、admin-web、inference／OCR 服務、relay、診斷工具 doctor、Terraform 都在同一個 repo。（`docs/architecture.md` §2）
  - 與舊版完全分家：不同 userData、不同 git 歷史，不維持向後相容。（`docs/architecture.md` §2「legacy 在哪裡？」）

- 規模數字：
  - commit：21,484（含 merge）／16,282（不含 merge），區間 2026-06-12 → 2026-11-29（淺複製可見範圍；`git rev-list --count HEAD`、`--no-merges`）
  - 版控檔案 10,075 個。（`git ls-files | wc -l`）
  - 程式行數（含空行與註解，不含測試檔的 TS／TSX；Python 為 `src/` 下全部）：`src/` TypeScript 約 34.3 萬行、sidecar Python 約 35.5 萬行、cloud-api Python 約 22.8 萬行。（`git ls-files … | xargs cat | wc -l`）
  - 測試檔：前端（`src/**/*.test.ts(x)`）873 支、sidecar（`sidecar/tests/**/test_*.py`）1,385 支、cloud-api（`apps/cloud-api/tests/**/test_*.py`）914 支。是「檔案數」不是測試案例數；案例數**待確認**（沒跑整包測試）。（`git ls-files` 計數）
  - 資料庫 migration 497 支。（`ls apps/cloud-api/alembic/versions/*.py | wc -l`）
  - 介面語系 8 種：zh-TW、en、ja、ko、th、vi、id、de。（`ls src/renderer/src/locales`）
  - 可部署單元：`apps/` 下 8 個（cloud-api、admin-web、inference-service、ppocr-service、relay、doctor、model-lab、model-registry〔已退役〕）、`tools/` 下 8 個。（`ls apps tools`）
  - CI workflow 39 支。（`ls .github/workflows | wc -l`）
  - 內建 AI 員工 7 位（龜太郎、佛佛、采采、漢尼拔、歐塔、克莉絲、庫柏力克）。（`sidecar/src/kame_taro/agent/employees.py`）
  - 客戶數、使用者數、索引檔案量、營收：**待確認**（repo 文件有提到舊版客戶家數，屬內部營運數字，沒寫進來）。

- 亮點功能：
  - 用自然語言找檔與問答：關鍵字＋語意搜尋，AI 回覆附來源、可直接在右側開圖。（`PRODUCT.md`；截圖 `chat-drawing`）
  - 本機資料夾索引管線：掃描 → OCR → 文件分類 → 向量化，工程圖／報價／SOP／訂單分類。（`docs/indexing-pipeline.md`、`docs/local-dev.md` 降級表）
  - 多位各有專長的 AI 員工（業務助理、品保、圖檔比對、ERP 分析…），由後台控管工具權限。（`agent/employees.py`、`docs/architecture.md` AgentBuilder 說明）
  - 圖面編輯器：圖框替換、球標與尺寸註記、品檢表產生。（`docs/architecture.md` DrawingEditor、`docs/cadasu-balloon-*.md`、`docs/drawing-editor-frame.md`）
  - 圖檔比對（淺比對／深比對，差異框可從回覆連回圖面定位）。（`docs/architecture.md` §3.1 圖面淺比對段）
  - 報價專案工作流：詢價進件（含 email 自動進件）→ 評估 → 報價 → 轉訂單，可生成報價單。（`src/renderer/src/lib/api/projects.ts` `ProjectStatus`；截圖 `quote-list`、`quote-detail`）
  - ERP 自動打單（keyin）與相似圖搜尋、CAD 轉檔、文件翻譯等。（`docs/keyin.md`、`docs/similarity-pipeline.md`、`docs/dwg-editor.md`）

- 素材清單：（對應 `src/content/media/cadasu-pro.ts` 的 id；全部是 mock 出來的虛構資料）
  - `chat-drawing`（封面）—`01-chat-drawing.webp`：對話主畫面＋右側工程圖預覽
  - `drawing-library`—`02-drawing-library.webp`：檔案管理的工程圖縮圖牆＋預覽
  - `quote-list`—`03-quote-list.webp`：報價專案列表
  - `quote-detail`—`04-quote-detail.webp`：報價專案明細（品項、單價、小計）
  - `flow-find-drawing`—`05-flow-find-drawing.mp4`＋`.poster.webp`：搜尋「法蘭」→ 點開圖面（9.4 秒）
  - 畫面是淺色：產品沒有深色主題的切換入口。

- 需要插圖：否（截圖足夠）。仍附主題插圖 brief：一張被掃描點亮的法蘭盤工程圖在中央，左邊本機資料夾經 sidecar（本機索引）到 cloud-api（LLM 代理）的資料流，右邊對話氣泡與帶來源引線的回覆卡；完整描述見 `src/content/media/cadasu-pro.ts` 的 `illustrationBrief`。

- 可公開程度：masked（理由：公司的商業產品、repo 為 `UNLICENSED` private；產品名可以寫，但畫面只能用 demo 資料、不放連結、不寫客戶名與客戶家數。架構與規模數字來自內部 repo，對外寫到哪個細度建議由使用者確認）。

- 建議 tier：featured
