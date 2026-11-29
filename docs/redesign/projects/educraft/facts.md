# EduCraft 數位教科書編輯平台（slug: educraft）

> 來源版本：`/Users/weiliu/Desktop/Projects/educraft` 的 `dev` 分支 `b40420e`（2026-03-28），以 `git clone --local` 複製到 `worktrees/_sources/educraft` 後查證。原 repo 主 checkout 有 1 個未 commit 改動，沒有動它，也沒有 `git pull`（用本地最新）。

- 一句話：給老師用的數位教科書平台前端——在瀏覽器裡用畫布編輯器排課本頁面（文字、圖案、畫筆、圖片、影片、聲音、嵌入網頁），再用閱讀模式上課。
- 給誰用：國中小老師（編輯自編教材、閱讀課本）、學生（只能閱讀）、管理員。出處：`CLAUDE.md` 的 User Roles（ADMIN／TEACHER／STUDENT）、`src/components/textbook/TextbookCard.tsx`（學生不能編輯或建立自編）。實際客戶與使用學校：待確認。
- 問題：出版社的課本是固定的，老師想改編、補充多媒體時沒有工具；需要一個能「從現成課本複製一份自編教材 → 逐頁在畫布上改 → 分享給其他老師 → 上課直接播放」的網頁編輯器（推斷自功能與 `docs/specifications/`，待確認實際的需求背景）。
- 我的角色與負責範圍：前端主要開發者，幾乎獨力完成整個前端（推斷，待確認）。依據：`git shortlog -sne HEAD` → LiuWilson00 156／158 筆（兩個 email 合計 154＋2），另一位 eKL016 2 筆（`git log --author=eKL016`：GitHub Actions 部署 workflow、basePath `/view` 設定）。範圍涵蓋登入、書櫃、單元編輯、畫布編輯器、閱讀模式、與 Host App 的 postMessage 整合、依規格文件串接後端 API。後端不在這個 repo（`src/lib/api.ts` 註解寫真實 API 是外部服務；repo 內只有 Next API Routes 當 mock），後端是誰做的：待確認。
- 團隊規模：待確認。git 上看到 2 位 committer（我＋1 位負責部署／整合設定的夥伴）；設計稿來自 Figma（`src/types/index.ts` 註解「對齊 Figma 設計稿」），設計與後端人數待確認。
- 時間：2025-11-09 ～ 2026-03-28（`git log --format=%ad --date=short` 的最早與最晚）。每月 commit 數：2025-11 19、2025-12 66、2026-01 43、2026-02 25、2026-03 5（`git log --date=format:%Y-%m | sort | uniq -c`）。是否仍在進行：待確認。
- 技術棧：Next.js 16（App Router）、React 19、TypeScript、Fabric.js 6（畫布）、Zustand 5、Ant Design 5、@dnd-kit（頁面與單元拖曳排序）、react-rnd（HTML 覆蓋層拖曳縮放）、GSAP、modern-screenshot（頁面縮圖）、SCSS Modules＋Tailwind CSS 4、pnpm。出處：`package.json`、`CLAUDE.md`。部署：GitHub Actions → EC2（`.github/workflows/`）。
- 架構重點：
  - **規格驅動開發**：先寫 `docs/specifications/`（API、資料模型、前端頁面、設計系統）再實作；前後端規格解耦，前端先用 Next API Routes 當 mock server（`src/app/api/**` 21 支 route，`find src/app/api -name route.ts | wc -l`），之後切到真實後端（`NEXT_PUBLIC_API_BASE_URL`）。
  - **版型＝多張畫布**：一頁由版型切成 1～6 個區塊，每個區塊是一張獨立的 Fabric 畫布（`src/data/mock/canvas-templates.ts`、`src/lib/templateConverter.ts`）；邏輯寬度固定 2400，依欄寬比例換算，讓不同版型下文字與圖片比例一致（`src/types/template.ts` 的 `calculateCanvasLogicalSize`）。版型選單有 9 種（`PageTemplateKey` enum，`src/types/index.ts`）。
  - **畫布＋HTML 覆蓋層**：影片、YouTube、聲音、嵌入網頁不是畫在 canvas 上，而是疊在畫布上的 HTML 層（`HtmlLayer`，`src/types/canvas.ts`；`src/components/canvas-editor/HtmlLayersRenderer.tsx`）。
  - **編輯器基礎設施**：每張畫布各自的快照式 Undo／Redo（`src/lib/canvasHistory.ts`）、剪貼簿（`canvasClipboard.ts`）、自動儲存與同步（`syncManager.ts`）、平移縮放（`useCanvasPanZoom.ts`）、鍵盤快捷鍵（`useCanvasKeyboardShortcuts.ts`）、自訂控制點與線段／箭頭（`fabricControlsCustomization.ts`、`fabricLineControls.ts`、`fabricArrowFactory.ts`）。
  - **點擊效果**：物件可設定「點擊後」的動作（顯示／隱藏、播放影片、開 YouTube 彈窗等），型別設計成可擴充的 trigger＋actions（`ClickEffect`，`src/types/canvas.ts`）。
  - **嵌入 Host App**：整個前端跑在 `/view` basePath 下，被另一個 Host App 以 iframe 嵌入，用 postMessage 協定同步換頁、側邊欄、登入 token、收藏狀態（`src/lib/postMessage/**`、`AuthTokenBroadcaster.tsx`、`FavoriteStatusListener.tsx`）。Host App 是什麼產品：待確認。
  - 雙 token 登入（access 15 分鐘／refresh 7 天，自動 refresh 重試；`src/lib/api.ts`、`CLAUDE.md`）。分類式 logger（`src/lib/logger.ts`）。
- 規模數字：
  - 158 commits（`git rev-list --count HEAD`）。
  - 約 4.5 個月（2025-11-09 ～ 2026-03-28，同上）。
  - 189 個 TS／TSX 檔（`git ls-files 'src/**/*.ts' 'src/**/*.tsx' | wc -l`）；扣掉 `src/data/mock` 後約 3.8 萬行（`… | grep -v src/data/mock | xargs wc -l` → 38,335）；SCSS 約 1.1 萬行（11,240）。
  - 77 份 Markdown 文件在 `docs/`（`find docs -name '*.md' | wc -l`）。
  - 9 種頁面版型（`PageTemplateKey`）。
  - 使用者數、學校數、教材數、上線狀態：待確認（repo 裡查不到）。
- 亮點功能：
  - 畫布編輯器：文字、圖案（矩形／圓／三角／星形／線段／箭頭）、畫筆、圖片、影片、聲音、網頁嵌入、收藏庫；選取物件自動帶出對應的屬性抽屜與浮動工具列（圖層上下、點擊效果、複製、剪下、刪除）。
  - 9 種版型、頁面縮圖列（拖曳排序、新增、刪除）、縮放控制、自動儲存。
  - 書櫃：數位教科書／共享教材／自編教材三個分頁，依科目分組；從現成課本「建立自編」（clone）、改封面、改名、開關共享。
  - 單元樹（章／節）編輯與拖曳排序。
  - 閱讀模式（預覽）：唯讀呈現、換頁、播放影片／YouTube／聲音／網頁。
  - 「AI 搜尋」入口（最後幾筆 commit 有 "integrate AI assistant functionality"；實際做到什麼程度：待確認）。
- 素材清單：（對應 `src/content/media/educraft.ts`）
  - `editor-canvas`（封面）— 01-editor-canvas.webp：畫布編輯器，選取物件＋圖案抽屜＋頁面縮圖列。
  - `bookshelf` — 02-bookshelf.webp：書櫃，依科目分組。
  - `editor-templates` — 03-editor-templates.webp：版型選擇視窗。
  - `preview` — 04-preview.webp：閱讀模式。
  - `flow-drag` — 05-flow-drag.mp4（＋poster，10.4 秒）：在畫布上拖曳物件。
  - 全部是 demo 資料：教材內容（月相單元）、課本名稱、版本名（青禾版／木棉版）、封面、使用者（示範老師／示範國小）都是擷取腳本裡寫的虛構資料。產品只有淺色主題。
- 需要插圖：否（截圖足夠）。主題插圖建議：一張被虛線切成版型區塊的課本頁面畫布，上面有文字、月相圖形、圖片框、播放鍵等線稿物件，其中一個被選取（控制點＋浮動工具列＋尺寸標註），左側工具列、下方頁面縮圖列，虛線資料流從物件 → 自動儲存 → 閱讀模式（完整敘述在 media 檔的 `illustrationBrief`）。
- 可公開程度：masked（接案／合作案，remote 是他人的 GitHub 帳號底下的 private repo；客戶名稱、產品是否已上線、能否公開連結都待確認。畫面只用 demo 資料、不放連結。產品名「EduCraft」本身能不能寫：待確認，不行就改 anonymous＋代稱「數位教科書編輯平台」）。
- 建議 tier：archive。理由：畫面與技術深度其實夠（獨力做的多畫布編輯器，素材也好看），但屬於合作案、公開範圍未定，且定位與其他 featured 作品相比是單純的前端交付。若使用者確認可公開、且想要一個「複雜前端編輯器」的代表作，可以升 featured。

## 給 MW-5／主代理的注意事項（地雷）

- **原 repo 內建的 mock 資料與 `public/media/**` 不能用來截圖**：裡面是真實出版社的課本名稱、課文與掃描圖（有版權）。本次素材完全沒有用到，全部重寫。文案也不要提到任何真實出版社。
- 原 repo 的 `src/lib/api.ts` 註解與 git 作者資訊裡有真實的後端網域與他人 email，不要寫進網站。
- README 是 create-next-app 的預設內容，沒有可引用的產品描述；產品描述來自 `CLAUDE.md` 與 `docs/`。
- 內建 mock API 已經跟不上前端（書櫃要 `groupBySubject` 格式、`/api/textbooks/shared` 不存在，且前端打 `/api` 而 mock 掛在 `/view/api`），所以擷取腳本改用 Playwright 全攔。
- 錄影裡物件拖曳後沒有放開滑鼠：放開會觸發自動儲存，mock 後端回空資料會讓畫面重排（mock 的副作用，不是產品行為的證據）。
