# MW-16 優化回合收尾 — 交接

## 2026-11-29 21:35 MW-16 任務鏈
- 做了：新增 `tools/perf/xbrowser.mjs`（WebKit／Firefox／Chromium 巡迴）與 `tools/perf/fps.mjs`（三個 tier 幀率）；修 `src/engine/hashRoute.ts`（關 case study 不再跳回作品區開頭）；重跑 lighthouse／checks／a11y／shots／tour；更新 `docs/redesign/REPORT.md`、`docs/redesign/report/`（分享頁 https://hub-share.roy-a7c.workers.dev/s/DDALJfhMcpwtzC-JMhWClw/ ）、DESIGN.md 的星球數。commit 在 feat/MW-16，已 merge 進 redesign。
- 結果：WebKit＋Firefox 28/28；幀率 high 60／mid 4× 56.3／low 6× 45.8（預算 60／50／30）；Lighthouse 手機 91（LCP 1.66s、TBT 309ms）、桌機 100；a11y 100；首屏 JS 137.8KB gz；checks 15/15、a11y 14/14、vitest 90。
- 怎麼跑／怎麼測：`npm run build && node tools/perf/xbrowser.mjs [webkit|firefox|chromium]`、`node tools/perf/fps.mjs [high|mid|low]`；第一次要 `cd tools/capture && npm install && npx playwright install webkit firefox`。跑這些工具時不要同時 `npm run build`（dist 的 chunk 檔名會換，跑到一半的巡迴會報 dynamic import 失敗）。
- 替使用者做的假設：
  - 幀率「達標」＝整趟平均 ≥ 預算（high 取 ≥ 57）；用 Chromium＋CPU 降速（high 2×／mid 4×／low 6×）模擬，不是實機。
  - 分享頁沿用 MW-8 的連結（內容換成這一輪的版本，舊版在 @1）。
  - mid tier draw calls 91 超過預算 75，幀率達標所以不動。
  - xbrowser 的 Chromium 截圖不進 repo（`shots/` 已有）。
- 後面的票要知道：
  - `hashRoute.ts` 新匯出 `isCaseClose(oldUrl, newUrl)`；開案例時會把 `history.scrollRestoration` 設成 `manual`。
  - headless WebKit／Firefox 不畫 `backdrop-filter`，截圖裡面板沒有模糊是工具限制。
  - 兩個版面問題開了 MW-18（手機經歷區航跡線穿過面板文字、作品卡被鄰近星球壓到）。
  - 實機重點列在 REPORT.md §6.1（MW-11）。
- 還沒做到的驗收條件：實體裝置幀率與 VoiceOver（本來就留在 MW-11）；其餘無。
