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
