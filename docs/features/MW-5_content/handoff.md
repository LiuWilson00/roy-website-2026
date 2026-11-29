# MW-5 交接

## 2026-11-29 10:50 MW-5 任務鏈
- 做了：作品 27 個（featured 6 顆完整 case study＋小行星帶 21 個，博弈類 6 個匿名）、`site.ts`（Hero、About、七區標題／一句話／IRIS 台詞、聯絡）、`resume.json` 更新到 2026（新增經歷 `cadasu`、熊熊幹大事職責具體化、技能補齊、履歷 PDF 精選換新）、`generate-resume.ts` 沒有 puppeteer 時改用本機 Chrome 產 PDF 並複製到 `public/resume/`、內容守門測試、`docs/redesign/content-strategy.md`、`content-todo.md`。分支 `feat/MW-5`。文案預覽＋待確認清單：https://hub-share.roy-a7c.workers.dev/s/e58Fmuri_s5HeyVRdZQyJQ/
- 怎麼跑／怎麼測：`npm run content:check`（0 error；7 個 warn＝6 個待確認數字＋maritime 沒建作品）、`npx vitest run src/content/projects/content.test.ts`（schema、經歷 id、博弈匿名、禁用字）、`npm run lint && npm run build && npm test`、`npm run resume:pdf`（產 `public/resume/resume-{zh,en}.pdf`）。預覽頁重產：見 `preview/` 的來源說明（scratch 腳本，讀 `src/content/index.ts` 輸出 HTML）。
- 替使用者做的假設：
  - featured 維持六顆（含 HypeLink，只寫他做的部分）；建議換成月半烘焙或 key-man，列在 content-todo 第 1 題。
  - 2026 經歷公司欄寫「CADASU」（產品品牌，正式公司名待確認），職稱「全端工程師」，2026/02 起。
  - 全社區、上流物業、HypeLink、Laushu、Virsody、Hanaline、田尾、Gummy B、漫話日記掛在熊熊幹大事（`beardo`）底下。
  - 數字只放 repo 查得到的（commit、頁面、路由、測試檔、語系）並帶出處；營運數字全部 `confirmed: false`。
  - Ghost 不寫模型、供應商與內部模組代號；HypeLink 的「黑客松」改寫成「兩天衝刺」。
  - 海運專案沒有事實，先不建作品。
  - 「內政部差勤系統」改「政府機關差勤系統」；HypeLink 改 masked（不放連結）；已下線的田尾、Gummy B 不放連結。
  - 核心價值沒改（使用者自己的文字）。
- 後面的票要知道：
  - **MW-7 trail**：經歷現在是 **8 筆**（多了 `cadasu`），但引擎 `src/engine/galaxy.ts` 的 `BEACON_COUNT = 7` 寫死，需要改成跟 `experience.length` 一致（或在 trail 區處理多出的一筆）。
  - **首屏 JS 預算**：入口 chunk 從 175KB gz（redesign 基準，已超過 160KB）變成 199KB gz，多出來的是作品文案（`story` 長文）。schema／index 凍結，我沒辦法自己拆；建議 MW-6／MW-8 把 case study 的 `story` 拆成 lazy chunk（例如 `projects/<slug>.story.ts` 動態載入），要改 `index.ts` 在板上問。
  - 聯絡多了 `id: 'resume'`（`/resume/resume-zh.pdf`）；英文版是 `/resume/resume-en.pdf`，畫面依語言換檔名。
  - `story.approach[].mediaId` 都對到 MW-2 的素材 id；`architecture` 欄位有寫給 MW-6 畫架構圖的文字描述（四顆有，HypeLink 沒有）。
  - `content.test.ts` 有一張禁用字清單（客戶名、夥伴組織、內部網址、Ghost 的供應商名），改文案時如果紅了先看是不是誤寫。
  - 履歷 PDF 改版前後都是 2 頁（A4 溢出一點），要壓 1 頁減 `CONFIG` 的精選數。
- 還沒做到的驗收條件：
  - 海運專案（缺事實，待使用者提供）。
  - 待確認的營運數字與列名授權：彙整在 `docs/redesign/content-todo.md`，等使用者回答。
