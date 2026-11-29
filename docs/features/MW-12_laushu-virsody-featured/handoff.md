# MW-12 Laushu、Virsody 升為 featured — 交接

## 2026-11-29 MW-12（直接做）

- 做了：兩案改 `tier: featured`（完整 case study、zh／en）、兩顆 shader 星球（`planet-laushu` 帳本行星、`planet-virsody` 展間行星）＋海報圖、錨點與相機停點（作品區 6 → 8 顆，總長 1580 → 1780 vh）、兩張主題插圖與兩張架構圖、Laushu 產品內部畫面（mock）8 個素材、Virsody 官網／定價頁 4 個素材、事實表重寫、`resume.json` 與履歷 PDF 同步。
- 怎麼跑／怎麼測：
  - `npm ci && npm run lint && npm run build && npm test && npm run content:check`；`node tools/perf/checks.mjs`；`node tools/blender/check.mjs`；`node tools/capture/audit.mjs`（後三個要先 `cd tools/capture && npm install`）
  - 驗收截圖：`node docs/features/MW-12_laushu-virsody-featured/screens.mjs` → `docs/redesign/screens/works-{laushu,virsody}-*`
  - 重截素材：`tools/capture/projects/laushu.mjs`（檔頭有怎麼起 app 副本與 mock 了什麼）、`tools/capture/projects/virsody-site.mjs`（公開頁）
  - 重截海報：`node tools/blender/posters/render.mjs planet-laushu planet-virsody`
  - 報告：`report/index.html`（分享連結見 hub_note）
- 查證來源：`research-laushu.md`、`research-virsody.md`（每個數字附指令）；整理後的事實在 `docs/redesign/projects/{laushu,virsody}/facts.md`，兩份都有「不可宣稱」一節——改文案前先讀。
- 後面的票要知道：
  - 加星球要動的地方（這次全部走過一遍）：`schema.ts` 的 `BodyId`、`voyage.ts` 的 `works.bodies`＋`scrollVh`、`engine/galaxy.ts` 的 `BODY_ANCHORS`（後面的天體、`FAR_STAR`、`STAR_TUBE` 跟著往 −Z 推）、`assets3d/index.ts`（`bodies`＋`POSTER_FRAME`）、`assets3d/dev/posters.tsx`（強調色）、`illustrations/index.ts`＋`archSpecs.ts`、`layout.test.ts`／`content.test.ts` 的數字、`tools/perf/{checks,shots}.mjs`、`tools/blender/{check,posters/render,posters/smoke}.mjs`、`tools/capture/gallery.mjs`、MW-6 的 `screens.mjs`、`site.ts` 的「八顆星球」、README、DESIGN §4.4、ENGINE §2。
  - `tools/capture/audit.mjs` 是用字串比對素材清單的 `src`，素材清單裡的路徑要寫成完整字面值，不能用樣板字串組。
  - `docs/redesign/report/` 與 `docs/redesign/screens/` 裡 MW-6／MW-8 的舊截圖沒有重截（那些圖裡的「PLANET 0x / 06」與星圖還是 6 顆時的樣子）。
- 還沒做到的：
  - Virsody 實景展間（Matterport）原型的畫面與錄影：原型裡的 SDK 金鑰已停用，拍不到；那兩步是文字＋插圖。
  - Laushu 公司客戶端（勞報單建立、電子發票頁在那一端）沒有截；只截了事務所端。
  - 沒驗：實體手機、Safari／Firefox、螢幕閱讀器、幀率、Lighthouse。
