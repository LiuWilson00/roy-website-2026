# MW-6 作品星系 — 交接

## 2026-11-29 11:35 MW-6 任務鏈

- 做了：作品區六顆星球的 HUD 卡＋鎖定環＋case study 內容（lazy）、小行星帶（石塊／摘要／篩選／清單檢視）、SVG 插圖（六張主題插圖、五張架構圖、七種小行星帶線框）、驗收截圖 39 張。commit 見 `git log feat/MW-6`（`feat(MW-6): …` 一筆＋merge 進 redesign）。
- 怎麼跑／怎麼測：
  - `npm run lint && npm run build && npm test && npm run content:check`（全綠；本票新增 13 個測試：`src/sectors/belt/layout.test.ts`、`src/sectors/works/format.test.ts`、`src/illustrations/illustrations.test.ts`）
  - `npm run dev` → `/?debug=1#works`；直接開案例 `/#works/cadasu-pro`；舊專案也行 `/#works/moonhalf`
  - 重截驗收圖：`cd tools/capture && npm install`（一次）→ `node docs/features/MW-6_works-galaxy/screens.mjs [desktop|mobile|static]`（自己起 vite :5196，console 有錯 exit 1）
  - 驗收報告：https://hub-share.roy-a7c.workers.dev/s/B6du5JKlYBx0ttbBeZRShQ/ （原始檔 `docs/redesign/screens/works-report.html`）
- 替使用者做的假設：
  - 小行星帶的石頭是 **DOM／SVG**（畫在引擎的 3D 小行星帶上面），不是一個專案一顆 3D 石塊（沒用 `useRocks()`）：所有 tier 都看得到、鍵盤可達，之後要換 3D 再說。
  - 小行星帶的分類只有四個：全部／網站／產品／即時平台（博弈類歸「即時平台」，不特別標示，石頭用同一種暗色、只有抽象線框、沒有截圖與連結）。
  - 舊專案（archive）也能開 case study 覆蓋層（精簡版：重點＋畫面），深連結一樣是 `#works/<slug>`。
  - MW-2 標「需要插圖」的 13 個舊專案沒有逐一照 `illustrationBrief` 畫，改用七種依類型的抽象線框（`src/illustrations/glyphKinds.ts` 對照）。
  - 主題插圖放在 case study 裡（數字列下面），星球 HUD 卡不放素材縮圖（卡片要留給 3D 星球）。
  - HypeLink 沒有架構圖（文案沒有 `story.architecture`）。架構圖裡「我負責的部分」照 MW-5 文案的描述標；CADASU Pro 的文案沒有特別指定，我把桌面端、sidecar、雲端 API 標成他的。
  - 驗收截圖有 3D 背景的存 jpg（png 一張 1.5MB，全部會到 23MB），純 DOM 的存 png；檔名多了 `-case-theme／step／arch` 幾種。
  - 動畫只用 GSAP（DrawSVG 描線、stagger）＋CSS 循環（資料流、脈動）；沒用 MorphSVG，沒裝 anime.js（照設計聖經）。
- 後面的票要知道：
  - 檔案：`src/sectors/works/`（`index.tsx` 首屏、`CaseStudy.tsx`＋`case.css` lazy、`MediaFigure.tsx`、`MetricValue.tsx`、`format.ts`）、`src/sectors/belt/`（`index.tsx`、`layout.ts` 純函式）、`src/illustrations/`（`kit.tsx` 積木、`themes/<slug>.tsx`、`ArchDiagram.tsx`＋`arch.ts`＋`archSpecs.ts`、`glyphs.tsx`、`index.ts` 入口）。
  - 插圖怎麼加：照 `kit.tsx` 開頭的說明，元素包在 `<Step n={1…5}>`；`.bp-flow`（虛線流動）、`.bp-pulse`、`.bp-blink` 是 CSS 循環；文字用 `Label`、依 `lang` 帶入。新的主題插圖在 `src/illustrations/index.ts` 的 `themeIllustrations` 加一行。
  - 沒動任何共用檔（package.json、src/ui、src/styles、src/engine、src/content 都沒碰）。CSS 放在各自資料夾（`works.css`、`belt.css` 進首屏 CSS；`case.css`、`illustrations.css` 跟 lazy chunk）。
  - **給 MW-8 收斂的**：`MetricValue`（works）是因為 `src/ui/CountUp` 不做千分位而包的一層，可以併回 CountUp；`.works-tags` 標籤樣式、`useIsNarrow`（belt）可以搬到共用。engine.css 裡 `.works-card`（`html.is-flat .works-card{min-height:70svh}`）、`.case-placeholder`、`.placeholder-list` 是佔位時期的樣式：`.works-card` 現在掛在 GlassPanel 上，static tier 會多一個 70svh 的最小高度（看起來還可以，MW-8 可刪）。
  - case study 外層寬度：殼（`.case-overlay__body`）是 720px，`.case` 用負 margin 外擴到 1120px；殼要改寬的話把 `.case` 的 `margin-inline` 拿掉。
  - 上一個／下一個案例是 `<a href="#works/…">`，每點一次多一筆歷史紀錄（引擎的 `openCase` 是 pushState），關閉時 `history.back()` 會回到上一個案例而不是直接關。要改成 replace 得動 `src/engine/hashRoute.ts`（MW-3 的檔，我沒動）。
  - 鎖定環（`PlanetLock`）`tabIndex=-1`：鍵盤走面板上的按鈕與 Enter；它的大小上限是視窗高的 62%（最大那顆 CADASU Pro 佔半個畫面）。
  - 首屏 JS：開工前 199KB gz → 現在 205KB gz（預算 160，超標是既有的）。本票的 lazy chunk：CaseStudy 7.9KB、插圖積木 2.2KB、每張主題插圖 1.3–1.9KB、glyphs 1.2KB（gz）。
  - 小行星帶在 `guide.focus('asteroid-belt')`（滑過石頭時），IRIS 不會飛到個別石頭（石頭沒有世界座標）。
- 還沒做到的驗收條件：
  - 「個別專案一顆 3D 小行星」「IRIS 飛到被 hover 的那顆」：沒做（見假設）。
  - MorphSVG 狀態切換、插圖的 hover 互動（例：SaaS 圖滑過租戶只亮該租戶）：沒做，只有進場描線與循環動畫。
  - 13 個舊專案的專屬插圖、海運專案（maritime，沒有 project）：沒做。
  - 星球站的 HUD 引線（面板連到星球的線）、框線從 IRIS 掃到的那一角開始描：沒做。
  - 沒驗：實體手機、Safari／Firefox、螢幕閱讀器、幀率；截圖是靜態的，動畫只在本機 dev 看過進場有播、console 無錯。
