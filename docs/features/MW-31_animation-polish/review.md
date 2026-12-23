# 階段一：現況 review（2026-12-23，base 6d949ef）

截圖：`before/<desktop|iphone|android|static>-<站>.jpg`（60 張）。3D 版在 `/voyage.html`；`/` 是單頁履歷首頁（沒有 3D，不在這次範圍）。

## 依影響排序

| # | 類 | 問題 | 位置／成因 | 狀態 |
|---|---|---|---|---|
| 1 | 亂 | 聯絡頁：巨大的綠色色塊蓋滿右半邊 | 水母出沒點 z＝站＋10，相機停在站＋9.2（`life/scene/residents/creatures.ts` JELLY_SPOTS） | 已修 |
| 2 | 亂 | CADASU Cloud 那一站，主角被 CADASU Pro 擋住，只露一角 | `engine/galaxy.ts` planet-cadasu-saas 的自訂 pose | 未做 |
| 3 | 粗糙 | high 沒有抗鋸齒：環、天線、船的邊都是鋸齒 | `Effects.tsx` `multisampling={0}`（composer 會蓋掉 canvas 的 antialias） | 未做 |
| 4 | 粗糙 | 背景整片染成混濁的綠／褐色，看不出是太空 | `Starfield.tsx` Nebulae：大張圓形漸層 additive sprite，沒有結構；＋Vignette | 未做 |
| 5 | 粗糙 | 大氣是一圈等寬的糊邊，沒有晨昏線 | `assets3d/lib/kit.tsx` Atmosphere | 未做 |
| 6 | 粗糙 | 星球表面是平的：沒有凹凸受光，雲沒有影子，終止線是硬的一層灰 | 各 `bodies/planet-*.tsx`、`homeworld.tsx`；共用 `lib/glsl.ts` | 未做 |
| 7 | 亂 | HUD 標籤壓在面板文字上：星圖的「04 WORKS／GHOST」、右下「G WAVE」（面板在右的站） | `styles/engine.css` .starmap__label、`life/residents/residents.css` .life-greet | 未做 |
| 8 | 亂 | trail 面板太高，蓋到頂列按鈕底下 | `sectors/trail/trail.css` .trail__panel（桌機沒有 max-height） | 未做 |
| 9 | 亂 | 收集冊計數、通知、IRIS 泡泡、航段讀數疊在一起（左下、右下都有） | `life/eggs/eggs.css`、engine.css .readout | 未做 |
| 10 | 亂 | 遠處的下幾顆星球排成一串、被面板邊切掉，搶主角 | `Bodies.tsx` CULL 300（星球間距 50） | 未做 |
| 11 | 亂 | 開場就有大貨船、兩台車、行星、IRIS，焦點太多；手機開場大貨船比主視覺大 | `life/scene/residents/locals.ts`、`ships.ts` | 只加了貼鏡頭淡出 |
| 12 | 粗糙 | 曲速只有直線，沒有隧道、進出沒有收放 | `Starfield.tsx` WarpStreaks | 未做 |
| 13 | 粗糙 | 航跡線是一條實心管子，近處很粗，沒有流動；脈衝環是實心粗圈 | `sectors/trail/Scene.tsx` | 未做 |
| 14 | 工具 | 航行版搬到 /voyage.html 之後，13 個驗收腳本還開 `/`，等不到引擎就 timeout | `tools/perf/*.mjs` | 已修 |

程式結構：區域、引擎、資產分層清楚，不需要重構；問題集中在「居民／彩蛋層後來疊上去，沒有跟主角與 HUD 協調」。

## 改前數字（`before/*.json`）

| tier | CPU | 平均 fps | p99 | >33ms | draw calls | 三角面 |
|---|---|---|---|---|---|---|
| high | 1×／2× | 60／59.2 | 16.8／33.3 ms | 0.1／0.4% | ≤112 | ≤236k |
| mid | 1×／4× | 60／55.8 | 16.8／50 ms | 0／2.4% | ≤104 | ≤101k |
| low | 1×／6× | 60／46.3 | 16.8／83.4 ms | 0／6.6% | ≤61 | ≤40k |

- Lighthouse（/voyage.html）：手機 效能 56、LCP 3.04s、TBT 3350ms、1246 KB；桌機 效能 77、LCP 0.46s、TBT 497ms、1292 KB。REPORT.md 記的是手機 91–96、TBT 180–324ms；這次差很多，可能跟機器負載有關，**原因沒查**。比前後要在同一段時間連著量兩版，不要直接拿這組比。
- JS heap（high，GC 後）：開場 12.7 MB、走完全部站 20 MB。
- 限制：headless＋本機 GPU；CPU 降速不會讓 GPU 變慢；沒有實體手機。
