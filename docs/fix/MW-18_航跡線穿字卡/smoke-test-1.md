# MW-18 smoke-test 1

commit: (feat/MW-18 HEAD)

| 檢查 | 指令 | 結果 |
|---|---|---|
| 單元測試 | `npx vitest run` | 93/93 pass（含新的 drawerFade.test.ts 3 題；改之前 import 失敗＝紅） |
| lint | `npm run lint` | 0 error |
| build | `npm run build` | ✓ built |
| Chromium 截圖 | `node tools/perf/shots.mjs iphone desktop` | console errors 0；iphone-trail 抽屜內與底下讀數上沒有航跡線；desktop-planet-laushu 鄰近星球在卡片右緣只剩淡影 |
| 跨瀏覽器 | `node tools/perf/xbrowser.mjs` | WebKit／Firefox × desktop／mobile 全部 PASS（xbrowser.json 0 fail）；webkit-mobile-trail 抽屜上沒有亮線、webkit-desktop-planet-laushu ROLE 字上沒有星球 |

前後對照：`shots/before-*.jpg` ↔ `shots/after-*.jpg`。

判定:PASS
