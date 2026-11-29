# MW-1 交接

## 2026-11-29 10:20 MW-1 任務鏈
- 做了：改版設計聖經全套。`docs/redesign/DESIGN.md`（概念、現站分析與留砍遷移、技術選型、星系地圖 7 區＋6 顆作品星球＋IRIS 探測器、動態語言、設計 token、內容 schema、素材／3D 規格、降級與效能預算、各票介面約定）、`OWNERSHIP.md`、`research.md`（前一個 session 寫的，沿用）、moodboard（`docs/redesign/moodboard/index.html`，分享連結 https://hub-share.roy-a7c.workers.dev/s/m3G6gaOxzr67JF4tS660pQ/ ）；`src/content/`（`schema.ts`、`voyage.ts`、範例作品與素材清單、`profile.ts`、`site.ts`、`index.ts`）；`scripts/check-content.ts`；補 `eslint.config.js`。commit：`feat/MW-1` 分支，已 merge 回 `redesign`。
- 怎麼跑／怎麼測：`npm ci && npm run lint && npm run build && npm run content:check`（三個都綠；lint 有 5 個舊程式的 warning、content:check 有 6 個 warn，都是佔位內容還是 draft）。上線前用 `npm run content:check -- --strict`。moodboard 直接用瀏覽器開 HTML。
- 替使用者做的假設（DESIGN.md §12 有完整表）：
  - 導引模型＝探測器 IRIS（不是飛船／太空人），鏡頭的虹膜環承接舊站 Cyber Iris 概念
  - 不裝 Anime.js，用 GSAP 寫出同樣的動態語言；React 18 → 19（R3F v9 需要）
  - Case study 是全屏覆蓋層，不排進主捲動
  - Featured 暫定 6 顆：cadasu-pro、cadasu-saas、ghost（含 agar）、ceg-community、shangliu、hypelink；星球造型與顏色是照產品名稱推想的（沒看過實際畫面）
  - 博弈類一律進小行星帶、匿名、不放連結與截圖
  - 預設語言沿用舊站（英文、記住選擇）；站名維持 ROY.DEV
- 後面的票要知道：
  - 先讀 `OWNERSHIP.md`，只改自己的路徑。`package.json`、設定檔、`src/engine`、`src/ui`、`src/sectors/index.ts` 是 MW-3 的
  - 區域 id（＝錨點）：`launch`／`origin`／`trail`／`constellation`／`works`／`belt`／`signal`；天體 id 在 `schema.ts` 的 `BodyId`；捲動長度與顏色在 `src/content/voyage.ts`
  - MW-3 ↔ MW-4 的資產介面在 DESIGN.md §8.5：MW-4 建 `src/assets3d/index.ts` 匯出 `bodies`；引擎用 `import.meta.glob` 找，沒有就畫 placeholder。IRIS：`/models/guide/iris.glb`，clip `idle／cruise／boost／scan／dock`，節點 `Body／LensRing／Lens／ThrusterL／ThrusterR／Antenna`
  - 內容只從 `src/content`（index.ts）import。MW-2 填 `src/content/media/` 與 `public/media/projects/<slug>/`，slug 由 MW-2 在 facts.md 定；MW-5 填 `src/content/projects/`、`site.ts`、`resume.json`
  - `src/data/resume.json` 仍是經歷／技能／核心價值／聯絡的唯一來源（履歷 PDF 也讀它），不要搬走
  - 地雷：原本 repo 沒有 ESLint 設定檔，`npm run lint` 是壞的；現在的 `eslint.config.js` 放寬了兩條規則讓舊程式過（底線開頭的未用參數、單一 extends 的空 interface）。MW-3 刪掉舊程式後可以收緊
  - 地雷：`npm run resume:pdf` 需要 puppeteer，但它不在 `package.json`（產生器是動態 import）；這次沒驗 PDF，只確認 resume.json 沒被動到。MW-5 要產 PDF 時跟 MW-3 講
  - research.md 的版本號是 2026-11-29 查的，安裝時以 `npm view` 為準
- 還沒做到的驗收條件：無。（moodboard 票上寫用 Artifact，這個 session 沒有 Artifact 工具，照 hub 規則改用 hub_share 連結。）
