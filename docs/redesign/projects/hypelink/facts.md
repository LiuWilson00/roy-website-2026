# HypeLink（slug: hypelink）

> 來源有兩代，素材只截了第一代：
> - **第一代前端** `~/Desktop/Projects/hypelink-frontend`（remote `mypstom/hypelink-frontend`），分支 `ton2024` @ `19e2b62`（2024-06-02）。素材與下面大部分事實都出自這裡。
> - **現行平台** `~/Desktop/Projects/hypelink/`（工作桌，非 git；底下 `hypelink`＝Next.js 16 前端、`hypelink-backend-v3`＝NestJS 後端、`hypelink-theme`，remote 都在 `BearDBT` org）。只讀了 `CLAUDE.md` 與 git log，沒有起服務、沒有截圖。
> - `~/Desktop/Projects/hypelink-miniapp` 只有一份 `spec.md`（mini app 的頁面與 API 規格草稿）。`~/Desktop/Projects/ton-test` 是同一週的 TON／Telegram mini app 試作（`ton-wallet-test`，remote `LiuWilson00/ton-wallet-test`，2024-05-30～06-02）。

- 一句話：把 link-in-bio 做成「品牌頁＋3D 空間」的社群名片；2024-06 另外做了一版 Telegram mini app，讓實體店家的會員用 Toncoin 買票券、看誰在現場。（首頁標語是「Next-Gen Creator's Social Verse」，`app/page.jsx`；metadata 是「The best social pass.」，`app/layout.jsx`）
- 給誰用：創作者與品牌（建立自己的「宇宙」頁，放社群捷徑、bento 連結方塊、3D 空間）；mini app 版給有實體據點的店家與其會員（開卡、買票券、現場服務、現場訪客）。出處：`app/[slug]/page.jsx`、`app/admin/identity/page.jsx`（「宇宙列表」）、`hypelink-miniapp/spec.md`。
- 問題：一般 link-in-bio 只是連結清單。這個產品想讓個人／品牌頁有「空間感」（可逛的 3D 房間），並把線上頁面接到實體場域的會員與付款（mini app 版用 Telegram 身分＋TON 錢包）。（問題陳述為依程式與 spec 的推斷，待確認）
- 我的角色與負責範圍：**協作的前端工程師，不是主導者**（推斷，待確認）。
  - 第一代前端：`git shortlog -sne ton2024` → JienHuaGoo 71、**LiuWilson00 18**、TWL00114 4（共 93）；全部分支 `--all` → 92／**20**／4。我的 commit 全部落在 2024-06-01（8 個）與 06-02（12 個）兩天（`git log --all --author=LiuWilson00 --format=%ad --date=short | sort | uniq -c`）。
  - 做的內容（`git log --author=LiuWilson00 --stat`）：`app/miniapp/[slug]/**` 的 Telegram mini app——開卡頁（OpenCard）、會員商城（StoreGroup／Product）、會員等級元件、`miniapp/{slug}` 主頁、接 TON Connect 錢包（`@tonconnect/ui-react`、`public/tonconnect-manifest.json`）、接 Telegram init data、把兩條 mini app 分支 merge 回 `ton2024`。mini app 的頁面／API 規格草稿在 `hypelink-miniapp/spec.md`（作者推斷是我，待確認）。
  - 行數：我 +2,114／−485，全體 +10,485／−3,130（`git log ton2024 --no-merges --numstat`，排除 lock 檔）。
  - 3D 引擎（`src/components/hypeEngine/**`）、品牌頁、bento、後台都是 JienHuaGoo 寫的，**不是我的**。
  - 現行平台（2026）：`hypelink` 前端 `git shortlog -sne --all` → JienHuaGoo 170、**LiuWilson00 12**；`hypelink-backend-v3` → JienHuaGoo 116、09double09 47、**LiuWilson00 34**。我的 commit 集中在 2026-06-20～06-22，主題是品牌金流（OEN／藍新 adapter、webhook 入帳、訂閱、分潤結算、粉絲購買流程）與 DB migration runner／seeder（`git log --author=LiuWilson00 --no-merges`）。這一段要不要寫進作品集、怎麼寫，待使用者確認。
- 團隊規模：第一代前端 3 位 committer（上面的 shortlog）；現行平台前後端合計 3 位 committer。設計、PM 等非工程成員人數：待確認。
- 時間：第一代前端 2023-11-09～2024-06-02（`git log ton2024 --format=%ad --date=short | sort | sed -n '1p;$p'`；`main` 分支最後一筆是 2024-06-05）。我參與的是 2024-05-30～06-02 這幾天（含 `ton-test` 試作）。現行平台 repo：前端 2025-06-11 起、後端 2025-12-23 起，最新 2026-06-22。
- 技術棧：
  - 第一代前端（`package.json`）：Next.js 13（App Router，實裝 13.5.6）、React 18、React Three Fiber 8＋drei＋rapier（物理）、three 0.154、Zustand、NextUI、Tailwind CSS 3、framer-motion、axios、`@tonconnect/ui-react`、`@twa-dev/sdk`（Telegram Web App）、nipplejs（虛擬搖桿）、next-pwa。由 `create-r3f-app` 起手（`README.md`）。
  - 現行平台（`hypelink/CLAUDE.md`）：Next.js 16＋React 19＋Tailwind＋shadcn/ui＋R3F＋next-intl；NestJS 11＋TypeORM＋MySQL＋Stripe＋Firebase＋S3/R2。
- 架構重點（第一代）：
  - 版面 mobile-first：`app/layout.jsx` 在桌面把整個 app 包成置中的手機比例卡片（`md:max-w-sm md:max-h-[800px]`），背景用 meshgrad 隨機漸層。
  - 一個「宇宙」（verse）＝一筆 hypelink 資料，`theme`／`quickActions`／`bento`／`space` 四個欄位以 JSON 字串存在後端，前端 `src/api/api.js` 負責序列化／反序列化；新建的宇宙套 `IdentityDataTemplate` 預設內容。
  - 狀態用 Zustand 分成 auth／user／編輯中的宇宙／唯讀的宇宙／UI 彈窗（`src/store/store.js`）。
  - 3D：`hypeEngine/` 裡有三種場景——品牌頁上的拱門預覽（`HESpaceCommingSoon`，自動環繞）、mini app 現場頁（`HESpaceTon`，drei `Stage`＋`Environment`，可拖曳旋轉）、`/showroom` 的可走動空間原型（rapier 物理、鍵盤＋虛擬搖桿、第三人稱角色、編輯工具列）。
  - mini app：`TonConnectUIProvider` 包住頁面，購買頁 `tonConnectUI.sendTransaction()` 送出一筆 TON 轉帳；商品、訪客、開卡在這個版本是前端寫死的 mock（`mockProducts.json`、`visitors.json`、`localStorage.memberData`），沒有接後端。
- 規模數字：
  - 93 commits／3 位 committer（`ton2024`，`git rev-list --count ton2024`、`git shortlog`）。
  - 原始碼 112 個 js／jsx／css 檔、約 6,034 行（`git ls-files | grep -E '\.(jsx?|css)$'`，不含 public）。
  - 路由 25 個 `page.jsx`（副本裡 `find app -name page.jsx | wc -l`，含 mini app 3 個）。
  - 使用者數、宇宙數、瀏覽量、交易量：待確認（repo 裡沒有）。
  - 現行平台：前端 182 commits、後端 197 commits（`git log --oneline | wc -l`）；baseline schema 142 張表（後端 commit `feat(db): 0000_baseline.sql — 現有 schema baseline(142 表…)`）。
- 亮點功能：
  - 品牌頁：頭像、@id、社群捷徑列、介紹、3D 空間預覽、bento 方塊（連結／文字／嵌入三種類型，單欄或雙欄）、分享（QR code，`next-qrcode`）、瀏覽數。
  - 後台：Google 登入、宇宙列表（上限 10 個，`listLengthLimit`）、所見即所得的編輯模式。
  - Telegram mini app：開通會員 → 會員商城（TON 計價）→ TON Connect 連錢包購買 → 現場頁（3D 空間、現場服務、現場人數與訪客）。
  - 可走動的 3D 空間原型（`/showroom`）：有但未完成，品牌頁上顯示「空間功能尚未開放」。
- 上線／得獎：
  - 分支名 `ton2024`、2024-06-01～02 兩天密集開發、`tonconnect-manifest.json` 指向 `ton.hypelink.app` → 推斷是 2024-06 初的 TON 黑客松作品。**是哪一場、有沒有得獎：待確認**（repo 裡查不到）。
  - 程式裡對 `yodex2024` 這個 linkId 有特例（專屬 3D 模型、「進入空間」按鈕；commit `feat: add yodex model` 2024-05-25）→ 推斷曾用在 2024 新一代設計展相關頁面，待確認。
  - `hypelink.app` 現在（2026-11-29）是現行平台的官網，標題「HypeLink｜一句話，開始你的事業」；`cdn.hypelink.app/models/space/house.glb` 等第一代的模型檔已 404、`ton.hypelink.app` 連不上。第一代是否曾正式上線、有多少使用者：待確認。
- 素材清單：（對應 `src/content/media/hypelink.ts`）
  - `brand-page`（封面，browser）— 桌面瀏覽器看品牌頁
  - `brand-page-mobile`（phone）— 品牌頁下半：3D 預覽＋bento 方塊
  - `miniapp-store`（phone）— mini app 會員商城（TON 計價）
  - `miniapp-space`（phone）— mini app 現場頁：3D 房間＋現場服務＋訪客
  - `miniapp-buy`（phone）— Toncoin 購買頁
  - `verse-list`（phone）— 後台宇宙列表
  - `space-spin`（video，10 秒，可無縫循環）— 現場頁 3D 房間環繞一圈
  - 全部是假資料：虛構品牌「浮島共享空間」、虛構訪客與宇宙、腳本產生的票券圖。原始碼裡寫死的訪客（真人姓名）與黑客松 demo 場館名牌已在截圖前換掉／隱藏。3D 模型用 repo 自帶的 `Room_Y2Krabbit.glb` 代替已下架的 CDN 模型（所以房間長相與當年 demo 不同）。
  - 沒截：`/showroom` 可走動空間（畫面是未完成的編輯器、展板貼圖來源不明）、現行平台（沒起）。
- 需要插圖：否（截圖與錄影夠用；主題插圖 brief 已寫在 media 檔：品牌頁卡片線框＋拱門裡的等角小房間＋軌道，節點連到 bento、Telegram mini app、TON 錢包）
- 可公開程度：public（待確認）。理由：產品名與官網是公開的、畫面全是假資料、不是博弈。但 repo 擁有者是合作夥伴（`mypstom`／`BearDBT`），我是協作者——放名稱、連結與畫面前要先問過對方；對方不同意就降為 masked（留名稱與 demo 畫面、不放連結）。GitHub repo 是否公開：待確認。
- 建議 tier：archive。理由：我在第一代的貢獻是黑客松那兩天的 mini app／TON 串接（約 2 成 commit），3D 與產品主體不是我做的；highlight 寫「Telegram mini app＋TON Connect 付款串接」最準。若使用者想把 2026 的金流／migration 工作一起算進來，可再評估升 featured，但那一段目前沒有素材。
