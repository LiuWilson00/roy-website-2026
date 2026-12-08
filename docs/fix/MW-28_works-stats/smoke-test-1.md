# smoke-test-1 · MW-28

| 檢查 | 結果 |
|---|---|
| 新測試在改之前（只套測試、內容還原）| ✗ 紅：`cadasu-pro: expected '介面語系' not to match /語系/` |
| `npm test` | 191/191 ✓ |
| `npm run lint` | 0 問題 |
| `npm run build`（content:summary → tsc -b → vite build） | ✓ built |
| `npm run content:check` | error 0（warn 9 是既有的） |
| 本機 dev（:5291）逐頁讀 8 個 case study 的數字列與內文（zh、en） | 沒有「我負責／我的程式碼／由我／出自我／不是我／別人負責／我做」；virsody、hypelink 無數字列；其餘 1–3 個 |
| 架構圖圖例 | 「主要模組／其他團隊／資料流」（after-ceg-arch-zh.png） |
| 版面 | virsody 數字列整區消失、標題下直接接主題插圖，沒有空格（after-virsody-zh.png）；cadasu-pro 兩欄排列正常（after-cadasu-pro-zh.png） |
| console | 0 error；2 warning 為 three.js `THREE.Clock deprecated`（既有，與本票無關） |

判定：PASS
