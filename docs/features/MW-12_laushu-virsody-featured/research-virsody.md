# Virsody 研究報告（MW-12）

> 查證日期：2026-11-29。所有 repo 唯讀（只用 `git log --all`／`git show`／`git grep`／`git ls-tree`，沒有 checkout、pull、stash、沒有啟動任何服務）。
> 標「推斷」的是從程式碼／歷史推出來、沒有第二個來源證實的說法。
> repo 都在 `/Users/weiliu/Desktop/Projects/` 底下。

## 0. 身分判定

指令：`git -C <repo> shortlog -sne --all`、`git -C <repo> log --all --format='%an|%ae|%cn' | sort | uniq -c`、`git config --global user.name`／`user.email`（只看網域）。

| 身分 | 判定 | 依據 |
|---|---|---|
| `LiuWilson00`（gmail.com） | 本人 | 與全域及 5 個 repo 的 `git config user.name` 相同，email 網域 gmail.com |
| `LiuWilson00`（users.noreply.github.com） | 本人 | 同 GitHub 帳號，全部是 GitHub 網頁按 Merge PR 產生的 merge commit |
| `Roy`（gmail.com，另一個信箱） | 本人 | committer 欄位是 `LiuWilson00`（house 3 筆中 1 筆 committer 為 LiuWilson00、1 筆為 Roy、1 筆為 同事 F cherry-pick／rebase；backend 2 筆同理），主題與後續 LiuWilson00 的 DevContainer commit 連續 |
| `同事 D`、`同事 A`、`同事 B`、`同事 C`、`同事 E`／`同事 E`、`同事 F`／`同事 F`、`同事 G`、`同事 H`／`同事 H`、`同事 I`／`同事 I`、`同事 J`、`同事 K` 等 | 其他人 | 沒有任何 email 或 committer 證據連到本人 |

備註：house 裡有 16 筆 author=LiuWilson00、committer=同事 F 的 commit，是 同事 F 把他的 commit rebase／cherry-pick 到別的分支，作者仍是本人，但屬於重複副本（見下）。

以下統計一律用 `--author=LiuWilson00 --author=<第二個 gmail 信箱>`（兩個 author 條件，git 以 OR 處理）。

## 1. 各 repo 數字

共用指令（`$A` = 上面兩個 `--author`）：

- 總 commit：`git rev-list --all --count`
- 作者數：`git shortlog -sne --all`（列數；同一人多個信箱會重複算）
- 首／末日期：`git log --all --format=%ad --date=short | sort | head -1／tail -1`
- 他的 commit：`git rev-list --all --count $A`、加 `--no-merges`
- 預設分支上：`git rev-list --count $A origin/HEAD`
- 行數：`git log <範圍> --no-merges $A --numstat --format= | grep -vE 'package-lock|yarn.lock|pnpm-lock|bundle|^-' | awk '{a+=$1;d+=$2}END{print a,d}'`（排除 lockfile、路徑含 bundle 的檔、二進位）

| repo | 總 commit | 身分列數 | repo 起訖 | 他的 commit（全部 ref／不含 merge） | 去重後實際 | 他的起訖 | 已進預設分支？ |
|---|---|---|---|---|---|---|---|
| `diorama-house` | 2787 | 20 | 2022-01-03 → 2025-08-27 | 48／45 | 18 筆非 merge ＋ 1 筆 merge（`origin/main` 上 19／18）；不重複主旨 19 個 | 2025-02-07 → 2025-05-08 | 是（`origin/main`） |
| `diorama-backend` | 791 | 14 | 2021-11-08 → 2025-06-13 | 8／7 | 4 筆非 merge ＋ 1 筆 merge（`origin/master` 上 5／4） | 2025-02-07 → 2025-06-05 | 是（PR #57 於 2025-06-05 併入 `origin/master`）；`origin/dev`、`origin/stage` 上 0 筆 |
| `diorama-panel` | 456 | 17 | 2021-11-27 → 2025-05-25 | 5／5 | 5 | 2025-05-25（同一天） | 否，只在 `feature/update-accpint-optimize` |
| `virsody_real_frontend` | 8 | 2 | 2025-03-26 → 2025-06-29 | 6／6 | 6 | 2025-03-28 → 2025-06-29 | 否，只在 `feature/roy-mvp`；`origin/main` 只有另一位作者的 2 筆 create-next-app 初始化 |
| `virsody-dashboard` | 67 | 3 | 2023-04-10 → 2025-06-08 | 2／2 | 2 | 2025-05-22 → 2025-06-08 | 否，只在 `feature/implement-menber-manager-page` |

佔比（去重後、預設分支）：house 19／（main 上的總數未另算；全 ref 為 48／2787 ≈ 1.7%，去重後約 0.7%）；backend 5／791 ≈ 0.6%；panel 5／456 ≈ 1.1%（未合併）。**他在主產品三個 repo 的份量都很小，而且時間集中在 2025-02 → 2025-06。**

house 的重複副本：同一串 commit 存在三份（`feature/implement-index-v2` 一份、`2025-dev__bak.2025.05.03` 一份、`main`／`2025-dev` 一份），所以「48」不能直接引用。指令：`git branch -a --contains <sha>`、`git log --all --no-merges $A --format=%s | sort -u | wc -l`（= 19）。

行數（非 merge、排除 lockfile／bundle／二進位）：

| repo | 範圍 | 新增 | 刪除 | 備註 |
|---|---|---|---|---|
| diorama-house | `origin/main` | 5372 | 1094 | 93 個檔案列。全 ref 是 14502／3481，但那是三份重複，不可引用。內含 `pages/pricing.bak.vue` 970 行（備份檔）與 locales JSON 約 900 行 |
| diorama-backend | `origin/master` | 2603 | 46 | 35 個檔案列。內含 migration 743 行、兩份文件 651 行、單元測試 411 行。全 ref 5200／85 為兩份重複 |
| diorama-panel | `--all` | 1345 | 277 | 35 個檔案列，locales JSON 佔一部分 |
| virsody_real_frontend | `--all` | 11364 | 699 | 77 個檔案列。其中 `src/types/sdk.d.ts` 6379 行是 Matterport 型別定義檔（廠商檔，推斷為複製）。再排除 `*.md`、locales 後手寫 ts／tsx／css／設定約 **+5448／−581** |
| virsody-dashboard | `--all` | 3049 | 35192 | 刪除量來自第一筆 commit 移除舊的 Vue 後台模板；新增含 Refine 腳手架與 398 行 API 文件 |

### 他的 commit 主旨（去重）

**diorama-house（`origin/main`，新 → 舊）**
- `5e072f64` 2025-05-08 Merge PR #89（定價頁）
- `62f1287c` 2025-05-03 新增定價表元件、重構定價頁
- `3fcaefb4` 2025-04-08 更新英文語系檔
- `b09e8084` 2025-03-27 chore（主旨寫移除舊語系檔，實際改的是 IndexV2 各區塊與色票）
- `232710eb` 2025-03-25 SSR／client 的語言偏好處理（`?lang=` 優先）
- `ba32ec47` 2025-03-24 Advanced／Simple 模式教學圖與導覽
- `107ad951`、`6ec64604` 2025-03-10 移除寫死的語系 JSON、改 script 名
- `025b64aa` 2025-03-09 Google Sheets 語系同步／上傳
- `f6f3e98c` 2025-02-26 修 Sass deprecation 警告、auth module
- `229a3815` 2025-02-26 兩個活動頁排版整理
- `448a4efa` 2025-02-22 IndexV2 Advanced Mode＋語系
- `9329ed32` 2025-02-22 IndexV2 Tutorial／Pricing／Testimonials／GetStarted
- `9febb173` 2025-02-20 IndexV2 Tool 區塊
- `35015a03`、`f10e53d6` 2025-02-18 IndexV2 Features／Solutions 區塊
- `1eccb7ab` 2025-02-17 i18n 支援與 IndexV2 頁面骨架
- `9645d19d` 2025-02-15、`afb3386d` 2025-02-07 設定／DevContainer
- 另有只存在於備份分支的 `1f4785e3`「bugfix: sync locale」與 2 筆 merge（PR #79、#84）

**diorama-backend（`origin/master`）**
- `afbe2d6` 2025-06-05 Merge PR #57
- `ab2c1e7` 2025-05-26 修 migration 設定讀環境變數
- `bc9bbec` 2025-05-25 方案顯示（plan display）資料表、服務、API、migration、測試與文件；上傳檔名改 HMAC-SHA256
- `a6a8413` 2025-02-10、`181a7dc` 2025-02-07 DevContainer

**diorama-panel（未合併）**：`994a3d7`、`8668423`、`edd38d1`、`c821651`、`893725b`，全在 2025-05-25：定價表元件、方案代碼與按鈕文字、語系同步腳本、開發環境 API 位址。

**virsody_real_frontend（未合併）**：`2097bcc` 03-28 Matterport SDK 支援與示範頁 → `f2b2eff` 03-29 整合 SDK bundle → `273b455` 05-29 SDK 設定、多個示範頁、型別、連線與錯誤處理 → `b2701b3` 05-30 next-intl、主題、展間頁 → `0ceb6b0` 06-01 抽屜元件 → `509051c` 06-29 zustand、展間頁重構、操作說明與展覽介紹抽屜。

**virsody-dashboard（未合併）**：`481d62b` 05-22 換掉舊模板；`a957a19` 06-08 使用者管理。

### 他碰過的檔案（依區域）

- house：`components/IndexV2/*`（Intro、Solution、Tool、Tutorial、ModeToggle、SimpleMode、AdvancedMode、TestimonialSection、GetStarted）、`components/views/PricingTable/*`、`pages/indexV2/index.vue`、`pages/index.vue`（1 行）、`pages/pricing.vue`、`pages/activity/*`（2 檔，排版）、`plugins/i18n/i18n.js`、`plugins/i18n/localize.js`、`scripts/sync-locales.js`、`scripts/upload-locales.js`、`store/language.js`、`store/auth.module.js`、`locales/*.json`、`assets/css/*`、`assets/img/index-v2/*`、`nuxt.config.js`、`.devcontainer/`。**3D 相關目錄（`utils/babylonjs-extension`、`utils/game`、`components/Exhibition`、`components/Alias`）他只有 2 筆**（`utils/game/index.ts` 3 行、`components/Alias/InteractionController/data.ts` 9 行，都是順手的設定修正）。指令：`git log origin/main --no-merges --format=%an -- <上述四個目錄> | sort | uniq -c`。
- backend：`src/payment/*`（plan-display／plan-feature 實體、服務、DTO、spec）、`src/controllers/plans/plans.controller.ts`、`src/migrations/*`、`src/file-upload/file-upload.service.ts`、`ormconfig*.js`、`docs/migration-guide.md`、`docs/testing-guide.md`、`.devcontainer/`。
- panel：`src/components/PricingTable/*`、`src/page/update-account/index.vue`、`src/api/plans/index.js`、`scripts/sync-locales.js`、`scripts/upload-locales.js`、`src/locales/*`、`src/scss/*`。
- real_frontend：見第 2 節。
- dashboard：`src/app/users/*`、`src/app/auth/login/page.tsx`、`src/providers/*`、`src/utils/storage.ts`、`src/interfaces/index.ts`、`API_USER_ADMIN.md`、腳手架檔。

## 2. 他實際做了什麼

### 2.1 virsody_real_frontend（實景展間前端原型，6／8 commits）

定位：Next.js 15（App Router、turbopack）＋ React 19 ＋ Tailwind 4 的原型。專案骨架（create-next-app）是另一位作者的 2 筆 commit，其餘全部是他。**整個分支沒有合併到 main，也沒有部署證據。**

**(a) SDK 的四種載入方式，逐一試過**（`src/app/matterport/`，都是示範頁）

| 路由 | 檔案 | 做法 |
|---|---|---|
| `/matterport` | `page.tsx` | npm 套件 `@matterport/sdk` 的 `setupSdk(key, { iframe })`，iframe 指向 Matterport 官方託管的 showcase |
| `/matterport/script-method` | `script-method/page.tsx` | 用 `<script>` 載官方 CDN 的 bootstrap `sdk.js` |
| `/matterport/advanced` | `advanced/page.tsx` | `setupSdk` ＋ 自己的 three.js 疊加畫布（見 c） |
| `/matterport/bundle`、`/simple-bundle`、`/tags-example` | 各自 `page.tsx` | **SDK Bundle**：把 Matterport 的 showcase bundle 整包放進 `public/showcase-bundle/`（599 檔、約 26 MB；`git ls-tree -r -l origin/feature/roy-mvp public/showcase-bundle`），iframe 載同源的 `/showcase-bundle/showcase.html?m=…&applicationKey=…`，再用 `iframe.contentWindow.MP_SDK.connect(contentWindow)` 連線 |

最後 MVP 頁選的是 Bundle 方式。原因（推斷）：只有 Bundle 版才開放 `Scene` API（能往場景加節點／元件），而且同源 iframe 才能直接拿 `contentWindow.MP_SDK`。

**(b) 連線與錯誤處理**

- `src/lib/matterport.ts`：`connectToMatterportSDK(window)` 包一層，`MP_SDK` 不存在回 `null`，連線例外往上丟。
- `src/app/virtual-exhibition/hooks/useMatterportSdk.ts`：`initialize(iframe)` 先檢查 `contentWindow.document.readyState === "complete"`，已載完就直接連，否則掛 `load` 事件（處理 iframe 比 React effect 早載完的競態）；三種失敗分開寫進 store：拿不到 contentWindow、`MP_SDK` 未載入、`connect` 丟例外。回傳清除函式移除 listener。
- `ExhibitionViewer.tsx`：iframe 用 callback ref（`ref={setIframeNode}`）觸發初始化；loading／error 兩個覆蓋層讀 store；iframe 參數關掉 Matterport 自帶 UI（`help=0&brand=0&title=0&search=0&measurements=0&tourcta=0…`），改由自家工具列接手。
- 型別：`src/types/sdk.d.ts`（6379 行，Matterport SDK 型別宣告）取代早先自己寫的 94 行 `matterport.d.ts`；連線處仍有 `@ts-ignore`。

**(c) 把 3D 物件放進 Matterport 場景：兩條路都做了示範，沒有進 MVP 頁**

1. Scene 節點／元件（`/matterport/bundle`，`bundle/page.tsx` 約 830 行＋`ModelControls.tsx`、`LightControls.tsx`）：
   - `sdk.Scene.createObjects(1)` → `sceneObject.addNode()` → `node.addComponent("mp.gltfLoader", { url, localPosition, localRotation, localScale, colliderEnabled })` → `node.start()`，載入 `public/models/` 下的一個 GLB。
   - 燈光同樣走元件：`mp.ambientLight`、`mp.directionalLight`（主光、前、頂、側四組預設）。
   - `mp.transformControls` 元件綁到模型節點當 gizmo；用 `node.obj3D`（SDK 暴露的 three.js Object3D）的 `change` 事件，加上包裝 control 的 `transform` 方法，把拖曳結果同步回 React state；反向則由滑桿（位置／旋轉／縮放範圍常數）寫回 `node.position`、`node.obj3D.rotation`、`node.scale`。
   - 這條路**沒有直接 import three**，用的是 Matterport 內建的元件。
2. 自有 three.js 疊加畫布（`/matterport/advanced`，`advanced/page.tsx`）：
   - 在 iframe 上疊一個透明 `<canvas>`，自己建 `THREE.Scene`／`PerspectiveCamera`／`WebGLRenderer({ alpha: true })`，用 `GLTFLoader` 載模型。
   - `mpSdk.App.state.waitUntil(phase === PLAYING)` 後訂閱 `mpSdk.Camera.pose`，每次 pose 更新把 three 相機位置設成 pose.position × 係數、旋轉用 `Euler(x, y, z, "YXZ")` 轉四元數，讓疊加物件跟著 Matterport 相機動。
   - 這是概念驗證：沒有對齊 FOV／投影矩陣、沒有遮擋（模型永遠畫在實景上面）、縮放係數是手調的。**只能寫成「試過相機同步的疊加做法」，不能寫成完成品。**

**(d) Tag／Sweep 導覽（MVP 頁真正用到的 3D 互動）**

`src/app/virtual-exhibition/store/matterport.ts`（zustand）：
- `setSdk` 時訂閱 `sdk.Tag.data`（onAdded／onRemoved／onUpdated）與 `sdk.Sweep.data`，把 Matterport 的 observable collection 鏡射成 React 可訂閱的陣列；重設前先 `cancel()` 舊的 tag 訂閱。
- `moveToTag(tag, mode)`：在 `enabled` 的 sweep 裡找離 `tag.anchorPosition` 最近的一個（`src/utils/distance.ts`）→ `calcRotationToTarget`（`src/utils/rotation.ts`：`yaw = atan2(-dx, -dz)`、`pitch = atan2(dy, hypot(dx, dz))`，轉成度）→ `sdk.Sweep.moveTo(id, { rotation, transition })`（`fly`／`FADEOUT` 兩種轉場）→ `sdk.Tag.allowAction(id, { navigating: true })` → `sdk.Tag.open(id, { force: true })`。
- UI 端：`ExhibitionIntroDrawer/components/PointContent.tsx` 列出所有 tag，點一下 → 設定目前點位、切到 detail 分頁、呼叫 `moveToTag`；`PointDetailContent.tsx` 顯示該 tag 的 label／description。
- 「展品擺放」在 MVP 頁裡其實是 **Matterport 空間本身的 Tag**（在 Matterport 後台標的點），前端沒有自己的展品資料模型或後端 API。

**(e) 狀態管理**
- 全域：`store/matterport.ts`（sdk、loading、error、tags、sweeps、moveToTag）。`useMatterportSdk` 對每個欄位各用一個 selector，避免整個 store 變動造成重繪。
- 區域：每個抽屜自己一個小 zustand store（`ExhibitionIntroDrawer/index.tsx` 的 isOpen／currentTab／currentPoint；`OperatingInstructionsDrawer.tsx` 同型），工具列用匯出的 hook 開關。
- `hooks/useExhibition.ts`：`showViewer`、`currentMode`（explore／autoTour）用 `useState`。**autoTour 只有狀態旗標，沒有自動導覽邏輯。**

**(f) UI**
- `src/components/ui/Drawer.tsx`（＋`useDrawer.ts`、`DrawerDemo.tsx`、`/test-drawer`）：四方向滑入、四種尺寸、Esc 關閉、`createPortal` 版本、`backdrop-blur`。
- `components/PluginContainer.tsx`：viewer 載入完才掛；上下左右四個「插件區」，外層不吃指標事件、各區自己 `pointer-events-auto`，避免覆蓋層擋住 iframe 的拖曳。
- `src/components/widgets/ToolBar/`：底部工具列（操作說明、樓層、全螢幕、導覽手冊、選單）；**只有「操作說明」和「選單」兩顆有接 onClick**，其餘是外觀。
- `IntroOverlay.tsx`、`ActionButton.tsx`、`ExhibitionInfo.tsx`、`ViewerControls.tsx`、`LanguageToggle.tsx`；`src/styles/theme.ts`（242 行設計 token）、`src/components/Typography.tsx`、`tailwind.config.ts`。

**(g) i18n**
- `next-intl` 4：`next.config.ts` 掛 `createNextIntlPlugin("./src/i18n/request.ts")`，但 `request.ts` 的 locale **寫死 `zh`**；實際切換靠 client 端 `src/i18n/LanguageProvider.tsx`（`IntlProvider` ＋ `localStorage`，zh／en 兩份各 30 行 JSON）。
- 沒有做 locale 路由（沒有 `[locale]` segment、沒有 middleware）。抽屜分頁標題（「點位」「展覽」）是寫死的中文，沒走翻譯。

**(h) 效能**：沒有找到針對效能的實作（沒有 LOD、貼圖壓縮、instancing、延遲載入）。能講的只有 zustand selector 粒度與 `distanceSq` 這種小處。疊加畫布示範同時在 pose 訂閱與 rAF 裡各 render 一次，屬於未優化的示範碼。

數量：`src` 下 46 個 ts／tsx、10 個 `page.tsx` 路由（`git ls-tree -r --name-only origin/feature/roy-mvp src | grep -c …`）。

### 2.2 diorama-backend（4 筆非 merge）

**不是使用者管理 API。** 實際內容：

1. DevContainer（`181a7dc`、`a6a8413`）：`.devcontainer/` 的 Dockerfile、docker-compose、devcontainer.json、postCreate.sh，讓後端在容器裡起本機開發環境。
2. 方案顯示系統（`bc9bbec`）：
   - 新實體 `plan_display`（別名、標題、原價、預設顯示天數、是否免費、群組類型 lightweight／professional、排序、啟用、`translation` JSON 欄位）與 `plan_feature`；`service_plan` 加關聯。`PlanDisplayEntity` 上有 `getCurrentPrice()`、`getDefaultServicePlan()`，以及 `@AfterLoad／@AfterInsert／@AfterUpdate` 的一致性檢查。
   - `PlanDisplayService`（搭配 `nestjs-i18n` 的 `I18nContext` 取語系）、`PlanFeatureService`。
   - `PlansController`：`GET /plans` 改回新的分組結構；舊格式搬到 `GET /plans/legacy` 保持相容；新增 `GET /plans/by-plan-display/:planDisplayId`（`ParseIntPipe`、查無資料回 404、Swagger 註解）。
   - TypeORM migration `AddPlanDisplayTables`（743 行，含建表與資料）、`ormconfig.js`／`ormconfig-migration.js`、`plan-display.service.spec.ts`（411 行單元測試）、`docs/migration-guide.md`、`docs/testing-guide.md`。
   - `file-upload.service.ts`：十多處上傳檔名由 `sha256(原檔名+時間)` 改成 `createHmac('sha256', secret)`。
3. `ab2c1e7`：migration 設定檔讀環境變數的修正。

未 commit：`diorama-backend/API_USER_ADMIN.md`（untracked）。內容是「管理員使用者 API」的說明文件（列表、分頁、搜尋等），同一份檔案有 commit 在 dashboard 的 `a957a19`。**文件描述的後端端點不是他寫的**：`git log --all -S"external-token" -- src` 指向 2022 年其他作者的 commit。推斷這份文件是他為了做 dashboard 的使用者頁，整理既有 API 而產生。

### 2.3 virsody-dashboard（2 筆，未合併）

- `481d62b`：把原本的 Vue／Vuetify 後台模板整個換成 **Next.js 14 ＋ Refine ＋ MUI** 腳手架（442 檔變動，+9524／−54679，含 lockfile）。新增的頁面多數是 Refine 產生器的預設範例（`blog-posts`、`categories`），屬於換框架起手，不是功能開發。
- `a957a19`：使用者管理：`src/app/users/page.tsx`（510 行，列表）、`src/app/users/show/[id]/page.tsx`（415 行，詳情、重設密碼、產生外部 token）、`src/app/auth/login/page.tsx`、`src/providers/authProvider.ts`、`src/providers/data-provider/index.ts`（+109，接後端分頁格式）、`src/utils/storage.ts`（164 行）、型別與文件。

### 2.4 diorama-house（主產品前台）

他做的是**行銷面與基礎建設，不是 3D 展間**：

1. 新版首頁 IndexV2：`components/IndexV2/` 九個區塊元件與 `pages/indexV2/index.vue`。`origin/main` 的 `pages/index.vue` 目前就是引用這些元件（Intro、Solution、Tool、Tutorial、PricingTable、TestimonialSection、GetStarted）。該目錄的 commit 作者分布：他 10、同事 F 10、同事 E 1（`git log origin/main --format=%an -- components/IndexV2 components/views/PricingTable | sort | uniq -c`）。也就是他搭出主體，另一位同事接著修版面與背景。
2. 定價表元件（PricingCard／PricingSection／Feature／PricingTable）與 `pages/pricing.vue` 重構（197 行換成引用元件）。
3. i18n 流程：
   - `scripts/sync-locales.js`（120 行）：用 Google Sheets API 讀試算表的指定分頁，表頭是 `Key`／註釋／各語言代碼，把 `a.b.c` 形式的 key 展開成巢狀物件，寫成 `locales/<lang>.json`；`package.json` 加 `locale:sync`。
   - `scripts/upload-locales.js`（255 行）：反向把本機語系推上試算表（用 `googleapis`）。
   - `plugins/i18n/i18n.js`：語言決定順序改為 `?lang=` query → request header（SSR）／localStorage → 瀏覽器語言，支援 zh／en／jp，SSR 與 client 兩邊一致。
   - 一度把 `locales/*.json` 移出版控改由同步產生（`107ad951`），後來英文檔又 commit 回來（`3fcaefb4`）。
4. DevContainer、Sass deprecation 警告、auth store 小修、兩個活動頁排版。


### 2.5 diorama-panel（5 筆，未合併）

同一天（2025-05-25）在 `feature/update-accpint-optimize`：把同一套定價表元件搬到 panel 的升級方案頁（`src/page/update-account/index.vue`），接 backend 新的 plan-display API（`src/api/plans/index.js`），加方案代碼與按鈕文字，並把 house 的語系同步腳本搬過來。`.env.development` 有被他改動並 commit（未開啟）。

### 2.6 未 commit 的工作

`git status --short`（過濾掉 env／key 類檔名後）：只有 `diorama-backend/API_USER_ADMIN.md` 一個 untracked 檔，其餘四個 repo 沒有其他未 commit 的變更。三個目前所在分支（`feature/implemeny-dev-container`、`feature/implement-menber-manager-page`、`feature/roy-mvp`）的內容都已 commit 並推到 origin，其中只有第一個合併了。

## 3. 主產品技術概觀（產品脈絡，不是他的作品）

**diorama-house（前台＋展間 viewer）**
- Nuxt 2.15（Vue 2、SSR、webpack 4）、TypeScript 混用、vue-i18n 8、GSAP、Storybook 6。**不是 Vue 3**；resume.json 的 `Vue 3` 標籤與 repo 不符。
- 3D 引擎：**Babylon.js 5**（`babylonjs`、`babylonjs-loaders`、`babylonjs-gui`、`babylonjs-materials`）＋私有套件 `@<私有 scope>/babylon-structure`（場景結構核心，原始碼不在這個 repo，只在 `node_modules`）。不是 three.js、不是 R3F。
- `utils/babylonjs-extension/`：三種相機（ArcRotate、FPS、TPS）、三種 World（Default、Advanced、VirsodyBasic）、`InteractivePoint`、`PointerMovement`、自帶的 `CSS3DRenderer`。
- 多人：`utils/game/`：`colyseus.js` 連 `multiplayer` 房間，`@colyseus/schema` 同步；自己的 avatar（`AvatarPlayer`／`AvatarOthers`／`TextBubble`）、表情、留言。伺服器端不在這五個 repo 裡。
- 展間 UI：`components/Exhibition/`（控制列、留言、reaction、分享、推薦展覽）、`components/Alias/`（小地圖、導覽地圖、鍵盤提示、avatar 選擇、貼紙）。
- 效能手法（`git grep -il` 關鍵字計數，範圍 `utils components pages plugins store`）：`SceneOptimizer` 1 檔（`Basic.ts`）、lightmap 設定 1 檔；`addLODLevel`、KTX2、Draco、instancing、`freezeWorldMatrix`、octree 都是 0 檔。更多細節可能在私有套件裡，這裡看不到（推斷）。
- 數量（`origin/main`）：`pages/` 25 個 `.vue`、`components/` 109 個 `.vue`。路由含 `/exhibition/:showroom`、`/embed/:showroom`、`/r/:alias`（各有作品索引與 detail 子路由）、`/exploration`、`/pricing`、`/campus`、`/curation`、活動頁。
- 2025 年後 `origin/main` 的 commit 作者：同事 F 33、同事 H 38、他 19、同事 G 7 等；3D 四個目錄的主要作者是 同事 C 176、同事 B 157、同事 A 146、同事 D 64。

**diorama-panel（策展人後台／編輯器）**
- Vue 2.7 ＋ Vue CLI 4 ＋ Vuetify 2 ＋ Vuex 3 ＋ vue-rx；`@babylonjs/core` 只用在 `ModelViewer.vue`（3D 模型預覽）。
- 路由 17 個 `path`：展覽列表、建立（選主題）、`/exhibitions/:expoId/edit/`、`/exhibitions/:expoId/map/`（展位配置，推斷）、帳號、方案、購買紀錄等。63 個 `.vue`。
- 展品怎麼放進展間：後端有 `exhibition-scenes`、`exhibition-assets`、`advance-scene-models`、`advance-scene-assets` 等模組，panel 以表單／地圖方式把素材綁到場景模板的展位（推斷，沒有逐檔讀）。

**diorama-backend**
- NestJS 8 ＋ TypeORM 0.2 ＋ MySQL（`mysql2`）＋ Redis（cache、throttler）＋ S3（`aws-sdk`）＋ JWT／Passport（local、Google OAuth）＋ Swagger ＋ nestjs-i18n ＋ winston／Sentry；金流套件 newebpay、ezpay 發票。
- 數量（`origin/master`）：33 個 controller 檔、**143 個路由裝飾器**（`git grep -cE "@(Get|Post|Put|Patch|Delete)\(" origin/master -- src` 加總）、49 個 entity 檔。模組：auth、users、teams、exhibitions、exhibition-scenes／assets、advance-* 四組、payment、coupon、file-upload、music、sticker、survey、banners、seo、external、mail、tasks。

**virsody-dashboard（內部管理後台）**：`main` 上是其他人寫的 Vue 後台（46＋19 commits）；他的 Next.js／Refine 改寫只在未合併分支。

## 4. 值得寫進案例的技術亮點（他做的）vs 別人搭的

可以寫（都在 `virsody_real_frontend` 的 `feature/roy-mvp`，除非另註）：

1. **同源 SDK Bundle 連線**：`public/showcase-bundle/` ＋ `hooks/useMatterportSdk.ts`。把 showcase 放自己網域，iframe 同源後直接 `contentWindow.MP_SDK.connect()`；處理「iframe 先載完」的競態與三種失敗路徑。並保留四種載入方式的對照頁。
2. **Tag 導覽演算法**：`store/matterport.ts` 的 `moveToTag` ＋ `utils/distance.ts`、`utils/rotation.ts`。最近 sweep 搜尋 → 由兩點算 yaw／pitch → `Sweep.moveTo` 帶 rotation 與轉場 → `Tag.allowAction`＋`Tag.open`。讓「點清單裡的一個點位」變成「走過去、轉頭看、打開說明」。
3. **把 Matterport 的 observable 接進 zustand**：`Tag.data`／`Sweep.data` 的 onAdded／onRemoved／onUpdated 鏡射成 store 陣列，React 元件用 selector 訂閱。
4. **Scene 元件注入 3D 模型＋gizmo 雙向同步**（示範頁）：`matterport/bundle/page.tsx`。`mp.gltfLoader`、`mp.directionalLight`／`mp.ambientLight`、`mp.transformControls`，以及 gizmo ↔ React 滑桿的雙向同步。
5. **three.js 疊加畫布跟隨 Matterport 相機**（示範頁、概念驗證）：`matterport/advanced/page.tsx`。訂閱 `Camera.pose`，YXZ Euler → quaternion。要註明限制（無遮擋、未對齊 FOV）。
6. **覆蓋層不擋 3D 操作的插件容器＋通用抽屜**：`PluginContainer.tsx`、`components/ui/Drawer.tsx`。
7. （主產品，已上線分支）**Google Sheets 語系同步流程**與 **SSR／client 一致的語言判定**：`diorama-house/scripts/sync-locales.js`、`plugins/i18n/i18n.js`。
8. （主產品）**新版首頁 IndexV2 與定價表**，以及後端的 **plan-display 資料模型＋相容舊版的 API**（`/plans`、`/plans/legacy`）。

別人搭的／不是他的：
- real_frontend 的 create-next-app 骨架（另一位作者，2 筆）；`public/showcase-bundle/` 與 `src/types/sdk.d.ts` 是 Matterport 的檔案。
- 主產品整個 Babylon 展間、相機、多人連線、avatar、小地圖、留言、策展編輯器、後端核心模組、金流、上傳。
- dashboard `main` 上既有的 Vue 後台。

## 5. 本機跑 virsody_real_frontend 截圖／錄影的可行性

現況：
- 環境變數：**不需要**。SDK key 與 model SID 是寫死在原始碼常數裡（`src/app/virtual-exhibition/config/matterport.ts` 的 `MATTERPORT_CONFIG.SDK_KEY`／`MODEL_SID`，以及 `src/app/matterport/constant.ts`、`bundle/page.tsx` 的 `SDK_CONFIG`）。值是否存在：是。repo 裡沒有 `.env*`（只有 `next-env.d.ts`）。
- 啟動指令：`npm run dev`（`next dev --turbopack`，預設 port 3000）。路由：`/virtual-exhibition`（MVP 頁）、`/matterport/bundle`（模型注入示範）、`/matterport/tags-example`、`/test-drawer`、`/test-typography`。
- `_sources` 副本：`/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources/virsody_real_frontend` 存在，是從本機 repo clone 的，停在 `feature/roy-mvp` 的 `509051c`，工作區乾淨，`node_modules` 已安裝（頂層 74 項，含 `next`），也有 `.next` 快取。所以**起得來**。
- 既有素材怎麼截的：`tools/capture/projects/_archive-sites.mjs` 截公開官網首頁（01、02）；`tools/capture/projects/virsody-3d.mjs` 用 Playwright（`--use-angle=metal`）截公開站上官方帳號的公開展間（11–13 截圖、14 影片），不起本機服務。
- 阻礙：`virsody-3d.mjs` 檔頭註記「本機的 virsody_real_frontend 跑不起來（Matterport SDK key 已停用，回 403 `sdk.key.inactive`）」。**我這次沒有重新驗證**（規則是不啟動服務；也不該把 key 送去外部測）。若屬實，iframe 內 showcase 連不上，`/virtual-exhibition` 會停在錯誤覆蓋層。

結論：**照現況不實際**；要能錄，需要使用者提供一把有效的 Matterport SDK key。配方如下（只動 `_sources` 副本，不動原 repo）：

1. 使用者到自己的 Matterport 帳號的開發者工具啟用／新建 SDK key（網域允許 `localhost`）。
2. 在 `_sources/virsody_real_frontend` 把上述三處常數的 key 換掉（最少改 `src/app/virtual-exhibition/config/matterport.ts`；要錄模型注入再改 `bundle/page.tsx`）。model SID 可沿用原值；若原空間已下架，改用 Matterport 官方文件範例裡的公開示範空間（待驗證：有效 key 是否能載入別人的公開空間、該空間是否有 Tag 可供點位清單顯示）。
3. `cd` 到副本 → `npm run dev` → 開 `http://localhost:3000/virtual-exhibition`。
4. Playwright 參數照 `virsody-3d.mjs`（`--use-angle=metal --ignore-gpu-blocklist`）。腳本流程：等載入覆蓋層消失 → 點「探索」→ 截工具列 → 開選單抽屜 → 切「點位」→ 點一個 tag，錄 `moveToTag` 飛過去並打開標籤的 6–9 秒。
5. `/matterport/bundle`：點「載入模型」→ 拖 gizmo，錄 5 秒。
6. 風險：bundle 是 2025-03 的版本，Matterport 可能已不接受舊版 bundle（待驗證）。

不需要 key 就能截的只有 `/test-drawer`（抽屜示範）與 `/test-typography`，以及 `/virtual-exhibition` 的介紹覆蓋層（背景會是錯誤或空白）。這些畫面說服力低，不建議當主素材。**不要為了截圖去 mock SDK 回應假造展間畫面。**

替代方案：沿用現有 11–14（公開站的 Babylon 展間），但圖說要寫清楚那是「產品本體」，不是他寫的展間引擎。若要放他親手做的畫面，公開官網首頁（01／02）反而最接近：`origin/main` 的首頁就是他起頭的 IndexV2（與另一位同事共同完成；線上版是否等於 `origin/main` 屬推斷）。

## 不可宣稱的事

- 他開發了 Virsody 的 3D 展間引擎、策展編輯器、多人連線、avatar、後端核心或金流。（都是其他人，2022 起）
- 主產品是「Vue 3」。（實際 Nuxt 2／Vue 2；panel 是 Vue 2.7。NestJS 正確）
- 主產品用 three.js。（實際 Babylon.js 5；three.js 只出現在他的實景原型示範頁）
- 實景展間（Matterport 版）已上線／已交付。（未合併分支上的原型，key 現已停用）
- MVP 展間頁有「用 three.js 在實景裡擺展品」。（MVP 頁只有 Tag／Sweep 導覽；模型注入與疊加畫布只在示範頁）
- 自動導覽功能。（只有模式旗標）
- 完整多語系路由。（server 端寫死 zh，client 端切換 zh／en）
- 做了效能優化（LOD、壓縮、instancing）。（沒有）
- 後端使用者管理 API 是他寫的。（他寫的是 dashboard 的前端頁與一份 API 文件）
- dashboard 使用者管理、panel 定價表「已上線」。（兩者都在未合併分支）
- 引用「48 commits」「14,502 行」這類未去重的數字。

## 不確定／待確認

1. 他在團隊的正式角色與合作形式（外包／技術夥伴／兼職）、是否還有 git 以外的貢獻（架構討論、review、部署）。git 只看得到 2025-02 → 2025-06。
2. `Roy` 那個信箱判定為本人的依據是 committer 欄位與主題連續性，請本人確認。
3. 線上 virsody.io 首頁是否就是 `origin/main` 的 IndexV2 版本（推斷是）；首頁現況有多少是他、多少是後續同事修改。
4. 實景展間原型的來由與結局：是提案／內部試作？有沒有給客戶看過？為何沒有合併？
5. Matterport SDK key 是否真的停用（依據是既有擷取腳本的註記，本次未重測）；舊 bundle 是否還能用；公開示範空間是否可用。
6. `src/types/sdk.d.ts` 是從 SDK 套件複製還是工具產生（推斷為複製）。
7. panel 的 `feature/update-accpint-optimize` 與 dashboard 的 `feature/implement-menber-manager-page` 後來有沒有以別的形式上線（本機 ref 看不到）。
8. backend 的 plan-display 只在 `origin/master`，`origin/dev`／`origin/stage` 沒有；實際部署的是哪個分支不明。
9. 主產品的展品擺放機制、效能手法在私有套件 `@<私有 scope>/babylon-structure` 裡，本報告沒有讀該套件原始碼，相關描述為推斷。
10. 現有素材 11–14 畫面中有展覽名稱與海報，使用前需本人確認可公開（`src/content/media/virsody.ts` 已有同樣註記）。
11. 作者「身分列數」不是人數：同一人多個名稱／信箱會重複（例如 house 20 列，實際約 13–14 人，推斷）。
