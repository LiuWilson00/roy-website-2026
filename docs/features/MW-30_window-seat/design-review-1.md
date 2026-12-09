# MW-30 design review #1

審查對象：`requirement.md`、`research-window-seat.md`、`design.md`、`tasks.md`、`handoff.md`（spec 基準 `42a7781`）。對照 MW-12 的 `1c8b0d0`（113 檔）與現行程式碼逐條查證。行號除非另註，都是 `42a7781` 的版本。

> 流程備註：審查期間分支上已經出現實作 commit `8077771`、`0f539d7`（BodyId、錨點、星球元件、海報、工具清單），但 `README.md:9` 的 review-design 還沒勾。下面的發現有幾條會改到已經 commit 的東西（強調色、`check.mjs`），實作的人請先讀完再繼續。

---

## CRITICAL

### C1. 截圖／文案洩漏只靠人工檢查，而 handoff 授權 QA 過了就直接上正式站
- 證據：`handoff.md:12` 寫「驗證閘門與 QA 全過後，直接 merge 進 `redesign` 與 `master` 並 push（master push＝Vercel 正式站），不用再問」。`tasks.md:16` 的 AC10 是「**手動**逐張檢查」，而且是同一個 session 自己檢查自己（`handoff.md:13`）。
- 自動化的禁用字檢查涵蓋不到素材：`src/content/projects/content.test.ts:12` 的 `allText` 只包含 `projects, site, experience, skills, coreValues`，**不含 `media`**；新增的 AC5 測試（`tasks.md:11`，實作在 `content.test.ts:27-41`）也只掃 `projects.find('window-seat')`。截圖的 `alt`／`caption`（`src/content/media/window-seat.ts`）、`archSpecs['window-seat']` 的節點文字、主題插圖裡的 `<text>` 都在檢查範圍外，而這三個地方正好最容易把 hub 的真實名詞寫進去（`research-window-seat.md:57` 的清單：`remotenc`、座位專案名、`~/.config/remotenc-hub` 路徑等）。
- 看板假資料 `--board` 只換掉看板 JSON（`research-window-seat.md:52`），頂列、側欄、帳號用量、座位清單這些可能讀的是本機設定而不是 board JSON，設計裡沒有確認。
- 修法（三件都做才算擋住）：
  1. 把 AC5 的掃描範圍擴大到 `JSON.stringify({ project, media: media.find(m => m.slug === 'window-seat'), arch: archSpecs['window-seat'] })`，再加上 `renderToStaticMarkup(themeIllustrations 的 window-seat)` 的文字；禁用清單用 `research-window-seat.md:57` 的全部名詞：`remotenc|cadasu|kame|laushu|key-man|bocchi|agar|ghost-desktop|moonhalf|ceg|@[\w.-]+\.(com|app)|/Users/|tailscale|\.config/`。
  2. 截圖腳本（`tools/capture/projects/window-seat/`）在 `page.screenshot()` 之前先抓 `document.body.innerText`，用同一份 regex 掃一次，命中就丟錯不出圖。這樣 AC10 有一半變成自動測試，剩下的人工只看圖片內容（頭像、圖表）。
  3. 在 `handoff.md` 加一條：AC10 的逐張結論沒寫進 qa 報告，就不能走自動部署。

---

## MAJOR

### M1. 強調色 `#E6EDF7` 跟內文顏色 `--c-text` 一模一樣，等於沒有強調色
- 證據：`src/styles/tokens.css:57` `--c-text: #e8eef7`；`docs/redesign/DESIGN.md:360` 把 `#E8EEF7` 定為「主要文字（冷白）」。`design.md:20` 的理由寫「銀白最好認」，但 `#E6EDF7` 跟 `#E8EEF7` 只差 2／1／0，肉眼分不出來。
- 影響：強調色會用在 `.works-card__title`（`src/sectors/works/works.css:37`）、鎖定環（`works.css:117`、`:182`）、case study 的 `--case-accent`（`CaseStudy.tsx:159`），架構圖的 `mine` 節點（`CaseStudy.tsx:274`），進到星球時還會變成整個畫面的 `--c-accent`（`DESIGN.md:368`）。換成白色以後，標題跟內文同色，架構圖的「hub 本體」不會比其他節點突出，也不符合 `DESIGN.md:370-372`「UI 上只給一個重點」的規則。在地居民的光點顏色也取自 `bodyAccent`（`src/life/scene/residents/locals.ts:393`），白點會混進星空。
- 修法：換一個跟 `--c-text`、`--c-cyan #3DE8FF`、`--c-signal #5CFFB0` 和既有 8 顆星球的色相都明顯不同的顏色。設計自己列的替代 `#FFE45C`（Q1）可行；要保留「窗邊的光」的意思，暖色的 `#FFD86B` 也行（要跟 ceg `#FFB547`、上流 `#E8C98A` 並排比對）。要改的地方有 `galaxy.ts`、`dev/posters.tsx`、專案檔、DESIGN §4.4／§6.1，改完重產海報（已經 commit 的 `planet-window-seat.webp` 是白色版）。AC1 的測試加一條：`accent` 跟 `#E8EEF7` 在 RGB 上的距離要大於 60。

### M2. `period: { start: '2026-10' }` 過不了 tsc
- 證據：`src/content/schema.ts:26-30` 的 `Period.end` 是必填（`end: YearMonth | 'present'`）。`design.md:37` 寫「`period: { start: '2026-10' }`（進行中）」。
- 修法：改成 `period: { start: '2026-10', end: 'present' }`。

### M3. tagline 的「同時指揮幾十個」沒有證據
- 證據：`design.md:39` 的 tagline 是「同時指揮幾十個 AI 開發 session 的本機中控台」／“…running dozens of AI coding sessions at once”。研究筆記裡跟「同時」有關的數字只有任務鏈的 `maxParallel 1–6`（`research-window-seat.md:17`）和 6 個帳號（`:45`）。1,804 是六週的累計，不是同時在跑的數量。網站有「不可宣稱」的慣例（`docs/redesign/projects/*/facts.md`），而這句是整個案例最顯眼的一句。
- 修法：二選一。
  1. 從 `launches` 算出同時在跑的 session 最多幾個（用 start／end 重疊算峰值），把指令寫進 research，再依結果寫數字。
  2. 不寫數字：「同時指揮多個 AI 開發 session 的本機中控台」（23 字）／“A local control tower for running many AI coding sessions in parallel”（69 字元），兩個都在 schema 上限內（`schema.ts:328-329`：zh ≤40、en ≤90）。

### M4. 「合併 437 個 PR」和「4,100+ 測試案例」口徑不夠精確
- 證據：`research-window-seat.md:46` 的 437 是「`pr:merged` 事件數」（381 張票），沒有依 PR URL 去重，也不確定是 hub 的 merge 閘門合的，還是 collector 看到 GitHub 上已經合了。`design.md:47` 寫成「合併 437 個 PR」，讀起來像是 hub 合的。測試案例在 `research-window-seat.md:40` 是用 regex 粗估的「約 4,100」，`design.md:52` 卻寫成「4,100+」（意思是至少 4,100）。
- 修法：437 改成依 PR（repo＋號碼）去重的查詢，並把指令寫進 research；label 寫「期間合併的 PR」，不要寫「閘門合併」，除非能從 `merge.js` 的事件證明。測試數用 `node --test` 實際跑出來的 `# tests` 數字；拿不到就保守寫成 `4,000+`。`source` 欄位指到 research 的對應那一行。

### M5. 生活層的漏項會讓 `check.mjs`／圖卡／工具失敗
設計 §F（`design.md:65-69`）低估了加一種 `model: null` 居民要改的地方：
- `tools/blender/check.mjs:128` 寫死「`residents.length !== 19` 就 fail」（`:7` 的註解也寫 19 張圖）。加了 `seat-lantern` 以後，AC3 自己用到的 `node tools/blender/check.mjs` 會紅。→ 改成 20，或是改成跟 `catalog.ts` 讀到的數量比。
- 圖卡怎麼產：`tools/blender/life/cards.mjs:2,23` 讀 catalog，`model: null` 的居民靠檢視頁 `src/assets3d/dev/life.tsx:104-151` 的 `Sketch` 畫示意圖，但 `Sketch` 只認 `wisp｜link-courier｜plankton`（`:151`）。→ `Sketch` 要加 `seat-lantern` 的畫法，否則產不出 `cards/seat-lantern.webp`，`src/assets3d/life/manifest.test.ts`（「檔案都在、≤10KB」那條）會紅。
- `PointLocals` 的建構子型別是 `'wisp' | 'link-courier'`（`locals.ts:287`），而且每幀邏輯都用 `kind` 分支（`:332`、`:380`）。這不是只改一個清單，要加一個行為分支。→ 見 S1 的簡化做法。
- 工具清單：`tools/perf/eggs.mjs:61` 的 `LOCALS`、`:254`「八種在地居民」、`:264` 的 `met === 12`（會變成 13）、`:316` 的 `book.mons === 19`（會變成 20）；`tools/perf/life-residents.mjs:40` 的星球→居民對照表、`:174` 的 `lines >= 7` 跟「/8」。設計只寫到 `eggs.mjs` 的 `map.subs === 8`。
- 文件：`docs/redesign/LIFE.md:33`、`:62`、`:77` 的表格（加一列 window-seat）、`:197`、`:333`、`:560` 的「19 種／八顆」；`docs/redesign/assets-credits.md:12` 的「×19」。
- 修法：把以上逐條寫進 `tasks.md` §5／§6；AC6 加「`node tools/blender/check.mjs` 綠」。

### M6. 首頁（`index.html`）會自動多一張作品卡，設計沒提到，也沒驗
- 證據：`src/home/Home.tsx:190` 用 `featuredProjects.map` 列出全部 featured，排版是兩欄 grid（`src/home/home.css:385-389`）。9 張卡會讓最後一列只剩一張，而這一頁是 recruiter 最先看到的頁面（`vite.config.ts:9`：`index.html`＝單頁履歷式首頁）。封面用的是 `getCover('window-seat')`，也就是第一張截圖。
- 修法：AC8 加上首頁的桌機與手機截圖；決定最後一張要不要跨兩欄（例如 `.hm-work:last-child:nth-child(odd) { grid-column: 1 / -1 }`，或改成三欄），並把這個改動寫進 design §D。

### M7. 所有權規則引用錯了，漏了幾個凍結檔
- 證據：`design.md:69` 說 `types.ts`、`catalog.ts` 都適用「需要它的那張票加，只加不改」。實際上這條只適用於 `types.ts`（`docs/redesign/OWNERSHIP.md:76`）。`catalog.ts` 的規則是「板上 ask；例外只有純數值微調」（`OWNERSHIP.md:75`），而這次要改「所有在地居民」彩蛋**既有**的文案（`catalog.ts:370`、`:496-497` 的「八」→「九」），這不是只加不改。另外，`schema.ts` 是 MW-1 凍結檔（`OWNERSHIP.md:30`，新增天體要先在板上問，`schema.ts:46`），`voyage.ts` 由 MW-3 代管（`OWNERSHIP.md:31`），設計都沒提。
- 修法：MW-12 已經有直接改 `schema.ts`／`voyage.ts` 的前例，而且改版鏈已經結束，所以不用擋。但 design §F 要改成正確的條文，並在 hub 發一則 `info`，列出動到的凍結檔：`schema.ts`、`voyage.ts`、`life/types.ts`、`life/catalog.ts`、`life/eggs/eggs.css`。AC7 在生活層那一半要的測試**不要**加進 `life.test.ts`（MW-19 凍結，`OWNERSHIP.md:62`），放在 `content.test.ts`，或新開 `src/life/catalog.mw30.test.ts`。

---

## MINOR

### m1. AC3 的測試能跑，但價值有限
- 已經實際跑過：`npx vitest run src/assets3d/index.test.ts` 2 個測試全過（`vite.config.ts:77-80` 是 node 環境；`src/assets3d/index.ts` 只用到 `react` 的 `lazy` 和 `import type`，不會碰到 WebGL）。
- 不過 `POSTER_FRAME` 本來就是 `Record<BodyId, number>`（`assets3d/index.ts:42`），少了 tsc 就會擋。第一條斷言在專案檔與 `content:summary` 加進來之前是空轉的，因為 `PLANETS` 裡還沒有 window-seat。
- 修法：加一條 `existsSync(public/models/posters/${p.body}.webp)`，這樣海報不用跑 `check.mjs` 也會被 `npm test` 擋住。

### m2. draw call 的說法過於樂觀
- `design.md:80` 說新星球「只有在 300 單位內才掛載」，聽起來影響只在附近。但 `CULL = 300`（`src/engine/scene/Bodies.tsx:231`、`:249`）的意思是：z −695 的星球從上流站（約 −480）一路到訊號站（−840）都會掛著，作品區後半段和 belt、signal **每一站**都多 3 個 draw call。新居民在 mid 層再多 1 個（points），low 層多 1 張 sprite（`billboards.ts:92-96`）。LIFE §6.4 的預算 low +4 已經超到 +7（`docs/redesign/REPORT.md:130`、`:190`）。
- 修法：AC9 寫清楚要量的是 hypelink、window-seat、belt 三站的 calls（改前改後都量），不是整趟的最大值。門檻改成「星球＋居民合計 ≤ +4（mid）」。

### m3. 首屏 JS 的基準數字過時
- `design.md:81` 寫「前次 155」，但 `docs/redesign/REPORT.md:72` 是 138.5 KB（MW-24）；155 是 MW-17 以前的數字。改成 138.5，量的時候比的是增量。

### m4. 成果文案「這個網站的每張票」範圍太大
- `design.md:47`。repo 從 2026-01-03 就有 commit，MW 票是 2026-11-29 才開始（`git log` 第一筆 `MW-1`）。改成「這次改版的 30 張票（包括這一張）」，比較準確，也比較有份量。

### m5. category 可以考慮 `'ai'`
- `schema.ts:77` 有 `'ai'` 分類，案例的主軸也是 AI 開發工作流（`design.md:5`）。設計傾向用 `'platform'`，但沒有說理由。要寫理由，或改成 `'ai'`（會影響 `glyphKindOf` 與小卡分類，要確認畫面）。

### m6. 任務順序會讓中間的 commit 紅燈
- `tasks.md:20`（§1.2）先把 body 加進 `voyage.ts` 並把 `scrollVh` 改成 980，但專案檔在 §3.2 才加。在這之間，`scripts/check-content.ts:46-50` 會報 error（featured 8 顆、scrollVh 980），而 `tasks.md:44` 要求每個 task 後面都跑 `content:check`。
- 修法：§1.2 先放一個 `status: 'draft'` 的最小專案檔，或註明 §1–§3 之間 `content:check` 預期是紅的。

### m7. 截圖腳本會寫死 hub repo 的路徑
- `design.md:61` 把腳本放在本 repo 的 `tools/capture/projects/window-seat/`，但它要呼叫 hub repo（路徑含 `remotenc`）。工具檔不在 `content.test.ts` 的掃描範圍，但 repo 會 push 到 GitHub。前例 `tools/capture/projects/cadasu-pro.mjs:114` 也寫了本機路徑。
- 修法：用環境變數 `HUB_DIR` 帶進去，腳本裡不出現字面路徑。

### m8. 文件與小清單
- `docs/redesign/DESIGN.md:209` 那張 §4.4 表要加 window-seat 一列（造型描述＋新色）；`:127` 的「8 顆星球」與 `:131` 的總長也要改（§G 有提到總長，但沒提到 `:127`）。
- `docs/redesign/ENGINE.md:49` 本來就停在 1780（MW-12 之後沒更新），這次一起改成 1980。
- `docs/redesign/content-todo.md`（MW-12 有更新它）看要不要加一列。
- `src/life/scene/scene.test.ts:98` 的 `-790` 是 `wrapZ` 的任意相機位置，不用跟著推。`src/engine/scene/Starfield.tsx:197` 取中間那顆星球，`floor(9/2)` 跟 `floor(8/2)` 一樣是 4，也不用改。這兩處已確認沒問題，實作時不要誤改。

### m9. AC1／AC7 的雙語檢查可以收斂
- AC1 只檢查 title、tagline、problem、approach 的標題；approach 的內文、outcome、metric 的 label 已經由 `validateContent` 的 `checkLocalized` 擋了（`schema.ts:346-353`），這部分不用重複寫。
- AC7 的「grep 無結果」不要寫成測試。改成在 `content.test.ts` 讀 `EGGS.find(e => e.id === 'all-locals')`，檢查文案含「九」與 “nine”。

---

## 已查證沒問題的部分
- `layout.ts:70` 的作品區長度由 `def.bodies.length` 算，`check-content.ts:46` 比對 `scrollVh`，跟 `design.md:31` 一致。
- 星圖：子節點每個至少 24px（`engine.css` 的 `.starmap__node`），9 個是 216px，小於 `max-height: 240px`（`engine.css:399`、`eggs.css:541`），`design.md:33` 的估算正確；手機版是 `max-height: none`（`engine.css:501`）。
- `order: 70` 大於 hypelink 的 60（`hypelink.ts:15`），`PLANETS` 的排序和 `works.bodies` 的順序會一致。
- `KNOCKABLE`（`src/life/scene/interaction.ts:22`）和 `lanes.ts:119` 的 `STOPS` 都從 `BODY_ANCHORS` 自動推，不用改。
- 現有 tagline 草稿的長度：zh 28 字、en 70 字元，都在 schema 上限內（但內容問題見 M3）。
- 數字列沒有個位數或湊數的統計，符合 MW-28 的規則（`content.test.ts:62-74`）。
- `public/models` 目前 2.07 MB，加一張約 70 KB 的海報仍在 2.5 MB 以內（`check.mjs:16`）。

## 需求覆蓋
| 需求 | AC | task |
|---|---|---|
| 第 9 顆 featured 星球 | AC1、AC2、AC3 | §1、§2 |
| 完整中英案例 | AC1、AC4 | §3、§4 |
| 展現 AI 開發工作流 | 無 AC（主觀）：建議在 qa 報告加一條人工判定「問題→做法的 4 步都講到工作流的控制點」 | §3.2 |
| 內容可公開，但第三方資料要換成假資料 | AC4、AC5、AC10（要照 C1 補成自動） | §4.1 |
| MW-28 規則 | AC5 | §3.2 |
| 生活層（測試強制） | AC6（要補 `check.mjs`，見 M5） | §5 |

結論：要先改設計
