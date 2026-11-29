# 檔案歸屬表（改版鏈 MW-1 … MW-8）

> 規則只有一條：**只改分給自己的路徑**。要動別人的、或表上沒列的共用檔，先在鏈訊息板問（`hub_chain_post` kind `ask`，`to` 帶擁有者的票號），對方回了再動。
> 這張表本身由 MW-1 擁有；要調整歸屬一樣在板上問，由 MW-8 或使用者改。

## 1. 每張票擁有的路徑

| 票 | 擁有（可以建立、修改、刪除） |
|---|---|
| **MW-1** 設計聖經（已完成，以下**凍結**） | `docs/redesign/DESIGN.md`、`OWNERSHIP.md`、`research.md`、`docs/redesign/moodboard/**`<br>`src/content/schema.ts`、`src/content/index.ts`、`scripts/check-content.ts`<br>`docs/features/MW-1_redesign-bible/**` |
| **MW-2** 素材 | `public/media/**`<br>`src/content/media/**`（含 `index.ts`；MW-1 放的範例可改可刪）<br>`docs/redesign/projects/<slug>/facts.md`<br>`tools/capture/**`（截圖／錄影腳本）<br>`worktrees/_sources/**`（拉別的專案原始碼用，已被 gitignore，不進 repo） |
| **MW-3** 引擎骨架 | **專案設定**：`package.json`、`package-lock.json`、`vite.config.ts`、`tsconfig*.json`、`eslint.config.js`、`postcss.config.js`、`index.html`、`.gitignore`<br>`src/main.tsx`、`src/App.tsx`、`src/index.css`、`src/vite-env.d.ts`<br>`src/engine/**`、`src/ui/**`、`src/styles/**`、`src/i18n/**`、`src/hooks/**`、`src/utils/**`<br>`src/sectors/index.ts`＋**七個區域資料夾的初始佔位檔**（建完就交給 MW-6／MW-7）<br>刪除舊程式：`src/components/**`、`src/particles/**`、`src/data/resume.ts`（確認沒人 import 後）<br>`src/content/voyage.ts`（MW-1 建立；之後的數值調整由 MW-3 代管）<br>`docs/redesign/ENGINE.md`、`CLAUDE.md`、`README.md` |
| **MW-4** 3D 資產 | `public/models/**`<br>`src/assets3d/**`<br>`tools/blender/**`<br>`docs/redesign/assets-credits.md` |
| **MW-5** 內容與文案 | `src/content/projects/**`（含 `index.ts`；MW-1 放的範例可改可刪）<br>`src/content/site.ts`、`src/content/profile.ts`<br>`src/data/resume.json`、`scripts/generate-resume.ts`<br>`public/resume/**`（產出的履歷 PDF）<br>`docs/redesign/content-strategy.md`、`docs/redesign/content-todo.md` |
| **MW-6** 作品星系 | `src/sectors/works/**`、`src/sectors/belt/**`<br>`src/illustrations/**`<br>`docs/redesign/screens/works-*`、`docs/redesign/screens/belt-*` |
| **MW-7** 其他區域 | `src/sectors/launch/**`、`src/sectors/origin/**`、`src/sectors/trail/**`、`src/sectors/constellation/**`、`src/sectors/signal/**`<br>`docs/redesign/screens/{launch,origin,trail,constellation,signal}-*` |
| **MW-8** 整合收尾 | MW-6、MW-7 都 merge 之後，**全部路徑**都可以改（一致性修正）<br>`docs/redesign/REPORT.md`、`docs/redesign/report/**`、`public/meta-preview.webp`、`public/favicon.ico`<br>把舊文件搬到 `docs/legacy/` |

每張票自己的交接：`docs/features/MW-<n>_<短名>/handoff.md`（各自擁有）。

## 2. 共用檔怎麼處理

| 檔案 | 擁有者 | 別人要動時 |
|---|---|---|
| `package.json`／lock（加套件） | MW-3 | MW-3 進行中：在板上 `ask` MW-3，由它加。MW-3 做完後：自己加，但**只加自己那一行**、先 `hub_who_touches`、加完在板上發一則 `info`（套件名＋用途）；merge 前先把最新的 `redesign` merge 進來重跑 `npm install` |
| `src/sectors/index.ts`（區域註冊） | MW-3 | 不用動：七個區域的位置 MW-3 一開始就排好了，MW-6／MW-7 只換資料夾裡的內容 |
| `src/ui/**`（共用小模組） | MW-3 | MW-3 做完後，MW-6／MW-7 可以**新增**檔案（新模組），不可以改既有檔；既有模組不夠用就在自己的區域資料夾裡包一層，並在交接寫下來給 MW-8 收斂 |
| `src/styles/tokens.css`、動態常數 | MW-3 | 不改。缺 token 在板上 `ask`；值以 DESIGN.md §5、§6 為準 |
| `src/i18n/translations/*` | MW-3 | 區域的字放 `src/sectors/<id>/strings.ts`，不加到這裡 |
| `src/content/schema.ts`、`index.ts` | MW-1（凍結） | 缺欄位在板上 `ask`（to MW-8；MW-8 還沒開就留在板上並先用現有欄位頂著） |
| `src/content/voyage.ts` | MW-3 代管 | 要加天體／改捲動長度／改色：在板上 `ask` MW-3 |
| `src/content/projects/**` ↔ `media/**` | MW-5 ↔ MW-2 | 兩邊用 slug 對上。**slug 由 MW-2 在 facts.md 定**，定了就不改；MW-5 沿用 |
| `src/data/resume.json` | MW-5 | 區域票發現資料有錯：在板上告訴 MW-5，不要自己改 |
| `public/` 根目錄的檔 | MW-8 | — |
| `docs/tickets/**` | hub | 不手動改 status；「後續」一節可以加 |

## 3. 平行時段誰跟誰可能相撞

| 時段 | 同時在跑 | 交界 | 怎麼避開 |
|---|---|---|---|
| 第 2 階段 | MW-2、MW-3、MW-4 | MW-3 ↔ MW-4：資產怎麼載入 | 介面已定在 DESIGN.md §8.5：MW-4 只寫 `src/assets3d/**` 與 `public/models/**`；引擎用 `import.meta.glob` 找 `src/assets3d/index.ts`，沒有就畫 placeholder。兩邊互不等待 |
| | | MW-2 ↔ MW-3：都可能想加 devDependency（Playwright、sharp…） | MW-2 的工具盡量用 `npx`／全域的；真的要進 `package.json` 就 `ask` MW-3 |
| | | MW-4 也可能要加套件（`@gltf-transform/cli`） | 用 `npx`，不進 `package.json` |
| 第 4 階段 | MW-6、MW-7 | 都要用 `src/ui/`、都可能想調引擎 | §2 的規則：只新增不修改；引擎的 bug 在板上講，兩邊協調由**先發現的那張**修，修之前 `hub_who_touches` |
| | | 都要寫 `docs/redesign/screens/` | 檔名以區域 id 開頭，不會重疊 |

## 4. Git 規則（全鏈）

- base 是 `redesign`；每張票在自己的分支（`feat/MW-<n>`）與 worktree 做。**絕對不要 push／merge 到 `master`**（master 一 push 就是正式站）。
- commit 只 `git add` 自己的檔（不要 `git add -A`）；不 force push；不 rebase 別人的 commit。
- merge 回 `redesign` 之前：把最新的 `redesign` merge 進自己的分支 → `npm run lint && npm run build`（有動內容的再加 `npm run content:check`）全綠 → 到 base 的 checkout `git merge --no-ff`。
- 不放客戶真實資料、金鑰、內部網址；截圖用 demo 資料。

## 5. 生態與彩蛋鏈（MW-19 … MW-24）

> MW-19 加。設計在 [LIFE.md](./LIFE.md)。§1–§4 的規則照舊（只改分給自己的路徑、動別人的先在板上問、不 push `master`）；改版鏈 MW-1…MW-8 已經結束，它們的路徑現在照下表分給本鏈，表上沒列的既有檔**不要動**（要動先在板上 `ask`，MW-24 還沒開就留在板上）。

### 5.1 每張票擁有的路徑

| 票 | 擁有（可以建立、修改、刪除） | 可以動的既有檔（只限寫明的範圍） |
|---|---|---|
| **MW-19** 設計（已完成，以下**凍結**） | `docs/redesign/LIFE.md`、`docs/redesign/life/**`、本表<br>`src/life/types.ts`、`catalog.ts`、`bus.ts`、`store.ts`、`index.ts`、`LifeRoot.tsx`、`life.test.ts`<br>`docs/features/MW-19_life-design/**` | `src/App.tsx`（`<LifeRoot />` 那一行，已加）<br>`eslint.config.js`（three 的允許清單多 `src/life/scene/**`，已加） |
| **MW-20** 3D 資產 | `public/models/life/**`<br>`src/assets3d/life/**`<br>`tools/blender/life/**` | `tools/blender/iris.py`、`build.sh`、`check.mjs`、`README.md`（加零件與 life 的規則）<br>`public/models/guide/iris.glb`（重產：只多 `CharmMount`）<br>`src/assets3d/dev/**`（檢視頁加 `?life=`）、`docs/redesign/assets-credits.md` |
| **MW-21** 宇宙居民 | `src/life/residents/**`<br>`src/life/scene/**`（**不含** `scene/iris/`、`scene/eggs/`）<br>`docs/redesign/screens/life-residents-*` | `src/engine/scene/index.tsx`（只加 lazy 掛 `life/scene` 的那幾行） |
| **MW-22** IRIS 機庫 | `src/life/hangar/**`<br>`src/life/scene/iris/**`<br>`docs/redesign/screens/life-hangar-*` | `src/engine/scene/Guide.tsx`、`GuideGlb.tsx`、`GuideFx.tsx`、`guideFxMath.ts`（外觀套用、機庫姿勢、睡／醒事件）<br>`src/engine/guide.ts`<br>`src/ui/Hud.tsx`（只改 IRIS 對話泡泡的名字顯示）<br>`tools/perf/a11y.mjs`（加機庫的檢查） |
| **MW-23** 彩蛋與成就 | `src/life/eggs/**`<br>`src/life/scene/eggs/**`<br>`tools/perf/eggs.mjs`<br>`docs/redesign/screens/life-eggs-*` | MW-22 merge 之後：`src/life/hangar/**`（加收集冊分頁）<br>`tools/perf/a11y.mjs`（加收集冊、深空信箱的檢查） |
| **MW-24** 收尾 | MW-23 merge 之後，**全部路徑**都可以改（一致性修正）<br>`docs/redesign/REPORT.md`、`docs/redesign/report/**` | — |

每張票自己的交接：`docs/features/MW-<n>_<短名>/handoff.md`。

### 5.2 共用介面由誰定義

| 介面 | 在哪 | 誰定義 | 別人要改時 |
|---|---|---|---|
| 居民／零件／塗裝／彩蛋的清單與台詞 | `src/life/catalog.ts` | MW-19（凍結） | 板上 `ask`（to MW-24；還沒開就留在板上）。**例外**：純數值微調（數量、三角面上限、字句錯字）可以直接改，改完發一則 `info`，並確認 `npx vitest run src/life` 還是綠的 |
| 型別、事件 `LifeEvent` | `src/life/types.ts` | MW-19（凍結） | 加事件／欄位：板上 `ask`，由**需要它的那張票**加（只加不改、不刪既有成員），加完發 `info` |
| 事件 bus `life` | `src/life/bus.ts` | MW-19（凍結） | 不改 |
| 外觀與進度 `lifeStore`（`localStorage` `life-v1`） | `src/life/store.ts` | MW-19（凍結） | 同型別 |
| DOM 掛載的縫 | `src/life/LifeRoot.tsx` → `./{residents,hangar,eggs}/Dom.tsx` | MW-19 | 不改；各票只要放自己的 `Dom.tsx`（預設匯出 `ComponentType<LifeDomProps>`） |
| 3D 掛載點 | `src/engine/scene/index.tsx` → `src/life/scene/index.tsx` | MW-21 | MW-22／MW-23 的 3D 放自己的 `scene/iris/`、`scene/eggs/`，由 `scene/index.tsx` 用 `import.meta.glob('./{iris,eggs}/index.tsx')` 掛（MW-21 先寫好這個 glob，檔不存在就不掛） |
| 資產清單（pack、節點、clip、大小） | `src/assets3d/life/index.ts` | MW-20 | 板上 `ask` MW-20；MW-20 結束後由用的人改並發 `info` |
| IRIS 外觀怎麼套到模型 | `src/life/scene/iris/**` | MW-22 | MW-23 只透過 `lifeStore` 與 bus，不直接動模型 |

### 5.3 並行時段（MW-21 ∥ MW-22）

| 交界 | 怎麼避開 |
|---|---|
| 都要在 3D 場景裡加東西 | MW-21 只碰 `src/engine/scene/index.tsx`；MW-22 只碰 `Guide*.tsx`。MW-22 的 3D（機庫轉盤、零件）放 `src/life/scene/iris/index.tsx`，等 MW-21 的 glob 掛上；**MW-21 還沒 merge 時**，MW-22 先從 `Guide.tsx` 裡 `lazy()` 掛自己的元件，MW-24 再收斂 |
| 都要在 DOM 加東西 | 各自的 `Dom.tsx`，`LifeRoot` 會找到；都不用改 `App.tsx`、`Hud.tsx`（MW-22 改 `Hud.tsx` 只限名字顯示） |
| 主捲動鎖住時 `frameloop` 變 `'demand'`（在 `scene/index.tsx`，MW-21 的檔） | MW-22 在機庫模式每幀 `invalidate()`，不改那個檔（LIFE.md §4.4） |
| 鍵盤快捷鍵 | `G`＝MW-21、`H`＝MW-22、`L`＝MW-23；各自在自己的 `Dom.tsx` 掛 `keydown`，不改 `VoyageRoot.tsx` |
| `docs/redesign/screens/` | 檔名以 `life-residents-`／`life-hangar-`／`life-eggs-` 開頭 |
| `package.json` | 本鏈**不加套件**。真的需要：板上 `ask`（to MW-24），照 §2 的規則只加自己那一行 |

### 5.4 Git 與驗證（本鏈）

- base 是 `redesign`；merge 回 `redesign` 並 push `redesign`。**絕對不要 push `master`**。push `redesign` 被權限擋下：分支先 push，`hub_note` 寫清楚分支名與驗證結果，由總管代為 merge。
- merge 前：`npm run lint && npm run build && npm test && node tools/perf/checks.mjs` 全綠（`checks.mjs` 要先 `cd tools/capture && npm install`）；首屏入口 chunk ≤ 160 KB gz（MW-19 做完時 138.0）。
