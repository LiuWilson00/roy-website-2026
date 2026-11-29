# Laushu 勞贖｜雲端記帳事務所（slug: laushu）

> 對應 `src/data/resume.json` portfolio id：`laushu`｜MW-2 初版 2026-11-29；**MW-12 重新查證並改寫（2026-11-29）**。
> 每個數字的指令與完整推導在 `docs/features/MW-12_laushu-virsody-featured/research-laushu.md`（下稱「研究筆記」）；repo 都在 `~/Desktop/Projects/laushu/`。
> 使用者的 git 身分：`LiuWilson00`（gmail 與 GitHub noreply 兩個信箱）。其他別名在這個專案沒出現。

- 一句話：給會計師／記帳士事務所的雲端作業平台：勞報單、電子發票、薪資、收款對帳、LINE 通知到線上開公司；事務所、公司客戶、工作者各有自己的端，共用一支 API（官網文案＋repo 結構）。
- 給誰用：會計師與記帳士事務所、其公司客戶、領勞報的工作者；另有內部管理後台。後端 `Role` enum 就是這四種：Admin／Accountant／Member／Worker。
- 問題：事務所每月例行公事分散在紙本與多套工具（依官網文案與模組推斷）。工程面：四個各自長大的 Vue 3 站台，事務所端與公司端的 `shared/` 經量測 93% 相同（出處：遷移文件，使用者撰寫），元件庫綁在 Ant Design Vue。
- 我的角色與負責範圍：熊熊幹大事（`beardo`）的技術夥伴，全端。
  - **React monorepo（`laushu_neo`）主導者**：主線 `origin/main` 635 commit 中 589（92.8%）；不含 merge 544／583（93.3%）；首筆 2026-06-20、末筆 2026-09-03。遷移規格、台帳（LEDGER）、漂移（DRIFT）、比對（PARITY）、切換手冊全部是他寫的。
  - **後端**：287／2753（不含 merge 224／2120），排第 3；在他活躍期間（2025-07-26 起）非 merge 佔 28%（214／761）。12 個 `src/` 頂層模組的第一筆 commit 是他：`invoice-platform`、`payroll`、`subscription`、`permissions`、`partner-api`、`cloud-drive`、`report-upload`、`payment-gateway`、`company-groups`、`promo-code`、`portaly-sim`、`database`。
  - **舊 Vue 前端**：事務所端 118／1907、公司端 146／1285、工作者端 44／237（repo 由他建立）、管理後台 15／214。
  - **不是他做的**：正式切換（cut-over）。2026-09-23／24 同事在舊的事務所 repo 就地把 Vue 換成 React（52 commit，沒有他的），公司端 2026-10-13 進 main。但那次切換的第一筆 commit 裡，`src/` 540 個 ts／tsx／css 檔有 539 個與 `laushu_neo origin/main` 的 blob 完全相同，五個 `@laushu/*` 套件被收進 `src/vendor/`——地基是他的程式碼。
  - **舊 fact sheet 的「laushu_neo 946／2231」是錯的**：本機有一條分支把後端與工作者端的歷史併進 monorepo，`--all` 把別人的後端 commit 也算進去。不要再引用。
  - monorepo 主線有 376 筆 commit 帶 AI 協作的 co-author 標記，2026-08 單月 412 筆：是他指揮、審查的 agent 產出。**不要寫成「手寫十八萬行」**。
- 團隊規模：歷來約 7 位開發者（含他；合併同一人的多個身分後估算，推斷）。同時在職人數待確認。
- 時間：產品 repo 自 2024-03-12 起。他的 commit：2025-07-17 → 2026-09-06。專案到 2026-11 仍在開發（後端最新 2026-11-27，同事）。他目前與專案的關係待確認，所以網站期間寫 2025-07～2026-09，不寫「至今」。
- 技術棧：
  - 後端（他最後活躍時，2026-09）：NestJS 9、TypeORM 0.3、MySQL、AWS S3、Puppeteer／pdfmake／pdf-lib、exceljs、nodemailer、Google OAuth。現況已由同事升到 NestJS 11。
  - React monorepo：pnpm 10 workspace（沒有 Turborepo）、Vite 8、React 19、TypeScript 6、Tailwind CSS 4、shadcn、react-router 6、Zustand、TanStack Query／Table、react-hook-form＋zod、Vitest＋Testing Library＋MSW。沒有 Storybook、沒有 e2e spec。
  - 舊前端：Vue 3＋Ant Design Vue＋Pinia。
  - **Next.js**：只有工作者端最初兩週用過（2025-07-23 建立，2025-08-05 他遷到 Vite＋React）。現況沒有任何 repo 用 Next.js → `resume.json` 的標籤已改掉。
- 架構重點：
  - 一支 NestJS API 供四個端：路徑第一段分受眾（`admin/*`、`accountants/*`、`companies/*`、`workers`）；組合 decorator `@Auth(roles)`＝JWT＋角色＋功能權限三道 guard（現況用了 763 次）；上面再疊訂閱／用量的 decorator 與 guard。
  - 電子發票：`invoice-platform/adapters/` 一個介面＋factory，四家平台；其中三家由他起頭，第四家是同事。字軌、折讓、平台憑證加密存 DB。
  - 金流：`payment-gateway/` adapter＋factory；訂閱扣款與購點走不同金流商。
  - 其他整合：LINE（webhook 驗簽、綁定、群發）、S3、PDF／Excel 產生、21 個排程、Email、OCR。**沒有佇列、沒有 SMS**。
  - React monorepo：`apps/accountant`、`apps/customer`；`packages/ui`（設計系統）、`form-kit`（動態表單引擎）、`cloud-drive`、`http`、`analytics`。套件以原始碼層級匯出，由各 app 的 Vite 編譯。
  - 遷移策略：**不是 strangler**——在新 repo 並排重做、最後一次切換，舊站照常部署。先凍結地基（http、auth、權限 hook、guard、shell、設計層）再搬模組；22 條 `port/*` 分支、一個模組一個 worktree 交給 agent，兩層台帳＋`/port-module` skill 協調，實測同時 2–3 個；漂移協定（每模組記基準 SHA、每波前重掃、舊碼只從釘住的唯讀 worktree 讀）；每模組三道閘門（靜態檢查＋鎖住舊行為的測試、畫面比對、兩階段對抗式審查）；舊 bug 照搬並記錄，不順手修。
  - Ant Design → shadcn：2026-07-30 一天內分六波換完，原生重寫、沒有相容層、一份 `theme.css`。之後（2026-08-03）加上 Playwright 比對工具（pixelmatch、computed style diff、瀏覽器預設值掃描），涵蓋約 24 條路由，不是全站。
- 規模數字（都可重跑，指令見研究筆記）：
  - monorepo `origin/main`：路由 事務所 50＋公司端 41＝91；`packages/ui` 57 個元件；測試檔 381、約 4,285 個 test case；ts／tsx 183,338 行（測試佔 34.5%）；coverage 門檻 lines 85／statements 84／branches 80／functions 82。
  - 後端（2026-09-05 快照）：61 個 module、97 個 controller、124 個 entity、約 738 個 endpoint、181 支 migration。現況（2026-11-27）：81／134／180／1,049／313。
  - 使用者數、事務所家數：**待確認**（repo 查不到）。
  - 遷移文件自稱 bundle −21%／gzip −25%：**沒有重新量測，不引用**。
- 亮點功能：
  - 主導 Vue 3 → React monorepo 遷移與設計系統重建（方法論可重複）
  - 一支 API 供四個端；12 個後端模組由他建立
  - 電子發票與金流都是可抽換的 adapter
- 素材清單：`landing`、`landing-mobile`（官網首頁）；MW-12 補的產品內部畫面見 `src/content/media/laushu.ts`（全部是本機 mock API＋虛構資料，腳本 `tools/capture/projects/laushu.mjs`）。
- 需要插圖：是（已畫）。主題插圖 `src/illustrations/themes/laushu.tsx`：單據流進「雲端事務所」再分到四個端，下方一條 Vue → React monorepo 的遷移帶；架構圖 `archSpecs.laushu`。
- 可公開程度：public（官網公開、有連結）。產品內部畫面只用 mock 的虛構資料；真實環境的截圖（workspace 裡那些）不可用。
- 建議 tier：featured（MW-12，使用者指定）。

## 不可宣稱
- 「由我完成上線／切換」；「手寫十八萬行」；後端現況數字（1,049 個 endpoint 等）當成他在職時的規模；bundle 縮小的百分比；Next.js。

## 待確認
- 他目前與專案的關係（期間能不能寫「至今」）；同時在職的團隊人數；事務所家數與使用者數；三家發票平台中 ECPay 的完成度（他起頭，後續由誰完成）。
