# MW-30 QA 報告 #1（2026-12-09）

分支 feat/MW-30（worktree mw30），production build（`vite preview`）上驗。

## 驗證閘門
| 項目 | 結果 |
|---|---|
| `npm run lint` | ✓ |
| `npm test` | ✓ 18 檔、197 測試全過（新增：galaxy MW-30 錨點、assets3d 註冊、content 九顆／case study／C1 禁字、eggs 九種在地居民） |
| `npm run build` | ✓ |
| `npm run content:check` | 作品 28（featured 9）· error 0 · warn 9（都是原本就有的） |
| `node tools/blender/check.mjs` | ✓ 3D 資產總量 1932/2560 KB、life 592/690 KB；居民 20 種 |
| `node tools/perf/checks.mjs` | ✓ 15/15（i18n、鍵盤、reduced-motion/static、28 個案例手機寬度都開得起來、圖片 alt、SEO）。順手修：工具原本開根目錄（現在是首頁），改開 `voyage.html` |
| 首屏 JS | 入口 voyage chunk 61.6 KB gz（≤160）；這張票只多了 planets.json 的 86 bytes |

## 瀏覽器（AC8）
- 桌機中文 `planet-window-seat` 站：卡片「PLANET 09 / 09」、三個數字、星球窗格密度適中、刻度環、座艙燈（黃色光點）都有，console 0 error → `qa/desktop-zh-station.png`
- 英文深連結 `#works/window-seat`：case study 開啟「09 / 09」、沒有中文殘留、四張截圖都載入且有 alt
- 手機 390px：沒有橫向溢出
- 首頁：9 張作品卡，第 9 張橫跨兩欄（左圖右文）→ `qa/home-grid.png`

## AC10 截圖洩漏審查（逐張看過）
| 截圖 | 看到的內容 | 結果 |
|---|---|---|
| 01-board | 虛構座位 aurora-web／ledger-api／pocket-app，票 AW-/LG-/PK-，PR #56–#391 | 無真實資料 |
| 02-ticket-drawer | AW-214 抽屜；session id 為腳本產生的假 hex；帳號只顯示「自動」 | 無真實資料 |
| 03-merge-gate | AW-209 PR review 抽屜、bot review／CI 綠／等 merge 閘門 | 無真實資料 |
| 04-guard | 記憶體守門：虛構 session、Chrome/Docker/Xcode 用量 | 無真實資料 |

另外：擷取腳本只回傳虛構資料、其他 API 一律擋掉，存檔前掃 innerText 禁字；`content.test.ts` C1 再掃一次文案、架構圖、插圖原始碼。沒有客戶名、公司名、email、密鑰名稱、`/Users/` 路徑、其他座位的專案名。

判定：PASS
