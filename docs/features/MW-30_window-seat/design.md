# MW-30 設計：Window Seat 第 9 顆作品星球

## 目標
1. 作品星系多一顆 featured 星球 `window-seat`，有完整案例（中英）：問題 → 做法（3–4 步）→ 架構圖 → 成果 → 畫面。
2. 案例的主軸是「AI 開發工作流」：同時指揮很多 AI agent session，靠票、座位、分段接棒、merge 閘門、QA 回報讓產出可控；而且 Window Seat 本身就是用這套流程做出來的。
3. 星球、星圖、HUD 卡、static tier、手機都照既有 8 顆的規格運作；既有測試、效能預算、內容檢查全部維持綠燈。

## 非目標
- 不改引擎版面邏輯（`layout.ts` 已由 `bodies.length` 驅動）。
- 不重截 MW-6／MW-8／MW-12 的舊驗收截圖（`docs/redesign/report|screens`）。
- 不改履歷 PDF（`src/data/resume.json`）：列為後續，見未決問題 Q4。
- 不新增 GitHub 連結（repo 目前私有，見 Q3）。

## 方案

### A. 星球放哪裡、什麼顏色
- **排最後**（hypelink 之後，`order: 70`）。理由：MW-12 的前例就是往後接，後面的天體只要整段往 −Z 推；放最前面要改 cadasu-pro 的伴星構圖與所有星球的 Z。案例本身是「現在進行式」，放在作品區的收尾也順。
- 錨點：`[-8, 0.5, -695]`、`side: -1`、`radius: 3.0`，維持左右交錯（hypelink 是 side 1）。
- 後面的天體往 −Z 推 50：`asteroid-belt` −712→−762、`signal-station` −790→−840、`FAR_STAR` −1000→−1050、`STAR_TUBE.zFar` −1080→−1130（`src/engine/galaxy.ts:25-66`）。
- 強調色 **`#E6EDF7`（冷銀白，「窗邊的光」）**。現有星球色都是飽和色，銀白最好認，也不會撞到 cyan 主色與 signal 綠；DESIGN §6.1／§4.4 表格補一列。（Q1）

### B. 天體資產 `planet-window-seat`
- 範本 `src/assets3d/bodies/planet-cadasu-saas.tsx`（3 個 draw call）。
- 造型：深色行星，表面是 shader 畫的格狀「舷窗」光點：一格一格的窗，有的亮、有的暗、會輪流亮起，像很多座位上的 session 在工作。外面一圈 `HudRing`，用虛線刻度代表並行的 session。
- draw call：球＋`Atmosphere`＋`HudRing`＝3，不加 mesh（mid tier 已超過預算，見風險）。
- 海報 `public/models/posters/planet-window-seat.webp`（1024²、透明、≤120 KB），用 `node tools/blender/posters/render.mjs planet-window-seat` 產。
- 註冊：`src/assets3d/index.ts` 的 `bodies`＋`POSTER_FRAME`；`src/assets3d/dev/posters.tsx` 的 `PLANET_ACCENT`。

### C. 型別與版面
- `src/content/schema.ts` `BodyId` 加 `'planet-window-seat'`。
- `src/content/voyage.ts`：`works.bodies` 最後加一顆；`scrollVh` 880→980（引擎其實自己算，但 `check-content` 會比對）。
- `src/engine/galaxy.ts` `BODY_ANCHORS` 加錨點（`Record<BodyId,…>`，少了 tsc 會擋）。
- 星圖：`.starmap__sub` 的 `max-height: 240px`（`src/styles/engine.css:399`、`src/life/eggs/eggs.css:541`）9 個子節點 216px 放得下，實測截圖確認，不夠才調。

### D. 內容
- `src/content/projects/window-seat.ts`（註冊進 `projects/index.ts`）：
  - `tier: 'featured'`、`body: 'planet-window-seat'`、`accent: '#E6EDF7'`、`disclosure: 'public'`、`category`（沿用既有分類，傾向 `'platform'`）、`period: { start: '2026-10' }`（進行中）、不填 `experienceId`（個人工具）。
  - 角色：個人專案（設計與開發）。
  - tagline（≤40 字）草稿：「同時指揮幾十個 AI 開發 session 的本機中控台」／“A local control tower for running dozens of AI coding sessions at once”。
  - 工作範圍（2–5 條）：hub 常駐服務與 MCP 工具、分段接棒的 skill 流程、merge 閘門與 QA 回報、記憶體守門與 session 休眠、密鑰遮罩與 Windows 遠端 QA。
  - 問題：一個人同時跑很多 AI session，會撞票、撞號、交接丟脈絡、agent 自己 merge 紅燈 PR、記憶體被吃光、密鑰漏進對話。
  - 做法（4 步，各配一個素材）：
    1. 一份看板看全部：票 × worktree × session × PR × 用量（截圖：總覽／工作面板）
    2. 分段接棒：spec → 審設計 → 實作 → QA → review，一棒一個 session，交接寫在檔案裡，hub 自動開下一棒（插圖或截圖：票的抽屜）
    3. 閘門而不是信任：merge 前重抓 PR、釘住 head commit、CI 全綠＋最新 smoke／QA 寫 PASS 才合，main 永遠不合（截圖：merge／QA 區塊）
    4. 讓機器撐得住：記憶體三級守門、閒置 session 休眠後 resume、密鑰注入但輸出遮罩（截圖：測試環境／記憶體，或 cmux 側邊欄）
  - 成果（2–3 條）：這個網站的每張票（包括這一張）都是用它跑完的；6 週內派出 1,804 次 session、合併 437 個 PR。
  - 架構說明＋`archSpecs['window-seat']`：agent session（Claude Code／Codex）→ MCP `hub_*` → hub daemon（看板、票號、claim、chain、merge 閘門、QA）→ 外部：GitHub、Notion、Cloudflare R2 分享、Windows runner。節點 `tone: 'mine'` 用在 hub 本體（`illustrations.test.ts` 要求至少一個）。
  - 數字列（3 個，都有份量、附 source，見 research）：
    - `1,804`：AI 開發 session（2026-10-25～12-09）
    - `437`：合併的 PR（同期）
    - `4,100+`：測試案例
  - 不寫的：commit 數、開發週數（首筆 commit 就有 7,465 行，起點不可考）、「手寫幾萬行」、`remotenc` 字樣（`content.test.ts` 禁用字）、客戶與座位專案名。
- `docs/redesign/projects/window-seat/facts.md`（照 DESIGN.md :439-457 模板）＋`docs/redesign/projects/README.md` 索引；數字的指令連到 `research-window-seat.md`。
- `src/content/site.ts`：「八顆星球，八個近期作品」→「九顆…九個…」；`content.test.ts` 的 8 → 9；`README.md:4`。
- `npm run content:summary` 重產 `generated/`。

### E. 素材與插圖
- 截圖：在 hub repo 用 `npm run shot -- --tab <id> --board <demo.json>`，看板資料整份換成假資料（假專案名如 `aurora-web`、`ledger-api`，假票號、假 PR 號、假帳號名）。存 `public/media/projects/window-seat/0N-<id>.webp`（1920×1200、≤180 KB），`demoData: true`。
  - 4 張：`overview`（總覽／工作面板）、`ticket-drawer`（票的接棒與交接）、`merge-gate`（merge／QA 區塊）、`guard`（記憶體守門或 cmux 側邊欄）。實際挑哪幾個分頁，截圖時看哪個畫面最清楚再定。
  - demo 假資料 JSON 跟截圖腳本存在本 repo `tools/capture/projects/window-seat/`，方便重截。
- `src/content/media/window-seat.ts`（路徑寫完整字面值，`audit.mjs` 用字串比對）。
- 主題插圖 `src/illustrations/themes/window-seat.tsx`（1600×1000、`data-step` 分組）：一排窗邊座位，每個座位上一個 agent，中間一條接棒線（spec → impl → qa → review → merge 閘門）。註冊 `src/illustrations/index.ts`。

### F. 生活層在地居民（測試強制）
`src/life/life.test.ts:56-64` 要求每顆作品星球剛好一種 `local` 居民。
- 新 `LocalKind`（暫名 `'seat-lantern'`：小小一盞會閃的窗燈），`model: null` 點精靈，照 `link-courier`／`wisp` 的寫法：`src/life/types.ts`、`src/life/catalog.ts`（`RESIDENTS`＋`PLANET_LOCAL_KINDS`）、`src/life/scene/residents/locals.ts` `createPointLocals`、`billboards.ts` 低階清單、卡片圖 `public/models/life/cards/seat-lantern.webp`（≤10 KB）。
- 「所有在地居民」彩蛋文案「八顆」→「九顆」（`catalog.ts:496-497`）；`eggs.css` 補 `nth-child(9)`。
- OWNERSHIP §5.2：`types.ts`、`catalog.ts` 是 MW-19 凍結檔，規則是「需要它的那張票加，只加不改」。這次只新增成員，符合例外；在 hub 交接筆記記一筆。

### G. 工具與文件清單（寫死的數量／清單）
`tools/blender/check.mjs` `BODY_IDS`、`posters/render.mjs` `ALL`、`posters/smoke.mjs` `STOPS`；`tools/perf/checks.mjs`、`shots.mjs`、`xbrowser.mjs`、`mw14.mjs`、`life-residents.mjs`、`life-refine.mjs`、`eggs.mjs`（`map.subs === 8`）；`tools/capture/gallery.mjs` `FEATURED_ORDER`；`docs/features/MW-6_works-galaxy/screens.mjs`；`src/engine/layout.test.ts`（`[100,200,240,160,980,180,120]`、total 1980、max 1880）；`src/life/scene/scene.test.ts:168`（−820→−870）；ENGINE.md §2 表、DESIGN.md §4.4／總長 1980vh、LIFE.md 的「八顆」；各處註解的「8 顆」。

## 影響與相容
- 總捲動長度 1880→1980 vh：深連結 `#works/<slug>` 由引擎算，舊連結照樣能用。
- 星圖、HUD 卡編號、CaseStudy 上一個／下一個都由陣列自動推；hypelink 的「下一個」會變成 window-seat。
- 生活層存檔（`localStorage life-v1`）：已集滿 8 種在地居民的訪客，「所有在地居民」彩蛋會變成還差一種。可接受（只加不改）。

## 風險與回退
- **draw call**：mid tier 已經 91／75。新星球只有 3 個 draw call，而且只有在 300 單位內才掛載；用 `tools/perf/checks.mjs`／`fps.mjs` 量改前改後。超出明顯就把 `HudRing` 拿掉，降到 2 個。
- **首屏 JS**：入口只多 `planets.json` 一筆與錨點，幾十 bytes；用 `tools/perf/vite.analyze.config.ts` 量（預算 160 KB gz，前次 155）。
- **截圖洩漏**：只用 `--board` 假資料，不截真實看板；QA 時逐張檢查有沒有 email、客戶名、密鑰名、`/Users/` 路徑。
- 回退：整張票一個分支，revert merge commit 即可；沒有資料遷移。

## 未決問題（附建議）
- Q1 強調色：建議 `#E6EDF7` 冷銀白。替代：`#FFE45C` 亮黃。
- Q2 排序：建議放最後（order 70）。替代：放第一顆當門面，但要重排所有星球的 Z 與 cadasu 雙星構圖，工作量多一倍。
- Q3 連結：repo `LiuWilson00/window-seat` 現在是私有。建議先不放連結，之後公開再補 `links`。
- Q4 履歷：建議這張票不動 `resume.json`，另開票決定要不要把 Window Seat 寫進履歷 PDF。
- Q5 截圖內容的假資料：建議用虛構專案名，不要用這個網站真實的票（真實票標題會出現 `MW-28` 這類東西，雖然無害，但混著其他座位的資料不好控）。
