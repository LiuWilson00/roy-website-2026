# 田尾公路花園（田尾行）（slug: tianwei）

> 對應 `src/data/resume.json` portfolio id：`tianwei`｜年份：2025｜整理日期 2026-11-29（MW-2）

- 一句話：田尾鄉觀光與園藝文化推廣網站：公路花園、植物島、Urban Hive 三個主題頁，加上會推薦植物與店家的 AI 聊天測驗。
- 給誰用：到田尾旅遊的民眾、想入門養植物的新手；後台給主辦單位維護店家、文章與活動。
- 問題：地方觀光資訊散、園藝新手不知道從哪種植物開始；需要一個把店家、路線、活動集中，並用互動問答引導新手的網站。（出處：`~/Desktop/Projects/tianwei/ai_spec.md`、`plant_newbie_selector_rd簡介.md`）
- 我的角色與負責範圍：後端與後台獨立開發、前端協作：`tianwei-2025-backend` 23/23 commits、`tianwei-2025-backstage` 22/22 commits、`tianwei-2025-frontend` 38/111 commits（`git shortlog -sne --all`）。另寫了 AI 聊天功能的方案比較與設計規格（`tianwei/方案a_prd_簡報.md`、`方案_b.md`、`方案_c.md`、`ai_spec.md`）。透過熊熊幹大事承接。
- 團隊規模：前端 2 人（使用者＋1 位前端），後端與後台使用者 1 人（git shortlog）。設計／企劃人數待確認。
- 時間：2025-08-31 → 2025-12-12（三個 repo 的 git log）。
- 技術棧：前台 Next.js 15、React 19、Ant Design、matter-js、lottie、Google Maps、zustand、TanStack Query；後端 NestJS 10、TypeORM、MySQL、AWS S3、OpenAI API；後台 Next.js 15、Ant Design、Tiptap、dnd-kit、react-hook-form＋zod。（出處：三個 repo 的 `package.json`）
- 架構重點：前台（Next.js）＋後台（Next.js）共用一個 NestJS API；圖片走 S3。AI 聊天分流四種意圖（介紹活動、推薦店家、推薦路線、植物新手），超出範圍就婉拒；「植物新手」用逐題問答收集標籤，再以 Naive Bayes 對知識庫裡的植物計分，領先夠多就推薦 1–2 種，否則繼續問。
- 規模數字：git：前台 111、後端 23、後台 22 commits（2026-11-29 本機版本）。植物知識庫「幾十株」（出處：`plant_newbie_selector_rd簡介.md`）。流量：待確認。
- 亮點功能：
  - 植物新手測驗：問答收集條件 → Naive Bayes 計分 → 推薦植物與對應影片／文章
  - 後端＋內容管理後台一人完成（店家、文章、活動、圖片）
  - 台灣氣候帶地圖與 matter-js 物理互動的主題頁（植物島）
- 素材清單：沒有截圖（`items: []`），只有插圖說明。（對應 `src/content/media/tianwei.ts`）
- 需要插圖：是。左半是對話氣泡串（三題：日照？室內／室外？冬天溫度？），每題旁邊冒出一個標籤；右半是三盆植物的線稿，各有一條分數長條，最高的那盆被圈起來標「推薦」。背景淡淡的公路與花圃輪廓呼應公路花園。資料流（標籤 → 計分 → 推薦）用虛線。
- 可公開程度：public（政府／地方觀光的公開網站、現有網站已放連結）。但 https://tian-wei.tw/ 與 API 於 2026-11-29 都回 404（疑似活動結束下線）→ **連結建議拿掉或待確認**；沒有截圖（前台要 API 才有內容，15 分鐘內起不來）。
- 建議 tier：archive

## 待確認
- 網站已 404，是否還會上線、連結要不要留；若要截圖需起 backend＋MySQL＋seed（本次沒做）
