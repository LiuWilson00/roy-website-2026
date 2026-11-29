# MW-12 smoke test 1（2026-11-29，最後一次改程式之後）

判定：PASS

| 檢查 | 指令 | 結果 |
|---|---|---|
| lint | `npm run lint` | 0 error |
| build | `npm run build` | 通過；入口 chunk 155.38 KB gz（預算 160） |
| 單元測試 | `npm test` | 65／65 |
| 內容 | `npm run content:check` | error 0、warn 9（數字待確認＋既有的 maritime） |
| 行為 | `node tools/perf/checks.mjs` | 15／15 PASS（i18n、鍵盤、reduced-motion、27 個案例、SEO） |
| 3D 資產 | `node tools/blender/check.mjs` | 符合 DESIGN §8.5（1267／2560 KB） |
| 素材 | `node tools/capture/audit.mjs` | 全部符合規格 |
| 畫面 | `node docs/features/MW-12_laushu-virsody-featured/screens.mjs` | 24 張（桌機 high／iPhone mid／static／英文深連結），console 沒有錯誤；人工逐張看過 |

報告：https://hub-share.roy-a7c.workers.dev/s/XxeTd71ypTIpduk4afLprg/ （原始檔 `report/index.html`）
