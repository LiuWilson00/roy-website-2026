# Virsody｜線上策展平台（slug: virsody）

> 對應 `src/data/resume.json` portfolio id：`virsody`｜MW-2 初版 2026-11-29；**MW-12 重新查證並改寫（2026-11-29）**：MW-2 漏看了主產品的三個 repo。
> 每個數字的指令與完整推導在 `docs/features/MW-12_laushu-virsody-featured/research-virsody.md`（下稱「研究筆記」）。
> repo：`~/Desktop/Projects/diorama-house`（主產品前台＋展間）、`diorama-backend`、`diorama-panel`（策展後台）、`virsody_real_frontend`（實景展間原型）、`virsody-dashboard`（內部管理後台）。
> 使用者的 git 身分：`LiuWilson00`（gmail／GitHub noreply），以及一個顯示名 `Roy` 的 gmail 信箱（committer 是 LiuWilson00、內容與後續 commit 連續，判定是本人——**請使用者確認**）。

- 一句話：免安裝 App、打開網頁就能佈展的 3D 虛擬展覽空間，可放圖片、影片與 3D 模型（官網文案）。
- 給誰用：學校成果展與社團、設計展、品牌與個人創作者（官網首頁的情境分類）。
- 問題：產品 2022 年上線，展間引擎與策展編輯器已成熟。使用者加入時（2025-02）處理的是外圍：官網首頁、方案寫死、翻譯靠工程師改檔；以及探索「把實景掃描空間當展間」的新方向。（依他的 commit 內容整理；動機是推斷）
- 我的角色與負責範圍：熊熊幹大事（`beardo`）的技術夥伴。**他的佔比不大，而且不在 3D 引擎**：

  | repo | 他的 commit（去重、不含 merge）／全部 | 期間 | 是否進主線 | 做了什麼 |
  |---|---|---|---|---|
  | `diorama-house` | 18／2787 | 2025-02-07 → 2025-05-08 | 是（`origin/main`） | 新版首頁 IndexV2（九個區塊元件；該目錄 commit 他 10、同事 10）、定價表元件與定價頁、Google Sheets 語系同步／上傳腳本、`?lang=` 的 SSR／client 一致處理、DevContainer。3D 目錄只有 2 筆瑣碎修改 |
  | `diorama-backend` | 4／791 | 2025-02-07 → 2025-06-05 | 是（`origin/master`） | DevContainer；方案顯示系統：`plan_display`／`plan_feature` 實體、service、`GET /plans` 改新分組結構、舊格式留在 `/plans/legacy`、`/plans/by-plan-display/:id`、743 行 migration、411 行單元測試、兩份文件；上傳檔名改 HMAC |
  | `diorama-panel` | 5／456 | 2025-05-25（一天） | **否**（分支） | 把定價表元件移植到升級方案頁、接新的方案 API、語系同步腳本 |
  | `virsody_real_frontend` | 6／8 | 2025-03-28 → 2025-06-29 | **否**（`feature/roy-mvp`） | 除了 create-next-app 骨架以外全部：Matterport 實景展間原型（見下） |
  | `virsody-dashboard` | 2／67 | 2025-05-22 → 2025-06-08 | **否**（分支） | 把舊 Vue 後台換成 Next 14＋Refine＋MUI 骨架；使用者列表／詳情／重設密碼／產生外部 token |

  注意：`diorama-house` 用 `--all` 會數到 48 筆、14,502 行——是同一串 commit 被 rebase 三次的重複副本，**不要引用**。
- 團隊規模：主產品歷來十多個 git 身分；3D 目錄的主要作者是另外四位。整體團隊人數待確認。
- 時間：產品自 2022 年；他的參與 2025-02 → 2025-06。
- 技術棧：
  - 主產品（產品脈絡，多數不是他的工作）：Nuxt 2／Vue 2（SSR）、vue-i18n、**Babylon.js 5**（不是 three.js）、多人連線 colyseus；後端 NestJS 8＋TypeORM＋MySQL＋Redis＋S3；策展後台 Vue 2.7＋Vuetify。**不是 Vue 3**——`resume.json` 的標籤已改掉。
  - 實景展間原型（他的）：Next.js 15、React 19、Tailwind 4、Matterport SDK（Bundle）、three.js（只在疊加示範頁）、zustand、next-intl。
- 架構重點（實景展間原型，全部在未合併的分支）：
  - **四種 SDK 載入方式都做了示範頁**（npm 套件、官方 script、套件＋three.js 疊加、SDK Bundle），MVP 選 Bundle：把 showcase bundle（599 檔、約 26 MB）放在自己的 `public/`，iframe 載同源頁面再用 `contentWindow.MP_SDK.connect()` 連線——同源才拿得到 `Scene` API（原因是推斷）。
  - **連線**（`hooks/useMatterportSdk.ts`）：處理 iframe 比 React effect 早載完的競態；三種失敗（拿不到 contentWindow、SDK 未載入、connect 例外）分開進 store。iframe 參數關掉 Matterport 自帶 UI，改由自家工具列與抽屜。
  - **點位導覽**（`store/matterport.ts` 的 `moveToTag`）：在可用的 sweep 中找離 tag 錨點最近的一個 → `yaw = atan2(-dx, -dz)`、`pitch = atan2(dy, hypot(dx, dz))` → `Sweep.moveTo`（帶旋轉與轉場）→ 開啟 tag。
  - **狀態**：把 `Tag.data`、`Sweep.data` 的 observable 鏡射成 zustand 陣列，元件各用 selector 訂閱；每個抽屜一個小 store。
  - **放 3D 模型的兩條路（只在示範頁）**：Scene 元件 `mp.gltfLoader`＋燈光元件＋`mp.transformControls`，gizmo 與 React 滑桿雙向同步；自有 three.js 透明畫布跟著 `Camera.pose` 走（概念驗證：沒有遮擋、沒有對齊 FOV）。
  - MVP 頁的「展品」其實是 Matterport 空間本身的 Tag，前端沒有自己的展品資料模型。
- 規模數字：原型 `src` 46 個 ts／tsx、10 個路由。主產品（脈絡）：前台 25 個頁面、109 個元件；後端 33 個 controller、143 個路由、49 個 entity。展間數、使用者數：**待確認**。
- 亮點功能：
  - 新版官網首頁與定價頁（已上線）
  - 方案資料模型＋向下相容的 API；試算表驅動的三語（zh／en／jp）翻譯流程
  - Matterport 實景展間原型：同源 viewer、點位導覽、模型擺放（未上線）
- 素材清單（`src/content/media/virsody.ts`）：`landing`、`landing-mobile`、`site-solutions`、`site-steps`、`site-pricing`、`flow-site-scroll`＝他做的首頁與定價頁（公開頁）；`exhibition-entry`、`exhibition-3d`、`exhibition-walk`、`flow-walkthrough`＝官方公開展間，**展間引擎是團隊做的**，caption 已標「產品現況」。
- 實景展間原型拍不到畫面：原型寫死的 SDK 金鑰已停用（MW-2 的 `virsody-3d.mjs` 記錄過 403 `sdk.key.inactive`），原本的空間是否還在也不確定。使用者若能提供可用於 localhost 的金鑰，照研究筆記 §5 的步驟可以補錄點位導覽。
- 需要插圖：是（已畫）。主題插圖 `src/illustrations/themes/virsody.tsx`（等角展間＋實景掃描／展品層／介面三層）；架構圖 `archSpecs.virsody`。
- 可公開程度：public（官網公開、有連結；截圖都是未登入的公開頁）。
- 建議 tier：featured（MW-12，使用者指定）。**提醒**：以可查證的貢獻量看，這一案比其他 featured 薄，文案已照實寫成「加入成熟產品、做外圍與原型」。

## 不可宣稱
- 3D 展間引擎、策展編輯器、多人連線／avatar、後端核心、金流是他做的。
- 「Vue 3」；主產品用 three.js。
- 實景展間已上線；MVP 頁用 three.js 擺展品；自動導覽（只有狀態旗標）；完整的多語路由；任何效能優化（沒找到）。
- 後端的使用者管理 API 是他寫的；dashboard 與 panel 的工作已上線。

## 待確認
- `Roy` 那個 gmail 身分是不是本人；他在 Virsody 有沒有 repo 以外的工作（設計、規劃、其他沒在本機的 repo）；展間數與使用者數；有沒有可用的 Matterport 金鑰可以補錄原型畫面；官方展間截圖可否使用。
