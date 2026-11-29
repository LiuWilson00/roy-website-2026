# 上流物業 UpperClass（slug: shangliu）

> 來源：`~/UpperClass`（工作桌，內含多個獨立 git repo）。確認就是「上流物業」：工作桌 `CLAUDE.md` 第一行「上流物業 UpperClass — 工作桌指南」。
> 查證日 2026-11-29。各 repo 版本：web `0bba710`（2026-08-18）、admin `5abcc0e`（2026-08-11）、api（NestJS）`82bc1c4`（2026-08-17）、api-java `d2c9a22`（2026-08-17）、docs `7769977`（2026-08-18）。副本 `git pull` 後與本地一致（web／admin／api-java 都 up to date）。

- 一句話：質感租屋品牌的租屋＋物業代管平台——租客線上找房、下訂、簽約、繳費、報修；房東管理物件、合約、帳務；平台與代管公司用後台審核物件、對帳、管理會員與業務。（出處：`~/UpperClass/CLAUDE.md`、`docs/ROADMAP.md`）

- 給誰用：文件定義五個角色——租客（resident）、房東（landlord）、代管業務（agent）、代管公司（pm_company）、上流員工（admin）（出處：`CLAUDE.md`「租客/房東/代管公司/代管業務/上流員工五角色」；`upperclass-admin/src/lib/api/types.ts` 的 `Role`）。對外講可以收斂成三種：**租客／房東／管理端（平台＋代管公司）**。
  - 端別：Web 前台（公開找房、下訂）＋租客 App UI＋房東 App UI 都在 `upperclass-web`（手機寬度就是 App 介面，之後由 WebView 外殼載入）；平台後台與代管公司後台在 `upperclass-admin`（出處：兩個 repo 的 `CLAUDE.md`、`upperclass-app/README.md`）。

- 問題：租屋流程散在看房、紙本合約、匯款對帳、LINE 報修之間，房東與代管公司沒有單一系統看物件、合約、收款狀態。平台把「找房 → 下訂付款 → 電子簽約 → 每月帳單與繳費 → 報修 → 續約／退租」做成一條線，日租與月租共用同一套。（**推斷，待確認**：這段是從模組範圍歸納的，repo 裡沒有一段現成的產品問題陳述；首頁文案寫的賣點是「智慧水電監控與職人級代管」「隱形成本節省 15%／異常漏損偵測 24hr／帳務透明度 100%」——那三個數字是行銷文案常數 `upperclass-web/src/app/page.tsx` 的 `STATS`，不是實測成果，**不要當成績寫**。）

- 我的角色與負責範圍：
  - git 作者：五個 repo 幾乎全部是使用者一人。`git shortlog -sne HEAD`：web 271/271 LiuWilson00；admin 97/97；api（NestJS）99 LiuWilson00＋1 weiliu；api-java 64 LiuWilson00＋4 weiliu；docs 257＋1。（LiuWilson00 與 weiliu 是同一人的兩個 git 身分——**推斷，待確認**）
  - 範圍：**前端為主任務**（Web 前台＋租客／房東 App UI＋Admin／代管後台，全部切版與 API 整合），另外**自建一套完整後端**（NestJS → 之後 1:1 移植成 Spring Boot）加資料庫 schema，作為開發／demo 用；規格文件、開發流程（spec → 審設計 → 實作 → smoke → review → QA 的品質閘門）也是自己建的。（出處：`~/.claude/projects/-Users-weiliu-UpperClass/memory/team-role-fe-first.md`「我方的主任務是前端；正式後端由對方團隊維護」、`workspace-reboot-2026-06.md`、`docs/development-workflow.md`）
  - 正式後端不是使用者做的：由「對方團隊」維護，前端以對方的 swagger 為整合契約（出處同上、`upperclass-web/src/lib/api/index.ts` 註解）。**文案不可以寫成「整個平台後端都是我做的」**；可以寫「前端全端＋自建開發用後端（111+ 端點）並與客戶正式後端整合」。
  - 接案身分：remote 在 GitHub org `BearDBT/*`（`git remote -v`）。是不是「熊熊幹大事」接案夥伴的案子——**推斷，待確認**（org 名稱吻合，但 repo 與文件裡沒有出現「熊熊幹大事」字樣，`grep` 零命中）。
  - 開發方式：大量使用 AI agent 平行開發（工作桌有 `traffic` 平行開發控制器、26 個 `.claude/skills`、每個模組一個 spec 資料夾）。（出處：`~/UpperClass/traffic/README.md`、`ls .claude/skills | wc -l` = 26）

- 團隊規模：我方程式碼作者 1 人（git log）。另有設計師出 Figma、需求方用 Notion 維護功能清單與 API 文件、對方後端團隊維護正式後端（出處：`CLAUDE.md`「規格來源」段、`docs/ROADMAP.md`「正是設計師的出稿方式」）。對方團隊人數、我方是否還有其他成員：**待確認**。

- 時間：
  - docs repo 第一個 commit 2026-03-29（v1 時期：只做前端＋mock）；2026-06-12 工作桌砍掉重練成前後端全棧（出處：`git -C docs log --reverse`、memory `workspace-reboot-2026-06.md`）。
  - 現行程式碼 2026-06-12 ～ 2026-08-18（web 第一個／最後一個 commit；`git log --reverse --format=%ad --date=short | head -1`、`git log -1`）。
  - 2026-08-18 之後 repo 沒有新 commit；專案現在是結束、暫停還是進行中：**待確認**。

- 技術棧：
  - 前端（web／admin）：Next.js 16.2（App Router、Turbopack）、React 19.2、TypeScript、Tailwind CSS v4、shadcn/ui＋Base UI、TanStack Query v5、Zustand、react-hook-form＋Zod、Recharts、Motion（framer-motion）（出處：`upperclass-web/package.json`）
  - 後端（現役，開發／demo 用）：Java 21、Spring Boot 3.4、Spring Data JPA／Hibernate 6.6、PostgreSQL 16、JWT（jjwt）、Argon2、Apache PDFBox（合約 PDF）、Docker（出處：`upperclass-api-java/README.md`）
  - 後端（已棄用 runtime，仍管 schema）：NestJS 11、Prisma 7（出處：`~/UpperClass/CLAUDE.md` 佈局表）
  - 金流：綠界 ECPay（信用卡／ATM 虛擬帳號）＋ mock gateway（出處：`docs/infra.md`「金流 gateway 抽象」）
  - 部署：Zeabur（Dockerfile）、MinIO／S3 相容儲存（出處：`upperclass-api-java/DEPLOY-ZEABUR.md`、`CLAUDE.md`）
  - Mobile：規劃 Expo WebView 外殼，**尚未開發**（出處：`upperclass-app/README.md`，repo 只有 1 個 commit）

- 架構重點：
  - **為什麼同時有 `api` 與 `api-java`**：先用 NestJS＋Prisma 做完後端（2026-06-12 起），2026-06-16 做了 1:1 的 Spring Boot 移植，2026-06-17 定案 Java 版為唯一現役後端；NestJS 的 runtime 停用，但 `prisma/` 仍是資料庫 schema 的唯一真實來源（Hibernate `ddl-auto=none`，不碰 DDL）。移植保持行為相容：既有 argon2 密碼可直接登入、編號格式與時間序列化一致，用 47 個單元測試＋33 個 e2e 斷言鎖住。（出處：`upperclass-api-java/README.md`、`docs/dev/api-java-migration/qa-report-1.md`、memory `java-springboot-migration.md`）**為什麼要換成 Java：待確認**（文件只寫「使用者定案」，沒寫原因；可能是對齊客戶／對方後端的技術棧——推斷）。
  - **雙後端整合**：前端同時能接「本地 Java」與「對方正式後端」，兩邊的 envelope 形狀、欄位 casing、分頁格式不同，在 API client 邊界統一正規化（`src/lib/api/normalize.ts`、`properties.ts` 的 `normalizePropertyDetail`）。
  - **端點級 mock 層**：正式後端還沒有的端點（帳單、智慧家居等）在 API client 邊界被攔下回 fixture，頁面程式碼不用改；後端補上後從路由表刪一行就回到真資料；`?mocks=off|on|all` 執行期切換（出處：`upperclass-web/src/lib/api/mocks/index.ts`，共約 5,200 行——`wc -l src/lib/api/mocks/*`）。
  - **三個外部依賴都抽成 driver**：金流（ECPay／mock）、儲存（local／S3）、簡訊信件（Mailpit／真實供應商），只換環境變數、業務碼不動（出處：`docs/infra.md`）。
  - **一套前端涵蓋 Web 與 App**：租客與房東的 App 介面是同一個 Next 站的響應式頁面，之後包 WebView（出處：`upperclass-web/CLAUDE.md`）。
  - **領域模組制**：工作單位是 M01–M15 的垂直切片（schema＋API＋各端 UI 一起做），每個模組一份 spec、一條 branch、過品質閘門才 merge（出處：`docs/ROADMAP.md`）。

- 規模數字：
  - commits：web 271、admin 97、api（NestJS）100、api-java 68、docs 258（`git rev-list --count HEAD`，2026-11-29）
  - 開發期間：現行程式碼約 10 週（2026-06-12 ～ 2026-08-18，`git log`）
  - 頁面：web 74 個 `page.tsx`、admin 20 個（`find src/app -name page.tsx | wc -l`）
  - 前端程式碼：web 約 47,000 行 TS／TSX（313 個檔）、admin 約 12,000 行（`git ls-files 'src/**' | grep 'tsx\?$' | xargs cat | wc -l`）
  - Java 後端：215 個 Java 檔、約 20,000 行；35 個 `@RestController`、161 個路由 mapping；14 個業務模組（`git ls-files`／`grep -rE "@(Get|Post|Put|Patch|Delete)Mapping"`／`ls .../modules`）
  - 資料庫：23 個 Prisma model、26 個 enum、22 個 migration（`grep -c '^model ' prisma/schema.prisma`、`ls prisma/migrations`）
  - 功能項：Notion 功能清單 52 項（UC-001～052），ROADMAP 勾選 36 項完成／16 項未完成（`grep -c '^- \[x\] UC' docs/ROADMAP.md` = 36、`'^- \[ \] UC'` = 16）
  - 測試：Java 單元測試 47 個、e2e 33 個斷言（`upperclass-api-java/README.md`；`grep -rn "@Test" src/test | wc -l` 現為 94，表示之後又加了——以 94 為準前請再跑一次 `mvn test` 確認，**待確認**）
  - 規格文件：`docs/features/` 下 245 份 markdown（`find docs/features -name '*.md' | wc -l`）
  - 對方正式後端：113 個 path（2026-08-17 抓的 swagger，出處 `upperclass-web/src/lib/api/mocks/index.ts` 註解）——這是對方的數字，不是我方產出
  - 使用者數、物件數、交易量等營運數字：**待確認**（repo 裡沒有；截圖上的數字全是假資料，不可引用）

- 亮點功能：
  - 日租＋月租雙軌：搜尋、物件頁、下訂精靈、訂單與帳務都依 `leaseType` 分流（`docs/ROADMAP.md` M02／M03）
  - 下訂與金流：短租下訂閉環；長租三步下訂（填資料 → 規約電子簽 → 信用卡／ATM／線下 VIP 三種付款）；綠界 CheckMacValue 以官方範例位元級測試鎖定（ROADMAP M03、`EcpayCheckMacTest`）
  - 合約：電子簽名、房東用印、後端產生合約 PDF（含中文字型）、續約／終止／退租、到期提醒（ROADMAP M04）
  - 繳費與帳務：每月帳單、逾期滯納金（日率 0.1%、寬限 3 天、上限 5%，可調）、自動扣繳、收據；房東端日租訂單／月租租約／月租帳單／提醒設定（ROADMAP M05、`docs/infra.md`）
  - 報修：租客提報＋照片、房東審核與進度、費用確認（ROADMAP M06）
  - 代管授權鏈：房東 → 代管公司 → 業務，授權／續約／合約檢視；後台代管公司與業務管理（ROADMAP M08）
  - 智慧家居：水電表讀數與歷史、門禁卡（密碼 AES-GCM 加密保存、有權者可還原）——有 UI 與 spec，實體設備未接（ROADMAP M11、`docs/infra.md` `ACCESS_CARD_ENC_KEY`）
  - 後台：物件審核、推薦排序、會員與角色、帳務對帳、儀表板（ROADMAP M02／M09／M13）
  - 體驗：全站 skeleton、轉場與逐項進場動效，尊重 reduced-motion（ROADMAP M14）

- 素材清單：（對應 `src/content/media/shangliu.ts`；全部 `demoData: true`）
  - `home`（01-home.webp，browser）前台首頁與搜尋列——封面
  - `listing`（02-listing.webp，browser）月租物件列表＋篩選
  - `detail`（03-detail.webp，browser）物件詳情＋預訂卡
  - `admin-overview`（04-admin-overview.webp，browser）管理後台儀表板（深色）
  - `landlord-dashboard`（05-landlord-dashboard.webp，phone）房東 App 收入儀表板
  - `tenant-payments`（06-tenant-payments.webp，phone）租客 App 繳費中心
  - `flow-booking`（07-flow-booking.mp4＋poster，browser，12 秒）日租列表 → 物件詳情 → 預訂 → 下訂精靈
  - 假資料來源：公開頁用 repo 的開發 seed（虛構物件、地址、租金、seed 室內照）；登入後畫面用 web 內建 demo fixture，再把「範例物件／範例房東」字樣換成虛構人名（陳家豪、林雅婷…）；後台數字是擷取腳本裡寫的假數字。沒有連正式後端。
  - 備註：前台只有淺色（金／米白）主題，沒有深色；後台本來就是深色。seed 室內照的授權來源**待確認**（看起來是 3D 渲染／圖庫圖，檔在 `upperclass-api/public/seed/properties/`，repo 沒寫出處）——介意的話 `listing`、`detail`、影片要換圖或改用插圖。首頁主視覺 `public/images/home/hero.jpg` 是產品自己的素材。

- 需要插圖：否（截圖足夠）。主題插圖建議畫「等角公寓樓剖面＋租客／房東／代管三個角色節點＋合約、帳單、金流三張卡的循環資料流」，細節見 `src/content/media/shangliu.ts` 的 `illustrationBrief`。

- 可公開程度：**masked**（理由：接案專案，repo 是私有的 `BearDBT/*`；客戶是否同意列名、產品是否已正式對外上線都沒有書面依據。畫面全是 demo 資料所以可以放；不放連結。品牌名「上流物業 UpperClass」與 logo 會出現在截圖上——要不要用代稱請使用者決定，若要完全匿名就得改 `anonymous` 並只用插圖。）
  - 是否已上線：**待確認**。已知：對方正式後端已部署（`upper-class.net:3334`）、我方 Java 後端部署在 Zeabur（memory `java-springboot-migration.md`）、最後一批 commit 是 2026-08-18 的「demo 前總複查」；ROADMAP 仍有 16 項未完成、Mobile 外殼未開發。看起來是「客戶 demo／驗收階段」，不是已公開營運。

- 建議 tier：**featured**（理由：規模大——一人在約 10 週內做出 74＋20 頁前端、兩代後端與 23 張表；畫面質感好；有金流、電子合約、帳務這類有份量的領域；「NestJS → Spring Boot 1:1 移植」與「端點級 mock 層對接客戶後端」是好講的工程故事。若使用者不想凸顯未確認上線的接案，可降為 archive。）
