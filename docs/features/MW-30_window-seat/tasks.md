# MW-30 tasks

## §0 驗收測試（先寫、先紅）

| AC | 驗收條件 | 測試 | 怎麼跑 |
|---|---|---|---|
| AC1 | 作品星系有 9 顆 featured 星球，`window-seat` 是其中一顆、body 唯一、有完整 case study | `src/content/projects/content.test.ts`：「has nine featured projects…」改成 9；新增 `it('MW-30: window-seat is a featured planet with a full case study')`：tier／body／accent／story.approach ≥3／outcome ≥1／中英都有 | `npx vitest run src/content` |
| AC2 | 引擎排站：works 9 站、總長 1980 vh、錨點左右交錯、後面的天體在新星球之後 | `src/engine/layout.test.ts`（`[100,200,240,160,980,180,120]`、1980／1880）；`src/engine/galaxy.test.ts` 新增：`planet-window-seat` 的 z 介於 hypelink 與 asteroid-belt 之間、side 與 hypelink 相反 | `npx vitest run src/engine` |
| AC3 | 天體資產存在且被註冊（high／mid 用元件，low／static 用海報） | 新增 `src/assets3d/index.test.ts`（目前沒有）：每個 `PLANETS[].body` 在 `bodies` 都有元件、`POSTER_FRAME` 都有值；`node tools/blender/check.mjs`（海報大小、總量 ≤2.5 MB） | `npx vitest run src/assets3d`；`node tools/blender/check.mjs` |
| AC4 | 案例素材齊全且都是示範資料；插圖與架構圖存在 | `npm run content:check`（檔案存在、路徑前綴、demoData、mediaId）；`src/illustrations/illustrations.test.ts`（archSpec 合法、有 `mine` 節點）；`node tools/capture/audit.mjs`（尺寸與容量） | 同左 |
| AC5 | 數字列與文案守 MW-28 規則、不出現禁用字 | `content.test.ts` 既有的 MW-28 測試與 `never shows` 清單自動涵蓋新作品；新增 `remotenc`、`/Users/`、`@remotenc.com` 不出現在 window-seat 任何欄位 | `npx vitest run src/content` |
| AC6 | 生活層：新星球剛好一種在地居民、卡片圖存在、彩蛋「九顆」 | `src/life/life.test.ts`（既有，自動涵蓋）；`src/assets3d/life/manifest.test.ts`（卡片 ≤10 KB） | `npx vitest run src/life src/assets3d` |
| AC7 | 「八顆」文案全部改成「九顆」 | 新增 `content.test.ts`：`site` 的 works lead 含「九」與 “Nine”；`grep -rn "八顆\|eight planets\|all eight" src` 無結果（寫成測試讀 `site`／life catalog） | `npx vitest run src/content src/life` |
| AC8 | 畫面：深連結 `#works/window-seat` 開得到案例；星圖 9 個子節點不被截；static tier 有海報、內容完整；手機版正常；console 無錯誤 | `node tools/perf/checks.mjs`（深連結、i18n、reduced-motion、案例數）；`node docs/features/MW-6_works-galaxy/screens.mjs` 加 window-seat；**手動**：桌機 high、iPhone mid、`?tier=static`、英文各截一張，逐張看星圖與案例 | 同左 |
| AC9 | 效能：入口 chunk ≤160 KB gz；draw call 不比改前多超過 3 | `npx vite build --config tools/perf/vite.analyze.config.ts`；`node tools/perf/fps.mjs`／`checks.mjs` 改前改後各量一次 | 同左 |
| AC10 | 截圖不洩漏真實資料 | **手動**：逐張檢查沒有 email、客戶名、座位真實專案名、密鑰名稱、`/Users/` 路徑、真實 PR 號 | QA 報告附逐張結論 |

## §1 型別與版面
- [ ] 1.1 先寫 AC1／AC2／AC5／AC7 的測試（紅）。檔：`content.test.ts`、`layout.test.ts`、`galaxy.test.ts`
- [ ] 1.2 `BodyId` 加 `planet-window-seat`；`voyage.ts` `works.bodies` 加在最後、`scrollVh` 980；`galaxy.ts` 錨點 `[-8,0.5,-695]`／side −1／radius 3、accent `#E6EDF7`，後面的天體與 `FAR_STAR`、`STAR_TUBE` 往 −Z 推 50；`scene.test.ts:168` −870。檔：`schema.ts`、`voyage.ts`、`galaxy.ts`、`scene.test.ts`

## §2 天體資產
- [ ] 2.1 `src/assets3d/bodies/planet-window-seat.tsx`（舷窗格 shader＋Atmosphere＋HudRing，3 draw call）；註冊 `assets3d/index.ts`（`bodies`、`POSTER_FRAME`）、`dev/posters.tsx`（`PLANET_ACCENT`）；AC3 測試
- [ ] 2.2 海報 `public/models/posters/planet-window-seat.webp`（`node tools/blender/posters/render.mjs planet-window-seat`）；`tools/blender/{check,posters/render,posters/smoke}.mjs` 清單加 id

## §3 內容
- [ ] 3.1 `docs/redesign/projects/window-seat/facts.md`＋`projects/README.md` 索引（數字連到 `research-window-seat.md`）
- [ ] 3.2 `src/content/projects/window-seat.ts`＋註冊 `projects/index.ts`（文案照 design §D，中英）
- [ ] 3.3 `site.ts`「九顆星球」、`README.md:4`；`npm run content:summary`

## §4 素材與插圖
- [ ] 4.1 demo 看板假資料 JSON＋截圖腳本 `tools/capture/projects/window-seat/`；在 hub repo 跑 `npm run shot -- --tab <id> --board <json>` 截 4 張 → `public/media/projects/window-seat/0N-<id>.webp`（1920×1200、≤180 KB）
- [ ] 4.2 `src/content/media/window-seat.ts`（完整字面路徑、`demoData: true`、`coverId`）＋註冊 `media/index.ts`；`approach[].mediaId` 對上
- [ ] 4.3 主題插圖 `src/illustrations/themes/window-seat.tsx`＋註冊；`archSpecs['window-seat']`（hub 本體 `tone: 'mine'`）

## §5 生活層
- [ ] 5.1 `LocalKind` `seat-lantern`（types.ts，只加）；`catalog.ts` `RESIDENTS`＋`PLANET_LOCAL_KINDS`＋彩蛋「九顆／all nine」；`locals.ts` `createPointLocals`、`billboards.ts` 低階清單；卡片 `public/models/life/cards/seat-lantern.webp`；`eggs.css` `nth-child(9)`

## §6 工具、文件、註解
- [ ] 6.1 `tools/perf/{checks,shots,xbrowser,mw14,life-residents,life-refine,eggs}.mjs`、`tools/capture/gallery.mjs`、`docs/features/MW-6_works-galaxy/screens.mjs` 的清單與數量
- [ ] 6.2 ENGINE.md §2 表、DESIGN.md §4.4／§6.1／總長、LIFE.md、各處「8 顆」註解（`assets3d/index.ts:5`、`life/types.ts:19`、`detectors.ts:84`、`Dom.tsx:442`、`locals.ts:2`）

## §7 驗證閘門
- [ ] 7.1 `npm run lint && npm run build && npm test && npm run content:check`
- [ ] 7.2 `node tools/perf/checks.mjs`、`node tools/blender/check.mjs`、`node tools/capture/audit.mjs`、`npx vite build --config tools/perf/vite.analyze.config.ts`
- [ ] 7.3 AC8 截圖＋AC10 逐張檢查，寫 smoke-test／qa 報告（判定一行）
