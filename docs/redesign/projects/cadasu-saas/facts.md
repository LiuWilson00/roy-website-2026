# CADASU SaaS（v2，內部代號 OSLO）（slug: cadasu-saas）

> 資料版本：`OSLO-frontend` origin/dev `f2bc9516`（2026-10-20）、`OSLO-backend` origin/dev `c7eb63de`（2026-11-18）。
> 副本在 `worktrees/_sources/OSLO-frontend`、`worktrees/_sources/OSLO-backend`（`git clone --local` 後取原 repo 已抓到的 origin/dev，沒有連遠端）。
> 下面的「git 指令」都是在這兩個副本裡跑的。客戶名一律不寫。

- 一句話：給製造業用的雲端工程圖管理平台——上傳 PDF／DWG／DXF 後 AI 自動讀圖框與尺寸標註、產生品檢表、找相似圖、比對版次差異，並能用對話操作圖庫。
  - 出處：`~/Desktop/Projects/remotenc/docs/architecture.md`「平台簡介」；前端 PWA manifest 名稱「CADASU Drawing Management System」（`OSLO-frontend/vite.config.ts`）。

- 給誰用：製造業（機械加工、零件廠）的業務／報價、品管、採購與工程人員；以公司（Business）為單位開通，依方案（Tier）決定可用模組。
  - 出處：`docs/architecture.md`；`OSLO-backend/api/models.py` 的 `Module`／`Tier`／`Business`；`docs/cadasu-v2/local-dev.md`「實驗功能閘門」。
  - 實際客戶數、付費家數：待確認。

- 問題：加工廠的工程圖散在各人電腦與信箱，報價時找不到「以前做過的類似件與當時價格」；品檢表要人工一個一個抄尺寸與公差；客戶改版時要肉眼比對兩張圖哪裡不同；外語圖面與英制尺寸要人工翻譯換算。
  - 出處：由產品功能反推（相似圖搜尋、品檢表、版次比對、翻譯、公英制轉換都是一級功能，見 `OSLO-frontend/src/Routes/ProtectedRouters.tsx`、`public/locales/zh-TW/common.json`）。（推斷，待確認）

- 我的角色與負責範圍：全端工程師（前端 React＋後端 Django 都有提交）。（推斷，待確認）
  - git 作者 `Roy Liu`（公司信箱）：前端 302 個非 merge commit／全部 2,380（約 12.7%，作者依單一作者身分排第 2）；後端 330／3,086（約 10.7%，排第 4）。指令：`git shortlog -sne --no-merges HEAD`、`git rev-list --count --no-merges HEAD`。
  - 參與期間：2026-02-24 起；前端最後一筆 2026-07-29、後端 2026-09-17；高峰在 2026-04～05（前端 4 月 93、5 月 161；後端 4 月 103、5 月 93）。指令：`git log --no-merges --author=<我的公司信箱> --format=%ad --date=format:%Y-%m | sort | uniq -c`。
  - 從 commit 主題歸納的負責範圍（`git log --no-merges --author=<我的公司信箱> --format=%s`）：
    1. **角色與資源權限系統**：後端 `Role`／ResourcePermission 模型、PermissionManager 群組、view 與 ProChat 工具的權限檢查；前端設定頁（帳號管理、角色管理）與 AuthProvider 整合。（截圖 `access-control` 就是這塊）
    2. **專案／訂單管理模組（orders）**：後端 Order CRUD 模型與 API；前端列表、建立、詳情頁改版、狀態列、項目卡片、估價 UI。屬 Dev Tier 實驗功能。
    3. **Email 整合**：SES 收信 → Lambda 解析 → Django webhook → AI 解析成訂單訊息；白名單、已讀追蹤、Channels 即時推送、收件匣與設定頁。
    4. **圖面編輯器 UI 優化**（GEN-3398／3399 系列）：頂欄與分頁縮減、可收合面板、框選模式互動、浮動工具列。
    5. **品檢表**：公司品牌 hook、多家客戶的客製化品檢表模板處理器（客戶名不寫）。
    6. **轉檔**：DWG／DXF 改走自架轉檔引擎、公司層級的引擎切換與彩色預覽開關。
    7. 其他：STEP 檔解析（材質擷取、重量估算）、多頁 PDF 比較的後端 API 與頁面配對、工程圖自動翻譯、上傳大小上限、observability 修正、CSM Dashboard API。
  - 平台早期的核心（上傳管線、YOLO 標註、相似圖、ProChat 初版）在我加入前就有（首個 commit 2024-08-27），不是我做的。（推斷，待確認）

- 團隊規模：待確認。git 作者去掉重複身分與機器帳號後約 10–12 人（`git shortlog -sne --no-merges HEAD` 人工去重：前端 17 個 email、後端 30 個 email，其中多個是同一人的不同信箱或 EC2 `ubuntu@…` 帳號）。（推斷，待確認）

- 時間：2024-08（兩個 repo 首個 commit 都是 2024-08-27，`git log --reverse --format=%ad --date=short | head -1`）～ 現在（legacy 維護中；主力已轉到 v3）。我參與的期間 2026-02 ～ 2026-09。
  - 「legacy 維護中」出處：`~/Desktop/Projects/remotenc/CLAUDE.md`「兩個產品」表、`docs/cadasu-v2/local-dev.md` 開頭。

- 技術棧：
  - 前端：React 18、TypeScript、Vite 5、Tailwind CSS 3、Flowbite React、Konva／react-konva（圖面編輯器）、Zustand、TanStack Query、react-router 6、react-i18next（5 種語系）、three.js／@react-three/fiber＋occt-import-js（STEP 3D 預覽）、Streamdown（AI 回覆 markdown）、vite-plugin-pwa、Sentry。出處：`OSLO-frontend/package.json`。
  - 後端：Python 3.12、Django 5.1、Django REST Framework、Celery 5（priority／io／broadcast 多佇列＋beat）、Channels＋Daphne（WebSocket）、SSE、PostgreSQL 16＋pgvector、Redis 7、AWS S3（本機可換 MinIO）、SQS、Lambda、SES；OpenAI Agents SDK、Google Gemini（google-genai）、LangSmith；PyMuPDF、OpenCV、pytesseract、ultralytics（YOLO）、transformers／torch。出處：`OSLO-backend/pyproject.toml`、`docs/architecture.md`。
  - 影像處理服務（獨立 repo `image-processing-server`）：Python、YOLO、CLIP、OpenCV、Tesseract。AI 語意搜尋服務（`cadasu-ai-service`，文件標示已棄用）：FastAPI、LangChain。出處：`docs/architecture.md`、`docs/cadasu-v2/local-dev.md`。
  - 部署：EC2／docker（`remotenc/CLAUDE.md`）；本機 Docker Compose 11 個服務（`docs/cadasu-v2/local-dev.md`）。套件管理 pnpm＋uv。

- 架構重點：
  1. **多租戶**：`User → Business → Tier → Modules（M2M）`。每家公司一個 Business，資料以 Business 隔離；方案（Tier）掛模組（Module），前端用 `PageShowByPermission` 依 `GET /api/v1/auth/module-permissions` 回的 module／model／resource 權限決定路由與選單；新功能先只開給 Dev Tier。公司層級還有圖框、浮水印、上傳上限、轉檔引擎、AI 設定等開關。出處：`docs/cadasu-v2/local-dev.md`、`api/models.py`、`src/Routes/ProtectedRouters.tsx`、`src/context/AuthProvider.tsx`。
  2. **上傳到分析的非同步管線**：瀏覽器拿 presigned URL 直傳 S3 → 後端丟任務進佇列（Redis／SQS）→ 影像處理服務依序做格式轉換（PDF／DWG／DXF → PNG）、YOLO 區段偵測＋CLIP 嵌入、YOLO 標註偵測，每步用 HTTP 回呼後端 → Celery 任務叫 LLM 解讀標註內容 → 結果經 SSE 推回前端。出處：`docs/architecture.md`「工程圖上傳 → 分析完成的完整流程」。
  3. **相似圖搜尋**：圖面區段的 CLIP 向量（512 維）存 pgvector，餘弦相似度取候選，再用 LLM 驗證（可選）。出處：`docs/architecture.md`。
  4. **ProChat（智能助手）**：WebSocket 雙向串流，後端是 OpenAI agent，帶一組工具（找相似圖、比對、翻譯、轉廠內圖框、公英制轉換、產生品檢表、查價格紀錄、語意搜尋…）；工具結果可以把右側面板打開到對應的圖面／列表。前端 tool 型別見 `src/adapters/chat/types.ts`（19 種 tool）。
  5. **圖面編輯器**：Konva 畫布，圖層有標註、球標、翻譯文字、印章、廠內圖框、重點標註高亮；球標可框選、群組拖移、依位置重排。出處：`src/components/image-editor/`、`src/components/pro-chat/BalloonTab.tsx`。
  6. **即時三通道**：REST（CRUD）、WebSocket（對話）、SSE（任務狀態）。出處：`docs/architecture.md`「通訊方式」。
  7. **安全**：session＋CSRF、`X-Device-ID` 裝置登入控管、浮水印、截圖／失焦保護、依角色限制價格／附件／下載原圖。出處：`docs/cadasu-v2/local-dev.md`、`src/types/type.d.ts`（`BusinessType`、`UserType`、`ResourcePermissions`）。

- 規模數字：（每個數字後面是出處；副本版本見檔頭）
  - 前端 commit 3,584（含 merge）／2,380（非 merge）——`git rev-list --count [--no-merges] HEAD`
  - 後端 commit 4,866（含 merge）／3,086（非 merge）——同上
  - 開發期間 2024-08-27 起，約 27 個月——`git log --reverse`
  - 前端 `src/` 530 個 `.ts`／`.tsx` 檔、91,754 行——`find src -name '*.ts' -o -name '*.tsx' | wc -l`、`… | xargs cat | wc -l`
  - 前端頁面檔 108 個（`src/pages/**.tsx`，含頁面內子元件）、元件檔 204 個（`src/components/**.tsx`）——`find … | wc -l`
  - 前端路由 `path` 定義 48 處（`grep -c "path:" src/Routes/*.tsx src/App.tsx`：28＋16＋2＋2，含巢狀子路由）
  - 前端呼叫到的不同 API 路徑 129 條——`grep -rhoE "/api/v[0-9]/…" src | sort -u | wc -l`（把 `${…}` 參數歸一後）
  - 後端 URL pattern 167 條——`grep -c "path(" api/urls.py`
  - 後端資料模型 52 個——`grep -cE "^class \w+\((MyModel|models\.Model|SoftDeleteModel)" api/models.py`
  - 後端 migration 編號到 0338——`ls api/migrations | grep '^0' | tail -1`
  - 後端 Python 122,953 行（不含 migrations）——`find . -name '*.py' -not -path '*/migrations/*' | xargs cat | wc -l`
  - 後端測試函式 1,497 個——`grep -rn "def test_" api/tests tests | wc -l`
  - 介面語系 5 種（zh-TW、en、ja、de、vi）——`ls public/locales`
  - 本機開發環境 11 個容器——`docs/cadasu-v2/local-dev.md`
  - ProChat 工具 19 種——`src/adapters/chat/types.ts` 的 `ToolType`
  - 使用者數、公司數、圖面張數、辨識準確率、節省工時：待確認（repo 裡查不到，需要使用者提供或從營運後台查）。

- 亮點功能：
  1. 品檢表：AI 偵測尺寸標註 → 自動編球標 → 匯出品檢表（支援公司自訂模板）。
  2. 相似工程圖搜尋：以圖找圖，結果帶出該相似件最近的詢價紀錄。
  3. 智能助手 ProChat：對話裡直接找圖、比對、翻譯、轉圖框、產品檢表，回覆串流、工具步驟可展開。
  4. 版次比對：兩張圖並排，AI 列出每處尺寸差異；支援多頁 PDF 配對。
  5. 讀圖框：圖號、品名、材質、表面處理等自動成為欄位，欄位顯示可依公司設定。
  6. 圖面工具：翻譯工程圖、公英制轉換、套用廠內圖框、遮蔽原圖框、蓋章、浮水印下載。
  7. 角色權限：依角色控管價格、附件、圖面檢視與下載等級。
  8. 供應商管理＋詢價／報價紀錄；訂單與 Email 自動解析（實驗功能）。

- 跟 v3（CADASU Pro，桌面版）的關係：v2 是雲端 SaaS（檔案上傳到雲端處理）；v3（repo `kame-taro-pro`）是之後重做的 Electron 桌面版，local-first、不上傳檔案，AI 經雲端 API 代理。兩者是獨立 codebase、不共用程式碼；目前主力是 v3，v2 進入維護。品牌同為 CADASU。
  - 出處：`~/Desktop/Projects/remotenc/CLAUDE.md`「兩個產品」表。
  - v3 是否沿用 v2 的模型／演算法經驗、客戶是否從 v2 遷到 v3：待確認。

- 素材清單：（對應 `src/content/media/cadasu-saas.ts` 的 id；全部是 mock 假資料）
  | id | 檔案 | 內容 |
  |---|---|---|
  | `inspection-sheet`（封面） | `01-inspection-sheet.webp` | 品檢表：圖上球標＋右側尺寸／公差表 |
  | `drawing-library` | `02-drawing-library.webp` | 工程圖管理：縮圖卡片牆、搜尋、上傳 |
  | `ai-assistant` | `03-ai-assistant.webp` | 智能助手：找相似圖＋整理詢價的回覆 |
  | `drawing-info` | `04-drawing-info.webp` | 圖面＋AI 讀出的工程圖資訊欄位 |
  | `revision-compare` | `05-revision-compare.webp` | 版次比對：兩版並排、差異清單、AI 總結 |
  | `access-control` | `06-access-control.webp` | 設定：帳號與角色有效權限（我負責的模組） |
  | `flow-ai-search` | `07-flow-ai-search.mp4`＋`.poster.webp` | 錄影 11 秒：在助手輸入問題 → 工具步驟 → 串流回覆 |
  - 產品只有淺色主題，所以截圖是淺色。
  - 圖上的工程圖是擷取腳本畫的合成圖（法蘭、軸、座板、襯套），標註框、球標、差異框的座標也來自同一個產生器；公司「示範精密工業」、人名、供應商、價格全是虛構。

- 需要插圖：否（截圖足夠）。仍替 MW-6 準備了主題插圖與架構圖的說明，見 `media/cadasu-saas.ts` 的 `illustrationBrief`：一張工程圖經三段管線（轉檔 → YOLO 偵測 → CLIP 向量）進到雲端，尺寸逐一亮起長出球標、匯成品檢表；雲下三個租戶方塊表示多租戶；角落一個對話泡泡代表 AI 助手。

- 可公開程度：masked（公司內部產品、原始碼私有；品牌名 CADASU 是對外產品名可以寫，但畫面只用 demo 資料，不放連結；客戶名、客製模板的客戶一律不寫）。
  - 對外網域（cadasu.com）能不能放連結：待確認（放了就要改成 public）。

- 建議 tier：featured（跟 cadasu-pro 同一個 `system: 'cadasu'`，當雙星的伴星；case study 建議聚焦我實際負責的權限系統、訂單／Email 整合、編輯器優化，平台既有的 AI 管線當背景交代）。
