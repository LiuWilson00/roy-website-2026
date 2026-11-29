# Laushu 勞贖 —— 作品集 case study 研究筆記（MW-12）

> 執行日：2026-11-29。所有數字都附上產生它的指令，可在本機重跑。
> 來源 repo 全在 `/Users/weiliu/Desktop/Projects/laushu/`（workspace repo ＋ 巢狀的各應用 repo）。
> 沒有改動任何來源 repo 的工作目錄／分支／stash。**唯一的寫入是 `git fetch --all --prune`**（見文末「執行備註」）。
> 其他作者一律以「同事 A／B…」代稱；不記錄客戶名、測試帳密、內部網址。
> 標「推斷」者＝不是直接由指令輸出得到的結論。

## 0. 先講三個會改變敘事的發現

1. **舊 fact sheet 的「laushu_neo 946/2231」是被污染的數字。** 本機 `laoshuFrontendReact` 有一條分支
   `chore/monorepo-v2-worker-backend`，把後端（1,384 commit）與員工前端（173 commit）的歷史整包併進來，
   `git shortlog --all` 因此把別人的後端 commit 也算進 monorepo。
   真正的 monorepo 主線 `origin/main`：**635 commit，其中他 589（92.8%）；非 merge 583 中他 544（93.3%）**。
2. **正式上線的 cut-over 不是他 commit 的。** 他在所有 repo 的最後一筆 commit 是 2026-09-06。
   2026-09-23／24，同事 B 在**舊的事務所 repo 裡就地**把 Vue 換成 React（分支 `react-refactor`，52 commit：同事 B 47、其他人 5），
   公司端 2026-09-23 進 dev、2026-10-13 進 main。該 merge commit 訊息明寫「laushu_neo 已停止維護，原始碼停在 2026-09-09」。
3. **但那次 cut-over 的地基就是他的 monorepo。** cut-over 的第一筆 commit（「移除 Vue app，建立 React 地基」）裡，
   `src/` 的 540 個 ts/tsx/css 檔有 **539 個與 `laushu_neo origin/main` 的 blob 位元組完全相同**（`src/vendor/` 238/238）；
   到 merge 進 dev 時仍有 431/975 相同。`@laushu/ui`、`form-kit`、`cloud-drive`、`http`、`analytics` 五個 package 被 vendored 成 `src/vendor/*`。

所以最準確的說法是：**他主導並寫了 React monorepo 的遷移工程（設計系統、共用套件、遷移方法論、約九成三的 commit）；
最後的正式切換由同事在舊 repo 就地完成，並直接沿用他的程式碼當地基。**「主導遷移」站得住腳，「由他完成上線」站不住。

---

## 1. Git 身分與各 repo 數字

### 1.1 他的身分

指令（每個 repo）：`git shortlog -sne --all`

| 別名 | email 網域 | 判定 |
| --- | --- | --- |
| `LiuWilson00` | `…@gmail` | **確定是他**（與本機 git user 同名；workspace repo 與封存的 customer React repo 100% 由此身分提交） |
| `LiuWilson00` | `…@users.noreply.github` | **確定是他**（GitHub 網頁操作的 noreply 身分；後端、monorepo、事務所前端各 1 筆） |
| `Wei`／`Roy`／`weiliu`／`Roy Liu`／`dev@remotenc`／`roy@…` | — | **所有 repo 都沒出現**，不是這個專案用的身分 |
| `Ubuntu <ubuntu@ip-…>` | 主機名 | 後端 1 筆（monorepo 的 1 筆是併入的後端歷史）。**無法判定是誰，不算他** |

其他作者（不是他）：各 repo 共 9–12 個身分。合併明顯同一人的身分後約 **6 位其他開發者＋dependabot**
（同一 email 兩個顯示名者確定同人；「帳號名／本名＋noreply」那兩組是推斷）。
→ 團隊歷來人數約 7 人（含他）。**推斷**；同時在職人數待確認。

### 1.2 各 repo 數字（fetch 後，2026-11-29）

指令（`$d` 為 repo 目錄）：

```bash
git -C $d rev-list --all --count                               # 全部（含 merge）
git -C $d rev-list --all --no-merges --count                   # 全部（不含 merge）
git -C $d rev-list --all --count --author=LiuWilson00          # 他（含 merge）
git -C $d rev-list --all --no-merges --count --author=LiuWilson00
git -C $d log --all --author=LiuWilson00 --format=%ad --date=short | sort | sed -n '1p;$p'   # 他的首末日
git -C $d log --all --format=%ad --date=short | sort | sed -n '1p;$p'                        # repo 首末日
git -C $d log --all --format=%ae | sort -u | wc -l             # 不同 email 數
git -C $d shortlog -sn --all [--no-merges]                     # 排名
```

| repo | 全部 commit（含／不含 merge） | 他（含／不含 merge） | 他的首末 commit | 不同 email | repo 首末 | 他的排名（含 merge／不含） |
| --- | --- | --- | --- | --- | --- | --- |
| `laoshuBackend` | 2753／2120 | **287／224** | 2025-07-26 → 2026-09-06 | 9 | 2024-03-12 → 2026-11-27 | 第 3／第 3 |
| `laoshuFrontendReact`（`--all`，**含併入的後端與員工端歷史，勿引用**） | 2231／1780 | 947／822 | 2025-07-23 → 2026-09-06 | 11 | 2024-03-12 → 2026-09-09 | 第 1／第 1 |
| `laoshuFrontendReact` **`origin/main`**（真正的 monorepo） | **635／583** | **589／544** | 2026-06-20 → 2026-09-03 | 3 個顯示名 | 2026-06-20 → 2026-09-09 | **第 1（92.8%／93.3%）** |
| `laoshuFrontendReact` 排除 v2 分支的所有分支 | 663／610 | 617／571 | — | 3 個顯示名 | — | 第 1 |
| `laoshuAccoutantFrontend` | 1907／1415 | 118／93 | 2025-07-23 → 2026-07-20 | 11 | 2024-03-22 → 2026-11-27 | 第 4／第 2 |
| `laoshuCustomerFrontend` | 1285／939 | 146／112 | 2025-07-17 → 2026-07-20 | 11 | 2024-03-12 → 2026-11-23 | 第 4／第 3 |
| `laoshuWorkerFrontend` | 237／176 | 44／30 | 2025-07-23 → 2026-06-27 | 8 | 2025-07-23 → 2026-11-23 | 第 2／第 4（與另一人同為 30） |
| `laoshuAdminFrontend` | 214／172 | 15／11 | 2026-03-29 → 2026-06-06 | 9 | 2024-03-12 → 2026-11-26 | 第 4／第 3 |
| `laoshuCustomerFrontendReact.ARCHIVED`（無 remote，已併入 monorepo） | 101／84 | 101／84 | 2026-06-20 → 2026-07-26 | 1 | 同左 | 唯一作者 |
| `laushu`（workspace：spec、skill、工具） | 23／23 | 23／23 | 2026-07-30 → 2026-09-06 | 1 | 同左 | 唯一作者 |

monorepo `origin/main` 的指令：

```bash
git -C laoshuFrontendReact rev-list --count origin/main                               # 635
git -C laoshuFrontendReact rev-list --count --author=LiuWilson00 origin/main          # 589
git -C laoshuFrontendReact rev-list --count --no-merges origin/main                   # 583
git -C laoshuFrontendReact rev-list --count --no-merges --author=LiuWilson00 origin/main   # 544
git -C laoshuFrontendReact shortlog -sn origin/main        # 589 他／40 同事 A／6 同事 A 的另一身分（推斷同人）
# 排除 v2 分支：
git for-each-ref --format='%(refname)' refs/heads refs/remotes | grep -v monorepo-v2 | grep -v origin/HEAD \
  | git rev-list --stdin --count [--no-merges] [--author=LiuWilson00]
# 污染來源：
git rev-list --max-parents=0 --all        # 4 個 root，其中 2 個只被 chore/monorepo-v2-worker-backend 這條分支連到
```

注意：

- `--all` 會把 stash 的內部 commit（`index on …`、`untracked files on …`）也算進去，後端與事務所前端各有幾筆，數字略高估。
- 他在職期間的佔比比「全史佔比」更能說明貢獻。以他最後活躍日的 `origin/dev` 快照（`git rev-list -1 --before=2026-09-07 origin/dev`）計：
  - 後端非 merge：全史 214／1033；**自 2025-07-26 起 214／761（28%）**
    （`git rev-list --count --no-merges --since=2025-07-26 [--author=LiuWilson00] <快照>`）
  - 事務所 Vue（cut-over 前一筆）：89／661；自 2025-07-17 起 89／581
  - 公司端 Vue（cut-over 前一筆）：105／777；自 2025-07-17 起 105／459（23%）
- 員工前端 `laoshuWorkerFrontend` 的 root commit 是他（2025-07-23，Next.js 骨架；2025-08-05 他把它從 Next.js 遷到 Vite＋React）。
  → resume 上的 Next.js 標籤來源在這裡：**只有員工端最初兩週用過 Next.js，現況沒有任何 repo 用 Next.js。**

---

## 2. 後端架構

來源：`laoshuBackend` 的 `origin/dev`（2026-11-27）。他最後一筆後端 commit 是 2026-09-06，
之後三個月是同事的工作，所以並列兩個快照：**現況**與**他最後活躍時**（`git rev-list -1 --before=2026-09-07 origin/dev` → 2026-09-05）。

### 2.1 規模

指令（`T` 為快照）：

```bash
git ls-tree -r --name-only $T | grep '^src/' | awk -F/ 'NF>2{print $2}' | sort -u | wc -l   # src 頂層目錄
git ls-tree -r --name-only $T | grep -c '\.module\.ts$'      # 同理 .controller.ts／.entity.ts／.spec.ts
git ls-tree -r --name-only $T | grep -c '^migrations/'
git grep -hE '^[[:space:]]*@(Get|Post|Put|Patch|Delete)\(' $T -- src | wc -l
git grep -hE '@Cron\(' $T -- src | wc -l
```

| 項目 | 2026-09-05（他最後活躍時） | 2026-11-27（現況） |
| --- | --- | --- |
| NestJS 版本（`package.json` 的 `@nestjs/core`） | **^9.0.0** | **^11.2.8**（2026-10-09 由同事升級） |
| `src/` 頂層目錄 | 66 | 83 |
| `*.module.ts` | 61 | 81 |
| `*.controller.ts` | 97 | 134（`@Controller(` 145 處） |
| `*.entity.ts` | 124 | 180 |
| HTTP endpoint（decorator 行數） | **738** | **1,049**（GET 438／POST 392／PATCH 105／DELETE 74／PUT 40） |
| TypeORM migration 檔 | 181 | 313 |
| `*.spec.ts` | 98 | 576 |
| `@Cron(` | — | 21 |
| `src/**/*.ts` 行數 | — | 490,572（其中 spec 203,564） |

寫 case study 時**用 2026-09 那一欄**比較誠實（NestJS 9、約 60 個模組、約 740 個 endpoint、124 個 entity）。
舊 fact sheet 寫的「NestJS 9、約 60 個模組」對得上這個快照。

其他：TypeORM 0.3＋MySQL（`mysql2`）；pm2 單 instance 部署；GitHub Actions 三條部署 workflow（dev／staging／production）＋ PR check；
Swagger（basic auth 保護，另有一份只露出合作夥伴端點的過濾版文件）。

### 2.2 整合（由 `package.json` 相依、`src/` 目錄、`.env.example` 的變數名得出）

| 類別 | 內容 |
| --- | --- |
| 訂閱金流 | `payment-gateway/`（adapter＋factory 架構）、OEN（訂閱扣款＋webhook）、藍新 NewebPay（`newebpay/`，購點） |
| 電子發票 | `invoice-platform/adapters/`：**ezPay、Amego、ECPay、SmilePay 四家**，共用 `invoice-adapter.interface` ＋ `invoice-adapter.factory`；字軌管理、折讓、憑證 AES-256-GCM 加密存 DB |
| LINE | `line/`（97 檔）：webhook 驗簽 guard（依賴 raw body）、OA 綁定、群發通知 |
| 檔案 | AWS S3（`@aws-sdk/client-s3`、presigner、lib-storage）；`cloud-drive/` 雲端硬碟模組；`archiver`／`jszip` 打包下載 |
| PDF | Puppeteer 19＋`puppeteer-html-pdf`、`pdfmake`、`pdf-lib`、`pdfjs-dist`、`@hyzyla/pdfium`、`node-qpdf`（加密） |
| Excel／CSV | `exceljs`、SheetJS `xlsx`、`csv-writer` |
| 排程 | `@nestjs/schedule`，21 個 `@Cron`，分佈在 line、login-lock、partner-api、payment-collection、subscription、report-upload、company-tasks、notification-center 等；`DISABLE_TASKS` 可關 |
| 佇列 | **沒有**（`package.json` 無 bull／redis／kafka）。背景工作靠 cron＋DB 狀態 |
| Email | `@nestjs-modules/mailer`＋nodemailer＋Handlebars 樣板（`mail/` 60 檔） |
| SMS | **沒有** |
| AI／OCR | `gemini/`（Gemini API）、`onnxruntime-node`＋PP-OCRv4 模型（`assets/ocr/`） |
| 其他 | Google OAuth（passport-google-oauth20）、reCAPTCHA、PostHog、`@nestjs/throttler`、`cache-manager`、對外的 `partner-api/`（Bearer＋rate-limit guard） |

### 2.3 一支 API 怎麼服務四個前端

- **角色**：`Role` enum 四種 —— `Admin`／`Accountant`／`Member`（公司客戶）／`Worker`（`src/users/constants/role.enum.ts`）。
- **一個組合 decorator**：`@Auth(roles)` ＝ `SetMetadata('roles')` ＋ `UseGuards(JwtAuthGuard, RoleGuard, PermissionGuard)` ＋ Swagger 標註
  （`src/auth/decorators/auth.decorator.ts`）。現況用了 763 次：
  `@Auth(Role.Accountant)` 448、`Role.Admin` 124、`Role.Member` 66、`[Accountant, Member]` 53、`Role.Worker` 7…
  （`git grep -hE '^[[:space:]]*@Auth\(' origin/dev -- src | sort | uniq -c`）
- **路由沒有 `/api/v1` 前綴**（專案規範），改以受眾當路徑第一段：`admin/*`（30 個 controller）、`accountants/*`（10）、`companies/*`（9）、`workers`…
- **認證**：JWT access＋refresh（passport-jwt 兩個 strategy）、Google OAuth、登入節流與鎖定（`login-lock/`）。
- **細粒度權限**（`permissions/`，88 檔，**模組由他建立**）：角色＋功能權限等級（ALL／READ／NONE）＋公司群組白名單；主帳號（ROOT）／子帳號（SUB）；
  `UserType` 標示權限適用於事務所、公司或兩者。
- **訂閱閘**（`subscription/`，**模組由他建立**）：`@RequireSubscription`、`@CheckQuota`、`OverQuotaGuard` 等 decorator／guard。
- **非 JWT 的入口**各有專用 guard：公開表單 access token（`CompanyTaskAccessTokenGuard`）、JWT 或 token 二擇一（`DualAuthGuard`）、
  LINE webhook 簽章、通知 API key、合作夥伴 Bearer、短連結節流。

### 2.4 他碰最多的後端區域

指令：`git log --all --no-merges --author=LiuWilson00 --name-only --format= | grep '^src/' | awk -F/ '{print $2}' | sort | uniq -c | sort -rn | head -15`
（數字＝檔案被他 commit 觸及的次數）

| # | 模組 | 次數 | 備註 |
| --- | --- | --- | --- |
| 1 | `invoice-platform` | 263 | 電子發票多平台；**該目錄的第一筆 commit 是他（2025-09-07）** |
| 2 | `payroll` | 217 | 薪資週期／範本／匯出；**他建立（2025-08-15）** |
| 3 | `subscription` | 149 | 訂閱方案 V2／V3、用量限制；**他建立（2025-12-07）** |
| 4 | `permissions` | 108 | 角色與功能權限；**他建立（2025-11-01）** |
| 5 | `partner-api` | 104 | 對外合作夥伴 API；**他建立（2026-05-31）** |
| 6 | `cloud-drive` | 72 | 雲端硬碟；**他建立（2025-08-08）** |
| 7 | `report-upload` | 51 | 報表上傳；**他建立（2026-03-05）** |
| 8 | `payment-gateway` | 37 | 金流 adapter；**他建立（2025-12-07）** |
| 9 | `company-groups` | 29 | **他建立（2025-11-05）** |
| 10 | `auth` | 28 | |
| 11 | `accountants` | 27 | |
| 12 | `biz-reg` | 25 | 工商登記 |
| 13 | `promo-code` | 21 | **他建立（2026-05-14）** |
| 14 | `company-customers` | 20 | |
| 15 | `portaly-sim` | 19 | 合作夥伴模擬器；**他建立（2026-05-31）** |

「他建立」的指令：對每個 `src/<m>` 跑 `git log origin/dev --diff-filter=A --reverse --format='%an|%ad' -- src/<m> | head -1`。
共 12 個頂層目錄的第一筆 commit 是他（上表 11 個＋`database`）。

其他可驗證的後端數字：

- 第一支 TypeORM migration（`InitialSchema`，2025-08）是他加的；現有 313 支中他新增 58 支，排第 2
  （`git log origin/dev --diff-filter=A --no-merges --format=%an --name-only -- migrations` 彙總）。**推斷**：migration 流程是他導入的。
- 他新增的 `*.spec.ts` 55 個；`docs/` 下新增 271 個檔；`e2e/` 下新增 119 個檔（多為 shell／mjs 的 API 情境測試腳本）。
- 他的非 merge 增刪行：+247,569／−9,965（`--numstat` 加總；含文件與 lock 檔，**不要當成「寫了 24 萬行程式」引用**）。

---

## 3. React monorepo（`laushu_neo`／本機目錄 `laoshuFrontendReact`）

數字取自 `origin/main`（最後 commit 2026-09-09）。

### 3.1 結構與工具

```
apps/accountant    事務所端（551 檔）
apps/customer      公司客戶端（428 檔）
packages/ui        設計系統：shadcn 元件、theme.css、測試工具（109 檔）
packages/form-kit  動態表單引擎：renderer＋editor（93 檔）
packages/cloud-drive  React 檔案總管，取代 vuefinder（38 檔）
packages/http      axios factory、token utils、回應型別（14 檔）
packages/analytics PostHog 包裝（8 檔）
docs/              LEDGER、DRIFT、PARITY、ROUTE-COVERAGE、VUE-DEFECTS-FOUND、CUTOVER-RUNBOOK、parity 腳本
```

| 項目 | 內容（來源：根與各 app 的 `package.json`） |
| --- | --- |
| 套件管理 | pnpm 10 workspace（`apps/*`、`packages/*`）；**沒有 Turborepo／Nx**，用 `pnpm -r` 與 `--filter` |
| 套件匯出 | source-level（`exports` 直接指到 `src/*.tsx`），由各 app 的 Vite 編譯，沒有 build step |
| 建置 | Vite 8、TypeScript 6 strict、Node ≥22 |
| UI | React 19.2、Tailwind CSS 4、shadcn（`components.json`）、`@tabler/icons-react`；底層 primitives 起初 Radix，2026-08-20 由同事 A 換成 Base UI |
| 路由／狀態 | react-router-dom 6、Zustand 5（client state）、TanStack Query 5（server state）、TanStack Table 8 |
| 表單 | react-hook-form 7＋zod 4；tiptap（段落編輯器） |
| 測試 | Vitest 4＋Testing Library＋jsdom＋MSW 2（node 端）；coverage 門檻 lines 85／statements 84／branches 80／functions 82（根 `vitest.config.ts`，棘輪式上調） |
| 品質 | ESLint 10 flat config、Prettier、husky＋lint-staged；CI：lint → format check → typecheck → coverage → build |
| Storybook | **沒有** |
| E2E | repo 內**沒有** Playwright spec；有 12 支 Playwright 腳本組成的 parity rig（`docs/parity/*.mjs`） |

### 3.2 規模

```bash
T=origin/main
git ls-tree -r --name-only $T | grep -cE '\.(ts|tsx)$'                    # 1,098
git ls-tree -r --name-only $T | grep -cE '\.(test|spec)\.(ts|tsx)$'       # 381
git ls-tree -r --name-only $T | grep -E '\.(ts|tsx)$' | sed "s#^#$T:#" | xargs -n 200 git show | wc -l   # 183,338
git grep -hE "^[[:space:]]*(it|test)(\.each\([^)]*\))?\(" $T -- '*.test.ts' '*.test.tsx' | wc -l          # 4,285
git show $T:apps/<app>/src/app/router.tsx | grep -cE "path: '|[a-zA-Z]+Route\('"                          # 路由
```

| 範圍 | ts/tsx 行數 | 其中測試 | 測試檔 |
| --- | --- | --- | --- |
| `apps/accountant` | 83,995 | 28,970 | 165 |
| `apps/customer` | 70,692 | 22,850 | 133 |
| `packages/form-kit` | 11,895 | 4,723 | 31 |
| `packages/ui` | 8,340 | 2,676 | 33 |
| `packages/cloud-drive` | 6,593 | 2,985 | 13 |
| `packages/http` | 976 | 535 | 4 |
| `packages/analytics` | 732 | 513 | 2 |
| **合計** | **183,338** | **63,252（34.5%）** | **381 檔／約 4,285 個 test case** |

- 路由：事務所 **50** 條 path（46 個 lazy import）、公司端 **41** 條（40 個 lazy import）。
- feature 目錄：事務所 13 個（advance-payment、ai-credit、auth、biz-reg、company、company-task、line、payment-collection、personnel、reconcile、report-upload、settings、subscription）；
  公司端 15 個（auth、biz-reg、cloud-drive、company-task、dashboard、e-invoice、employee、invoice-export、labor-invoice、line、payroll、personnel、points、public、settings）。
- `packages/ui/src/components`：**57 個元件檔**（不含測試），其中 shadcn primitives 約 31 個、自組複合元件約 26 個（data-table、combobox、date-picker、dropzone、sidebar-nav…）；`theme.css` 有 157 個 CSS 變數宣告。
- `packages/form-kit/src/components`：49 檔；另有 6 個 hook、24 個 utils 檔。
- 他在 `origin/main` 的非 merge 增刪行：全部 +207,705／−17,417；只算 ts/tsx **+176,721／−9,184**（全體作者 +248,638／−35,689）。
  `git log origin/main --no-merges --author=LiuWilson00 --numstat --format= [-- '*.ts' '*.tsx']`

### 3.3 遷移策略實際上是什麼

來源文件（**全部由他撰寫**，見 3.4）：workspace 的 `docs/customer-react-migration/`、`docs/accountant-react-migration/`、
`docs/monorepo-consolidation/`、`docs/design-system-shadcn/`、`docs/design-system-antd-parity/`、`docs/react-drift-catchup/`、`docs/parallel-agent-dev/`；
monorepo 內的 `docs/LEDGER.md`、`DRIFT.md`、`PARITY.md`、`ROUTE-COVERAGE.md`、`VUE-DEFECTS-FOUND.md`、`CUTOVER-RUNBOOK.md`、`docs/parity/README.md`。

**時間線（文件自述＋commit 日期）**

| 日期 | 事件 |
| --- | --- |
| 2026-06-20 | 公司端 epic 起跑：新開獨立 repo，Vite＋React 19＋TS strict 骨架、測試基建、design tokens |
| 2026-06-21 | 寫出 `/port-module` skill（含 LEDGER 防重複機制）；用 Dashboard、Employee 兩個模組 dogfood |
| 2026-07-25／26 | 事務所 epic 起跑：建 pnpm monorepo（SP0）、事務所 foundation（SP1）、流程調校（SP2） |
| 2026-07-28／29 | SP-X：公司端 repo 以 `git filter-branch --index-filter` 改寫路徑後併入 `apps/customer`（保留 101 commit、`git blame` 免加參數）；隔天去重，六個重複檔改用 `packages/*` |
| 2026-07-30 | 設計系統 AntD 5 → shadcn/ui，W0–W5 一天內完成，AntD 從兩個 app 與 lockfile 完全移除 |
| 2026-08-01 起 | 模組分波移植恢復：controller＋平行 agent，每個模組一個 `port/<slug>` worktree（本機有 22 條 `port/*` 分支） |
| 2026-08-03 | 第一次真的跑起像素級 parity rig |
| 2026-08-04 | 450 個本地 commit 第一次推上遠端；寫 cut-over 手冊 |
| 2026-08-06／07 | drift catch-up（追平舊 Vue 新增的 11 項）、AntD 體驗對齊稽核（46 個元件對照 `ant-design-vue@4.1.2` 原始碼） |
| 2026-08-20 起 | 同事 A 加入：Radix → Base UI、視覺定調、補模組 |
| 2026-09-06 | v2：把員工前端與後端也併進 monorepo（本機綠燈，分支已推，**未合入 main**） |
| 2026-09-23／24 | 同事 B 在舊 repo 就地 cut-over，vendoring 上述 packages（見第 0 節） |

**策略重點**

1. **不是 strangler，是「並存移植＋全量 cut-over」。** 文件明寫不做漸進上線、不做兩框架混嵌（veaury 之類）。
   新 React app 在另一個 repo 長出來，舊 Vue 站台照常部署、照常開發；monorepo 的 `deploy.yml` 只能手動觸發且要二次確認，避免蓋到線上站。
2. **Foundation-first。** 先凍結共用底層（axios／auth store／權限 hook／router guard／layout shell／設計系統全域層），
   模組 worktree 幾乎只動自己的 `features/<module>/`。事務所端的權限模型（角色＋公司群組＋功能權限＋訂閱閘）用 6 個 hook 一次前置。
3. **共用層只寫一次。** 調研量到兩個 Vue app 的 `shared/` 有 38 個共同檔、5,993 行只差 403 行（93% 相同），
   所以表單引擎（7,386 行）與雲端硬碟（2,861 行）抽成 `packages/form-kit`、`packages/cloud-drive`，以事務所版為 canonical。
   規則：`packages/*` 不得 import `apps/*`；「只有被證實重複的才進 packages」。
4. **LEDGER 防止平行 agent 重複造輪子。** 兩層：monorepo 層（共用件註冊表）＋ app 層（模組看板、相依圖、escalation 佇列）。
   模組需要但不存在的共用件走 escalation，由 foundation 先落地。
5. **Drift 控制協定。** 因為舊 Vue 持續開發：每個模組開工記 base SHA 與涵蓋路徑；每波開始前
   `git log <baseSHA>..origin/dev -- <路徑>` 掃描；讀舊碼一律用釘在 `origin/dev` 的唯讀 worktree（`laushu-worktrees/_vue-src/`），
   因為本機 checkout 實測落後 72／102 個 commit。`DRIFT.md` 記了六輪掃描。
6. **每個模組三道閘。** (a) lint／typecheck／test／build ＋ characterization tests（舊 Vue 事務所端 0 測試，所以以 Vue 原始碼為行為規格，在 React 側從零寫）；
   (b) UI parity；(c) 兩階段對抗式 review：先對著 Vue 原始碼逐行核規格，再審程式品質。
7. **「高仿」原則。** 看起來像 bug 的舊行為也照抄，用測試釘住，登記在 `VUE-DEFECTS-FOUND.md`（647 行，42 個小節）交給產品／後端裁決。
   只有少數明列的「刻意偏離」（例如 `packages/http` 的 Bearer 改為每次請求現讀、refresh promise 在 `finally` 重置）。
8. **路由覆蓋對照。** `ROUTE-COVERAGE.md` 的腳本把 Vue router 與 React router 的 path 做 `comm` 差集 ——
   第一次跑就抓到 4 條沒有任何任務認領的公司端路由。

**Parity 怎麼驗（含誠實的缺口）**

- 原訂是 Playwright 同路由、同視窗、同資料截圖＋computed style 比對。
- 實際上 `PARITY.md` 自己寫：到 2026-08-01 為止「整個 repo 從未跑過像素級 parity」，每份模組報告都只驗到原始碼忠實度＋測試＋typecheck。
- 2026-08-03 補上 parity rig（`docs/parity/`，README 977 行）：`parity.mjs` 兩邊截全頁圖（1440×900 與 375×812）、`diff.mjs` 用 pixelmatch 算差異、
  `stylediff.mjs` 依語意角色對照 computed style、`uachrome.mjs` 掃「落回瀏覽器預設外觀」的元素（可當 CI gate）、
  另有 `structdiff`／`textdiff`／`rects`／`dialogparity`／`detailparity`／`authparity`／`asterisk`。
  做法是兩邊各起 dev server、登入同一個測試帳號、全程唯讀。
- 涵蓋範圍（README 自述）：事務所免登入 4 條＋登入後 9 條；公司端免登入 3 條＋登入後 8 條。**不是全站。**

**AntD → shadcn 怎麼做的**（`docs/design-system-shadcn/`）

- 決策：外觀維持現狀，只換底層；**不做 AntD 同名 adapter**，直接用原生 shadcn 逐元件重寫；先換設計系統再續移植（當時 7 個模組，等 12 個做完成本加倍）。
- 設定收斂成**單一 CSS 檔** `packages/ui/src/styles/theme.css`（`:root` 語意變數＋Tailwind 4 的 `@theme inline` 色票），JS 設定全刪；不做 dark mode；icon 統一 Tabler。
- 六波：W0 底座 → W1 primitives → W2 overlay／導覽（dialog、sheet、`useConfirm`、sonner）→ W3 高難度四件（Form＝RHF＋zod、DataTable＝TanStack、Combobox、DatePicker）→ W4 逐檔清空 44 個 import AntD 的檔（`message.*` 87 處、Button 103 處、38 個欄位的勞報單編輯頁）→ W5 清場。
- 結果（文件自述，對 pre-migration commit 實測）：測試 507 → 674；bundle gzip **事務所 374 → 293 KB（−21%）、公司端 625 → 464 KB（−25%）**；77 處 `!` 前綴歸零。
- 抓到的等效缺口（編譯／型別／lint 都看不出來）：Button 少了 `type="button"` 預設會誤送表單、拆掉 ConfigProvider 後日曆變英文、6 份孤兒 CSS、DateRangePicker 漏 `disabledDate`。
- 順帶發現一個既有 bug：公司端 `index.css` 沒有 `@config`，Tailwind 4 不會載 JS config → 品牌色 class 156 處長期失效。
- **誠實記錄的缺口**：baseline 截圖始終沒拍，像素級驗收未做。後續的 `design-system-antd-parity` 稽核（46 個元件對照 `ant-design-vue@4.1.2` 原始碼，只查舊版真的用到的行為）就是補這個洞；本機 worktree `laushu-worktrees/antd-parity/` 的分支 `audit/antd-parity` 停在 2026-08-07，README 的六個批次狀態都還是未完成。

### 3.4 文件是誰寫的

`git log origin/main --format=%an -- <檔案> | sort | uniq -c`

| 文件 | 行數 | 作者（commit 數） |
| --- | --- | --- |
| `docs/LEDGER.md` | 315 | 他 27、同事 A 2 |
| `docs/accountant-react-migration/LEDGER.md` | 336 | 他 34、同事 A 1 |
| `docs/customer-react-migration/LEDGER.md` | 357 | 他 17 |
| `docs/parity/README.md` | 977 | 他 27 |
| `docs/VUE-DEFECTS-FOUND.md` | 647 | 他 28 |
| `docs/DRIFT.md` | 348 | 他 11 |
| `docs/PARITY.md` | 115 | 他 11 |
| `docs/ROUTE-COVERAGE.md` | 195 | 他 8 |
| `docs/CUTOVER-RUNBOOK.md` | 164 | 他 4 |
| `README.md` | 76 | 他 4 |
| `docs/DESIGN-SYSTEM.md`、`.migration/*`（Radix → Base UI） | 311＋ | **同事 A**（不是他） |

workspace repo（`laushu/`）的 23 個 commit 全是他，epic 級 spec（research／design／tasks）共 30 個 md、約 5,000 行
（`wc -l docs/{accountant-react-migration,customer-react-migration,monorepo-consolidation,design-system-shadcn,design-system-antd-parity,parallel-agent-dev,react-drift-catchup}/*.md`）。

### 3.5 他是否主導遷移 —— 證據

- monorepo `origin/main` 的前 450 個 commit 在 2026-08-04 第一次推上遠端之前**全在他本機**（`CUTOVER-RUNBOOK.md` 記錄 `0 450`）；第一位其他作者的 commit 是 2026-08-20。
- `origin/main` commit 佔比 92.8%（3.1 節指令）；ts/tsx 新增行佔全體新增行的大宗（3.2 節）。
- 兩個 root commit（公司端骨架 2026-06-20、monorepo 骨架 2026-07-26）都是他。
- 遷移 spec、LEDGER、parity、drift、cut-over 手冊全是他寫的（3.4）。
- 反面證據：最後的正式切換、Radix → Base UI、`DESIGN-SYSTEM.md` 不是他；`laushu_neo` 在他離開後停止維護。

結論（**推斷**，但證據充分）：可以寫「主導 Vue 3 → React monorepo 遷移與 AntD → shadcn 設計系統重構」；
不要寫「完成上線」。建議措辭：「建立 React monorepo 與遷移方法；其共用套件與 app 骨架成為 2026-09 正式切換的地基」。

---

## 4. 舊 Vue 前端

快照取 cut-over 前一筆 commit（事務所 2026-09-22、公司端 2026-09-23），指令同 2.1 的 `git ls-tree`／`git show <rev>:package.json`。

| | 事務所端 `laoshuAccoutantFrontend` | 公司端 `laoshuCustomerFrontend` |
| --- | --- | --- |
| 技術棧 | Vue 3.3、vue-router 4、Pinia 2、Ant Design Vue 4.1、Tailwind 3、Sass、vue-i18n 9、Vite 5、TS 4.9、axios、tiptap（vue-3）、vuefinder | 同左（Vite 4） |
| `.vue`／`.ts` 檔 | 229／132 | 167／145 |
| `src/pages/**/*.vue` | 70 | 86 |
| router 的 `path:` 行數 | 75 | 58 |
| `src` 的 vue＋ts 行數 | 102,350 | 78,239 |
| 測試檔 | 5 | 0 |
| 他的非 merge 佔比（至快照） | 89／661；自 2025-07-17 起 89／581（15%） | 105／777；自 2025-07-17 起 105／459（23%） |
| 他碰最多的區域 | cloud-drive 元件、subscription 元件、personnel 頁、invoice 元件、report-upload | invoice 頁（88）、payroll 頁（75）、cloud-drive 元件、payroll 元件、電子發票 API |

（遷移調研當時〔2026-07-25〕記錄的事務所規模是 56,684 行／55 頁／約 50 條路由，量法與分支不同；以上表的快照指令為準，差異**待確認**。）

另外兩個前端：

- **員工端** `laoshuWorkerFrontend`：React 19＋Vite 8＋Zustand＋Tailwind 4（現況）。**repo 由他建立**（2025-07），他的重點在簽收勞報單流程、API 服務層、工商登記狀態頁。
- **管理後台** `laoshuAdminFrontend`：React 18＋AntD 5＋Vite 5＋Zustand 4；29 個 page 檔、約 30 條路由。他只有 11 個非 merge commit（優惠碼 CRUD、合作夥伴案件管理）。

現況（2026-11）：事務所與公司端 repo 都已經是 React（`origin/dev` 的 `package.json` 為 react 19、`.vue` 只剩個位數）。
workspace 的 README／CLAUDE.md 還寫著「Vue 3，正式站台」，那是 2026-09 之前的狀態。

---

## 5. 時間線（依他的 commit）

指令：對每個 repo 跑 `git log --all --no-merges --author=LiuWilson00 --format='%ad|<repo>|%s' --date=format:%Y-%m`，
monorepo 排除 v2 分支（共 1,064 筆），再依月份彙總。主題摘要由 commit subject 歸納（**摘要本身是推斷**）。

| 月份 | 筆數（後端／事務所／公司／員工／後台／monorepo／workspace） | 主題 |
| --- | --- | --- |
| 2025-07 | 2／1／11／1／–／–／– | 加入專案。勞報單簽收連結、事務所品牌化（logo／favicon）、為各 repo 建 CLAUDE.md；開員工端 repo |
| 2025-08 | 26／19／14／9／–／–／– | 雲端硬碟（後端模組＋兩個前端的檔案總管）、薪資系統（週期／範本／匯出）、員工端 Next.js → Vite |
| 2025-09 | 13／5／15／–／–／–／– | 電子發票平台（ezPay 字軌同步、歷程查詢）、薪資歷史匯入與匯出 |
| 2025-10 | 8／6／20／–／–／–／– | 發票折讓與歷史化、薪資 ZIP 批次下載與範本匯入、事務所端發票設定 |
| 2025-11 | 8／4／2／–／–／–／– | 權限系統：角色、功能權限、公司群組、子帳號 |
| 2025-12 | 21／8／1／–／–／–／– | 權限修補與測試文件；訂閱與金流閘道（OEN）、延後降級 |
| 2026-01 | 5／3／2／–／–／–／– | 訂閱用量限制、對帳與審計日誌、功能鎖定 UI |
| 2026-02 | 8／2／2／–／–／–／– | 訂閱 V2；發票多平台（Amego adapter＋平台能力系統）；勞報單多格式匯出 |
| 2026-03 | 9／10／1／1／1／–／– | 訂閱 V3 方案流程、報表上傳儀表板；開始導入 skill 與規格驅動流程 |
| 2026-04 | 9／9／2／–／–／–／– | V3 方案擴充、隱藏方案、帳單週期切換、webhook 缺口修補 |
| 2026-05 | 60／19／19／4／9／–／– | 最密集的功能月：對外合作夥伴 API 與工商登記橋接、優惠碼、消費紀錄、發票／薪資匯出格式；每個 ticket 走 spec → review → QA |
| 2026-06 | 43／5／20／15／1／60／– | 合作夥伴整合收尾與安全修補；**公司端 React 重寫起跑**（骨架、`/port-module`、首批模組） |
| 2026-07 | 8／2／3／–／–／98／17 | **monorepo 建立**、公司端併入並去重、**AntD → shadcn 一天完成**；workspace repo 版控化 |
| 2026-08 | –／–／–／–／–／412／4 | 平行 agent 分波移植（事務所 W1–W5、公司端剩餘模組）、form-kit、cloud-drive、parity rig、drift 追平、cut-over 手冊 |
| 2026-09 | 4／–／–／–／–／1／2 | monorepo v2（併入員工端與後端，未合入）、修 20 個過時 jest suite。最後一筆 2026-09-06 |

---

## 6. 可量化、可驗證的亮點

| 亮點 | 數字 | 出處／指令 |
| --- | --- | --- |
| monorepo 主線佔比 | 589／635 commit（92.8%） | 1.2 節 |
| monorepo 程式量 | ts/tsx 183,338 行，其中測試 63,252 行（34.5%） | 3.2 節 |
| 測試 | 381 個測試檔、約 4,285 個 test case；coverage 門檻 85／84／80／82 | 3.2 節、根 `vitest.config.ts` |
| 遷移速度 | 2026-08 單月 412 個非 merge commit；首個 monorepo commit 到最後一筆約 6 週 | 第 5 節 |
| 設計系統替換的 bundle 效果 | 事務所 −21%、公司端 −25%（gzip） | `docs/design-system-shadcn/README.md`（文件自述，未重測） |
| 共用套件 | 5 個 package；`packages/ui` 57 個元件 | 3.2 節 |
| 他的程式成為上線地基 | cut-over 第一筆 commit 的 `src/` 540 檔中 539 檔與 monorepo blob 相同 | 見下方指令 |
| 後端由他建立的模組 | 12 個頂層目錄（發票平台、薪資、訂閱、權限、合作夥伴 API、雲端硬碟…） | 2.4 節 |
| 電子發票 adapter | 4 家平台共用一個 interface＋factory | 2.2 節。adapter 目錄的第一筆 commit：ezPay（2025-09-07）、Amego（2026-02-10）、ECPay（2026-07-20）**都是他**；SmilePay（2026-09-23）是同事。指令：`git log origin/dev --diff-filter=A --reverse --format='%an %ad' -- src/invoice-platform/adapters/<name> \| head -1` |
| spec 文件 | workspace repo 531 個 md、80,489 行；feature spec 26 個資料夾、fix spec 20 個；後端 `docs/` 他新增 271 檔 | `git ls-files '*.md' \| grep -v BearSkills \| wc -l`；`… \| xargs cat \| wc -l` |
| AI agent 工作流 | 自寫 14 個 skill：`spec-pipeline`、`port-module`／`port-wave`／`port-status`、`write-unit-tests`、`new-task`／`end-task`、`dev-server`／`dev-stop`／`dev-activate`、`ship-to-dev`、`post-ship`、`db-query`、`oen-test-pay`；另有 Traffic Controller CLI（`tools/traffic/`，17 檔）管理平行 worktree | `git ls-files .claude/skills .agents/skills` |
| agent 協作痕跡 | monorepo 主線他的 commit 中 376 筆帶 `Co-Authored-By: Claude …`；後端 142 筆 | `git log origin/main --author=LiuWilson00 --format=%b \| grep -ci co-authored-by` |
| 平行 agent 的實測教訓 | 5 個 agent 同跑會因為全 repo 測試重疊把 load 衝到 25 而全數掛掉 → 上限 2–3、每單元即 commit | `docs/accountant-react-migration/README.md` |
| 遷移中找到的真 bug | refresh token 被過期 access token 覆寫（靜默續期一直是壞的）；公司端品牌色 156 處失效；無限轉址 | `docs/monorepo-consolidation/README.md`、`docs/design-system-shadcn/README.md` |

「地基」那一項的指令：

```bash
git -C laoshuFrontendReact ls-tree -r origin/main | awk '{print $3}' | sort -u > neo_blobs.txt
C=$(git -C laoshuAccoutantFrontend log origin/dev --format=%H --grep='移除 Vue app' | tail -1)
git -C laoshuAccoutantFrontend ls-tree -r $C -- src | grep -E '\.(ts|tsx|css)$' | awk '{print $3}' | sort -u > a.txt
wc -l < a.txt; comm -12 a.txt neo_blobs.txt | wc -l        # 540 / 539
# 同法：merge 進 dev 的那筆 975 / 431；現況 origin/dev 1608 / 261；公司端 origin/main 760 / 221
```

注意：`origin/main` 的 blob 有 7% 的 commit 來自同事 A（Base UI 改寫動到很多 `packages/ui` 檔），所以「與 monorepo 相同」不等於「每一行都是他寫的」。

寫作時要留意的一點：monorepo 的產出是**他主導、大量由 AI agent 執行**的（376 筆 co-author、單月 412 commit）。
這本身是亮點（流程設計、閘門、LEDGER、對抗式 review），但文案不宜寫成「親手寫了 18 萬行」。

---

## 7. 不靠真後端跑 React 前端拍作品集截圖 —— 可行性

### 7.1 現況盤點

| 問題 | 答案 |
| --- | --- |
| 有瀏覽器端的 mock 模式嗎？ | **沒有。** `git grep -nE "setupWorker\|msw/browser\|VITE_MOCK\|mockServiceWorker" origin/main -- apps packages` 零命中 |
| MSW？ | 有，但只在 Vitest 的 node 端（`apps/*/src/test/msw/server.ts`）；全域 handler 各只有 1 支，其餘寫在各測試的 `server.use(...)` 裡 |
| Storybook？ | 沒有 |
| fixtures？ | 零散：`features/biz-reg/testFixtures.ts`、`features/subscription/test/fixtures.ts`，其餘內嵌在測試檔 |
| 後端 docker-compose？ | **沒有**（`git ls-tree -r --name-only origin/dev \| grep -iE 'docker\|compose'` 零命中） |
| 後端 seed？ | `pnpm seed` 只灌銀行匯款範本；`src/biz-reg/seeds/` 灌工商登記服務項目；`scripts/seed-*.ts` 是針對團隊測試庫的情境腳本（寫死只允許特定 DB 名）。**沒有「一鍵灌一整套假事務所」的本機 seed** |
| 後端的「業務展示模式」 | 有（`src/sales-demo/`，2026-11 由同事新增，以旗標 `SALES_DEMO_ENABLED` 開關，逐事務所啟用，會產生去識別的示範公司與報表）。但它是他離開後的功能，且對應的是現行 React 版前端，不是 `laushu_neo` |

前端 env 變數名（`apps/*/.env.example`）：

- 事務所：`VITE_API_URL`、`VITE_APP_ENV`、`VITE_ACCOUNTANT_CUSTOMER_HOST`、`VITE_POSTHOG_KEY`、`VITE_POSTHOG_HOST`、`VITE_POSTHOG_ENV`、`VITE_POSTHOG_ENABLE_RECORDING`
- 公司端：`VITE_API_URL`、`VITE_WORKER_URL`、`VITE_ACCOUNTANT_HOST`、`VITE_APP_ENV`、`VITE_ENABLE_POINTS_FEATURE`、PostHog 四個同上

啟動指令：`pnpm dev:accountant`（:5175）、`pnpm dev:customer`（:5173）。
parity 文件提到 `pnpm --filter <app> dev` 曾找不到 project，改用 `pnpm --filter accountant exec vite --port <port> --strictPort`。

登入狀態怎麼存（決定了怎麼偽造）：

- token：localStorage 的 `access_token`、`refresh_token`（`packages/http/src/token.ts`）。前端只 base64 解 payload 看 `exp`，**不驗簽** → 任何 `exp` 在未來的假 JWT 都會被當成已登入。
- 使用者：localStorage 的 `user`、`permissions`、`accountType`（`apps/accountant/src/store/auth.ts`），`main.tsx` 在首次 render 前同步讀入。
- 進入受保護頁面時會打的端點（至少）：`GET /auth/accountant/me`、`GET /permissions/me`、`GET /subscription/current`、`GET /subscription/check-feature/*`、401 時 `POST /auth/refresh-token`。
- 回應信封：`{ statusCode, message, data }`。
- 各頁自己的資料端點：事務所 25 個 api 檔、約 208 個 URL 字面值；公司端 28 個 api 檔、約 138 個。**不可能全 mock，只 mock 要拍的那幾頁。**

### 7.2 建議做法：Playwright 攔截請求＋塞 localStorage（不啟後端、不改 repo）

可行，工作量估 **0.5–1 天拍 4–6 個畫面**（推斷）。repo 裡的 parity 腳本（`docs/parity/parity.mjs` 等）本來就用 `page.route('**/*', …)`，是現成範本。

1. **取一份乾淨的原始碼，不碰現有工作目錄。** 不要用 `git worktree add`（會寫入來源 repo 的 `.git`），改成匯出：
   `git -C laoshuFrontendReact archive origin/main | tar -x -C <暫存目錄>`，然後在暫存目錄 `pnpm install`。
   版本選擇：`origin/main` 是 Base UI＋新視覺定調後的樣子；若要拍「他完成 shadcn 遷移當下」的樣子，改用 2026-08-07 前後的 commit（例如分支 `audit/antd-parity`）。
2. **寫 `.env`**：`VITE_API_URL` 指到一個不存在的本機位址即可（請求會被攔截）；`VITE_APP_ENV` 設開發值；PostHog 的 key 留空（確認 `initPostHog` 在沒 key 時不送出 —— **待確認**，保險起見在 Playwright 裡一併攔掉對外請求）。
3. **起 dev server**：`pnpm --filter accountant exec vite --port 5183 --strictPort`。
4. **Playwright 腳本**（放暫存目錄，`npm i playwright`）：
   - `context.addInitScript` 寫入 `access_token`／`refresh_token`（自製 JWT，payload 帶未來的 `exp`）、`user`、`permissions`（全功能 ALL）、`accountType`（ROOT）。
   - `page.route('**/*')`：非本機的請求一律攔截；對 7.1 列的開機端點回固定 JSON；對要拍的頁面的列表／詳情端點回**自編的示範資料**；其餘回 `{ statusCode: 200, message: 'ok', data: [] }` 或空分頁，讓畫面落在空狀態而不是錯誤。
   - 示範資料的形狀從該 feature 的測試檔（`server.use(http.get(...))` 的回應）與 `types.ts` 抄，**內容全部換成虛構的公司名／人名／金額**。
   - 固定視窗 1440×900（與手機 375×812），`page.screenshot({ fullPage: true })`。
5. **建議拍的畫面**（資料形狀單純、視覺有代表性）：登入頁（免 mock）、公司列表＋公司詳情、人員／權限管理、訂閱方案頁、收件任務列表、form-kit 的表單填寫頁、雲端硬碟；公司端可拍儀表板、勞報單列表／編輯、薪資總覽、電子發票。

**完全免後端、今天就能拍的**：兩個 app 的 `/login`、`/register`、`/forget-password`、`/reset-password`（`PARITY.md` 明列這些不需要後端）。

### 7.3 其他路線與為什麼不建議

- **本機起真後端**：不實際。沒有 docker-compose；`.env.example` 有約 70 個變數（DB、JWT、S3、Email、Google、金流、發票、OEN、PostHog、Gemini…）；要自備 MySQL；
  `NODE_ENV=local` 會自動同步 schema，但沒有能灌出完整示範事務所的 seed，得手動註冊帳號、過 email 驗證、建公司與資料。估 1–2 天以上而且脆弱（推斷）。
- **連團隊的測試環境**：技術上最省事（parity rig 就是這樣做的），但那是別人的環境與帳號，資料可能含真實客戶資訊，且他已不在專案內 —— 需要對方同意。不建議當預設。
- **請團隊提供「業務展示模式」的帳號**：資料是去識別的示範資料，最適合公開截圖；但拍到的是現行產品（同事後續改過的 UI），不是他的 monorepo 版本。若只想要「產品長什麼樣」的圖，這是品質最高的來源。**待確認**是否可取得。
- **把 MSW 換成瀏覽器 worker 做成正式 demo 模式**：做得到（`msw` 已是 devDependency），但要改 `main.tsx` 並維護一整套 handler，為了幾張截圖不划算。
- **現成圖檔**：workspace 的 `e2e/screenshots/`（26 張）、`e2e/frontend/*`（QA 截圖）、`docs/customer-react-migration/modules/*/goldens/`（Vue／React 並排圖）。
  這些是在測試環境拍的，**可能含真實或可識別的資料，使用前要逐張檢查**；Vue／React 並排圖很適合拿來說明 parity 方法，但要先遮蔽。

---

## 不確定／待確認

1. **他目前與專案的關係。** 所有 repo 的最後 commit 都停在 2026-09-06，之後團隊在舊 repo 完成 cut-over 並宣告 `laushu_neo` 停止維護。是離開專案、改用別的身分，還是轉做別的事？這決定 case study 的時間寫「2025–2026」還是「2025–至今」。
2. **「主導遷移」的措辭要不要他本人與團隊認可。** 證據支持「主導 monorepo 與設計系統遷移」；不支持「完成上線」。
3. **團隊人數。** 約 7 人是合併身分後的推斷；其中兩組「帳號名／本名」是否同一人未經確認。
4. **bundle −21%／−25%、測試 507 → 674、「93% 相同」等數字**來自他寫的文件，本次沒有重跑建置驗證。
5. **事務所 Vue 的規模兩種說法**（遷移調研 56.7k 行／55 頁 vs cut-over 前快照 102k 行／70 頁）。可能是時間差加上量測範圍不同，沒有追查。
6. **Gemini／OCR、對帳（reconcile）、收款（payment-collection）、LINE 等模組的作者**沒有逐一查；它們不在他建立的 12 個目錄裡，**不要算在他頭上**。發票 adapter 已查：ezPay／Amego／ECPay 是他起的頭，SmilePay 不是。
7. **migration 流程是否由他導入**：第一支 migration 是他的 commit，但「導入」是推斷。
8. **PostHog 在 key 為空時是否完全不送出請求**（影響截圖腳本，見 7.2 步驟 2）。
9. **monorepo v2（併入後端與員工端）最後有沒有被採用。** 分支已推但未合入 main；從後續 cut-over 走「就地取代」看，應該是沒有（推斷）。
10. **resume.json 的 Next.js 標籤**：只在員工端最初兩週出現過，建議拿掉或改成 Vite。
11. **使用者數、事務所家數等營運數字**：repo 裡查不到。
12. **現成截圖能否公開**（7.3 最後一點）要逐張人工確認。

## 執行備註

- 我對六個應用 repo 跑了 `git fetch --all --prune`。`--prune` 會刪掉遠端已不存在的 remote-tracking ref（公司端、員工端、事務所端各有幾條被清掉），
  並拉進新的分支與 tag。這只影響 `refs/remotes/*` 與 tag，沒有動到任何本機分支、工作目錄或 stash；但 `--all` 的數字因此與 fetch 前略有不同
  （例：事務所全部 commit 1908 → 1907）。本文數字全部是 fetch 之後的。事後看，不加 `--prune` 會更保守。
- 分析一律用 `git ls-tree`／`git show <rev>:<path>`／`git grep <rev>` 讀指定版本，沒有依賴工作目錄的內容（工作目錄有未提交的變更，且部分落後遠端）。
- 與舊 fact sheet（`docs/redesign/projects/laushu/facts.md`）的差異：monorepo 946/2231 應改為 589/635；後端 286 應為 287（漏了 noreply 身分 1 筆）；
  「NestJS 9」在他任內正確、現況是 11；「前端正從 Vue 收斂成 React monorepo」已過時 —— 現況是兩個主要前端已在各自 repo 內改成 React，monorepo 停止維護。
