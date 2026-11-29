# 本機其餘專案調查（MW-2）

整理日期 2026-11-29。範圍：`~/Desktop/Projects/` 與家目錄下，主角作品（CADASU、Ghost、全社區、上流物業、hypelink）與 resume.json 16 個舊作品**以外**的專案。練習性質的（*-test、*-practice、Leetcode、TestXxx…）沒看。

數字出處：commit 數＝`git rev-list --count HEAD`；時間＝`git log` 首末 commit 日期；使用者佔比＝`git shortlog -sne HEAD`（使用者的身分：LiuWilson00／Roy Liu／roy liu `（個人信箱）`、`（前公司信箱）`、Wei Liu `（公司信箱）`、royliu1992 `（公司信箱）`）。沒有 git 的寫檔案修改時間。

## 結論

**挑了 5 個**交 facts＋素材清單（上限 6；第 6 個沒有夠格的，寧缺）：

| slug | 專案 | 素材 | 建議 |
|---|---|---|---|
| `moonhalf` | 月半烘焙線上訂購系統 | 5 張網頁＋1 張手機＋1 支錄影（seed 假資料） | **featured 候選**（要先加星球 `BodyId`；不加就 archive） |
| `educraft` | EduCraft 數位教科書編輯平台 | 4 張網頁＋1 支錄影（mock API） | archive（確認可公開後可升 featured） |
| `key-man` | key-man：AI 助理打 ERP 單的桌面 RPA | 2 張截圖＋1 張對照圖＋1 支錄影 | archive（或併入 Ghost；素材夠升 featured） |
| `bocchi-rock` | 孤獨搖滾：語音做歌的桌面 app | 無截圖，需要插圖 | archive |
| `lonely-island` | Lonely Island 活動網站 | 2 張網頁＋1 張手機 | archive |

另外：`maritime`（海運專案）本機找不到任何痕跡，交了「待使用者提供」的 facts 與插圖 brief。`virsody`、`hanaline` 補了素材（序號 11 起），清單檔由負責那兩個作品的代理寫。

## 總表

| 專案 | 是什麼 | 時間 | 使用者佔比 | 技術 | 建議 | 理由 |
|---|---|---|---|---|---|---|
| `MoonHalf` | 麵包／克非爾優格專賣店的預購制線上訂購（前台商店＋後台）；下單 → 上傳匯款截圖 → 人工確認 → 出貨 | 2026-08-11 – 2026-11-28，201 commits（實際有 commit 的只有 6 天；180 筆帶 `Co-Authored-By: Claude`） | 201／201（roy liu 169、LiuWilson00 22、`MoonHalf <（公司信箱）>` 10——最後一個是否自動化帳號待確認） | Next.js 16、React 19、Tailwind 4、Prisma 6、PostgreSQL 16、Auth.js v5、Cloudflare R2、Vitest | **收（已挑）；featured 候選** | 今年一人做完的完整產品，約 10 萬行 TS、文件齊全，最能代表「獨立交付」 |
| `educraft` | 數位教科書平台：教科書／單元／頁面管理＋畫布式頁面編輯器與預覽 | 2025-11-09 – 2026-03-28，158 commits | 156／158（另 eKL016 2） | Next.js 16、TypeScript、Ant Design 5、fabric.js、zustand、dnd-kit、SCSS Modules | **收進 archive（已挑）** | 畫布編輯器有技術含量、約 5.4 萬行；remote 是 `BearDBT/educraft`（合作／接案），客戶名可否公開待確認 |
| `key-man` | 讓 AI 助理經 MCP 在使用者電腦上把客戶單打進 ERP 的桌面 RPA；自帶測試 ERP 與題庫 | 2026-11-03 – 2026-11-17，889 commits | 888／889 | Rust（8 crates）、Tauri 2、React、MCP（rmcp）、agent-desktop、Playwright | **收進 archive（已挑）**；可併入 Ghost 或升 featured | Rust＋MCP＋RPA，技術最多元；有現成 demo 資料的展示素材。公司內部產品，對外要先問 |
| `bocchi-rock` | 「孤獨搖滾」：用講話做歌的桌面 app（fork Ghost Desktop，語音 agent 引導錄音、編曲、混音） | 使用者 2026-10-25 – 2026-10-29，851 commits（全 repo 1,377，含 fork 來的 Ghost 歷史 516） | 851／1,377（扣掉 fork 歷史幾乎全部） | Electron、TypeScript、React、Tone.js、OpenAI Realtime、Claude Agent SDK、Suno | **收進 archive（已挑）** | 語音 agent × 音樂，很有記憶點；現成截圖都是小視窗 QA 圖，需要插圖 |
| `lonely-island-website` | 一日創作者聚會「Lonely Island」（2024-08-17）的活動官網＋個人化邀請卡頁 | 2024-06-26 – 2024-08-16，21 commits | 21／21 | Next.js 14、React 18、Tailwind 3 | **收進 archive（已挑）** | 小而完整、插畫主視覺討喜，純前端一跑就有畫面 |
| `civic-election` | 台灣選舉資訊平台（2026 九合一，候選人資料、政見、可稽核來源）；monorepo：web／admin／api／crawler | 2026-07-27 – 2026-07-28，2 commits | 2／2 | pnpm＋Turborepo、Next.js、PostgreSQL（pg_trgm）、Docker；架構與任務文件很完整 | 不收（公民科技題材好，但**還只有骨架**） | web 只有 10 個檔 624 行、沒有可截的畫面；`docs/architecture.md`、`docs/tasks.md` 寫得很完整。之後若做起來值得收；現在收只能放插圖與規劃，內容太薄 |
| `together-guangfu` | 花蓮光復鄉災情資訊整合平台 MVP（現在怎麼了／我要怎麼幫忙） | 2025-09-29，1 commit（主 checkout 另有未 commit 改動） | 1／1 | Next.js、next-intl | 不收 | 9 個檔 570 行；跑起來首頁配色破版（深色模式下卡片文字看不見、有 Next 錯誤提示），是一天的急就章 |
| `foodie-fair-bro`（＋`~/foodie-fair-bro-bak`） | AI 餐廳評分校正：Google Places 評論＋GPT-4 過濾灌水評論、地圖介面 | 無 git；檔案時間 2025-05-27／28 | 無 git（推斷個人專案） | Lit＋TypeScript＋Vite 前端、Node／Express 後端、Google Places API、OpenAI | 不收 | 點子有趣但沒有 git 歷史、要兩把付費 API key 才有畫面；`-bak` 是同一份的早期單體版 |
| `MemeReactor` | 梗圖回應器 PoC：丟一張梗圖或一句話 → AI 推薦回應用的梗圖 | 2026-03-11，1 commit（＋22 個未 commit 改動） | 1／1 | React＋TS、FastAPI、Claude Vision、FAISS、SQLite | 不收 | PoC（前端 7 個檔 245 行）；畫面一定是別人的梗圖，版權上不適合放 |
| `2026metrohackathon` | 2026 捷運盃黑客松提案「MetroBloom 捷綠精靈」：把搭捷運變成減碳精靈養成的企劃書與視覺設計文件 | 無 git；文件 | 無 git | 只有文件（提案、設計 brief、AI 圖片 prompt） | 不收（可在 About 或經歷提一句） | 沒有程式也沒有成品畫面；是否參賽、名次待確認，有結果再說 |
| `greentea-search`／`-wiki`／`-backend`／`-frontend`（專案名 spacehog） | 律師媒合平台：使用者輸入案情 → AI 分類 → 媒合律師；含 fine-tuning 資料 | 2023-11-26 – 2024-07-14；5＋1＋12＋9 commits | spec 5／5、backend 12／12、frontend 6／9（另 Abby 2、sidneyzz 1） | NestJS、Next.js＋shadcn、OpenAI fine-tuning、Docker | 不收 | 朋友團隊（GreedIslandDev）的 side project，做到早期就停；前端只有幾頁表單 |
| `GreedsIslandDev/spacehog-backend` | 同上專案最早的 Go 後端骨架 | 2023-11-26，1 commit | 1／1 | Go、PostgreSQL、devcontainer | 不收 | 骨架 |
| `triplesintl-website` | 家用／園藝電動工具品牌的形象網站（首頁、產品、關於、聯絡） | 2024-08-22 – 2024-12-09，2 commits | 2／2 | Next.js、Tailwind | 不收 | 19 個檔 597 行的小型形象站，沒有特別的技術或視覺；客戶名待確認 |
| `studio-web`（package 名 `mangachat-lite`） | 漫話日記的 Web 版（Vue 3＋Three／Tres、Pixi、影片任務、寵物 3D 模型） | 2024-11-06 – 2025-06-11，25 commits | 18／25（另 Po-Ju Yao 7） | Vue 3、Vite、TresJS／three、pixi.js、pinia、video.js | 不另收 | 就是 resume.json 的 `mangachat`，由負責舊作品的代理處理；這裡的 git 數字可給它用 |
| `virsody_real_frontend` | Virsody 的實景展間原型：Matterport SDK 嵌入＋自訂導覽 UI、i18n | 2025-03-26 – 2025-06-29，8 commits | 6／8（另 JienHuaGoo 2） | Next.js、Matterport SDK、three、zustand、next-intl | 不另收（併入 `virsody`） | 跑得起來但 Matterport SDK key 已停用（403 `sdk.key.inactive`），沒有畫面 |
| `virsody-dashboard` | Virsody 的管理後台（Refine＋MUI） | 2023-04-10 – 2025-06-08，66 commits | 2／66 | Next.js、Refine、MUI | 不收（併入 `virsody`） | 使用者只有 2 筆維護 commit |
| `diorama-house`／`diorama-panel`／`diorama-backend` | Virsody 線上策展平台本體：前台（Nuxt 2＋Babylon.js）、編輯面板（Vue）、後端（NestJS） | 2021-11 – 2025-05；2,191＋436＋508 commits | 18／2,191、5／436、3／508（都在 2025-02 – 2025-05） | Nuxt 2、Babylon.js、Vue、NestJS、TypeORM、Colyseus | 不另收（併入 `virsody`） | 使用者是 2025 年接手維護，佔比很低；`virsody` 的 facts 要照這個比例寫角色，不要寫成主要開發者 |
| `vsnova-app` | VSNova：Virsody 的進階 3D 場景編輯器 | 2022-09-02 – 2025-03-28，1,104 commits | 1／1,104 | Vue 3、Vite、TypeScript | 不收 | 幾乎不是使用者寫的 |
| `Hanaline` | 實境解謎設計系統（創作者後台＋後端） | 2023-12-26 – 2025-11-18，418 commits | 107／418（2025-06-14 起） | React＋antd＋reactflow、NestJS、TypeORM、TTS | 已由別的代理收（`hanaline`） | 這次補了 5 張登入後畫面 |
| `pdf-auto-transform` | PDF 產品規格書 → HTML → 多段 fine-tuned 模型（摘要／擷取／審查／列舉對齊）→ 規格表與多語翻譯 | 2024-07-16，2 commits | 2／2 | Python、OpenAI fine-tuning、DeepL | 不收 | 管線設計有意思（README 有流程圖），但只有腳本、沒有畫面；repo 內有 `credential.json`，不要外流 |
| `google-sheets-download` | 把多語規格表從 Google Sheets 批次抓成 CSV 的小工具（跟上一個同一批工作） | 無 git；2024-03-28 | 無 git | Node.js | 不收 | 工具腳本 |
| `sheet-shift-model` | 品名 → 申報類別的中文 BERT 分類器（24,406 筆、689 類） | 無 git；2023-10-23／24 | 無 git | Python、PyTorch、Transformers | 不另收（併入 `wanrui`） | 應該就是「海關表單產製系統」的模型（另一位代理的 `wanrui/facts.md` 已引用） |
| `intel-detective` | NestJS 後端骨架：Mongo、JWT、Casbin RBAC、OpenAI | 2023-03-16 – 2023-04-18，2 commits | 2／2 | NestJS、Mongoose、Casbin、OpenAI | 不收 | 骨架 |
| `key-man` 以外的公司內工具：`BearSkills/bear-agent-skills`、`cadasu-agent-skills` | 規格驅動開發的 AI agent skills 套組（25＋ skills、9 個稽核 agent，`/setup` 產生專案設定） | 2026-03-20 – 2026-04-19；8＋6 commits | 8／8、5／6 | Markdown skills、shell | 不收成作品（可寫進 About／工作方式） | 不是產品，是工作方法；很適合當「我怎麼帶 AI 做事」的一句話 |
| `~/CADASU-Video-PoC` | 用影片生成模型做 CADASU 節慶行銷短片的 PoC（腳本模型＋影片模型，中秋樣片） | 無 git；2026-09-23／24 | 無 git | 影片生成 API | 不收（素材可給 CADASU 的代理參考） | PoC；樣片是品牌吉祥物動畫，要用得先問公司 |
| `~/BreakingLove` | 情人節送伴侶的《絕命毒師》主題互動網頁 | 2026-02-14，2 commits | 2／2 | React、Vite、Tailwind、framer-motion | 不收 | 私人禮物，畫面是本人與伴侶的照片 |
| `wedding-sheet` | 婚禮賓客表單（Next.js＋Google Sheets） | 2024-03-11，1 commit | 1／1 | Next.js、google-spreadsheet | 不收 | 私人用途；repo 內有 `client_secret.json`、`wedding-sheet-secret.json` |
| `webhook-analyze` | 把 webhook.site 收到的請求匯出成 CSV 的腳本 | 無 git；2023-07-27 | 無 git | Node.js | 不收 | 一次性腳本 |
| `aboutme` | 個人生命故事的文章（不是程式） | 無 git；2024-06-12 | — | Markdown | 不收成作品 | 可當 MW-5 寫 About 的參考素材（私人內容，先問） |
| `cadasu` | 空資料夾 | — | — | — | 不收 | 什麼都沒有 |
| `shifu`、`~/rochat`、`~/reflex` | （指示跳過，別的代理處理） | — | — | — | — | — |

## 海運專案

本機沒有任何痕跡（搜尋範圍與關鍵字見 `maritime/facts.md`）。跟 `wanrui` 領域相近但時間對不上（DESIGN §4.4 說是「今年的案子」，wanrui 約 2023），建議請使用者確認是不是同一個客戶的延續；是就合併。

## 給其他代理的提醒

- `virsody`：使用者在 Virsody 本體三個 repo 的 commit 佔比都不到 2%，而且集中在 2025-02 – 2025-05；`virsody_real_frontend`（Matterport 原型）才是使用者主寫（6／8）。角色請照這個寫。
- `mangachat`：`studio-web` 就是它的 repo（使用者 18／25 commits，2024-11 – 2025-06）。
- `wanrui`：`sheet-shift-model` 之外，沒有找到別的相關檔案。
- 有金鑰的 repo（不要把內容貼到任何地方）：`pdf-auto-transform/credential.json`、`wedding-sheet/*secret*.json`、`diorama-house/credentials.json`＋`token.json`、`Hanaline/frontend/credentials.json`。
