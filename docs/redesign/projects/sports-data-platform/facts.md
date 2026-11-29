# 運動數據平台（slug: sports-data-platform）

> 對應 `src/data/resume.json` portfolio id：`reflex`｜年份：約 2020–2022｜整理日期 2026-11-29（MW-2）

- 一句話：運動賽事數據分析與分享平台：即時比賽紀錄、互動功能與推廣機制，可依客戶換版型，手機與網頁都能跑（舊站描述）。
- 給誰用：關注賽事數據的一般用戶；平台以白牌方式提供給不同客戶（舊站描述「提供彈性的框架適應不同的客戶需求」）。
- 問題：同一套賽事數據產品要快速換皮給不同客戶，並同時支援 App 與網頁。（依舊站描述推斷）
- 我的角色與負責範圍：待確認。推測為博悅（resume experience `poyue`，2020/05–2022/12）時期的作品：舊站 `~/Desktop/Projects/roy-website` 的作品集圖片在 2022-09-12 加入（commit「add porifolio images」，作者信箱為博悅網域）。（推斷，待確認） 當時職稱是資深前端工程師／前端主管（管理 5–8 人）。本機 `~/reflex` 只有一個 iOS 原生殼（Swift＋WebView，11 commits，2020-12-29 → 2022-04-22，全部是使用者的 commit），可佐證「把網頁版包成多品牌 iOS App」這一段。
- 團隊規模：待確認（前端團隊 5–8 人，出處：resume experience `poyue`）。
- 時間：約 2020-12 → 2022（`git -C ~/reflex log` 的首末 commit；整個產品的起訖待確認）。
- 技術棧：React Native、React、Node.js（resume.json tags）；iOS 殼為 Swift＋WKWebView（`~/reflex`）。
- 架構重點：網頁版為主體，外面包一層原生殼做成 App；同一份程式用不同的圖示／啟動畫面組合出多個品牌版本（`~/reflex/reflex/Assets.xcassets` 裡有多組 AppIcon 與 loading 圖）。其餘待確認。
- 規模數字：待確認。
- 亮點功能：
  - 賽事數據與即時比賽紀錄
  - 同一套程式支援多品牌換版（白牌）
  - 網頁＋原生殼的跨平台交付
- 素材清單：沒有截圖（`items: []`），只有插圖說明。（對應 `src/content/media/sports-data-platform.ts`）
- 需要插圖：是。手機外框裡一列賽事卡片的線框：每張卡左邊一個大數字圓、右邊兩條隊伍名稱的佔位橫線與一個百分比；上方一條即時更新的折線。旁邊並排兩個較淡的同構手機外框，只有強調色不同，表示白牌換版。**不出現賠率、投注、金額字樣與任何品牌**。
- 可公開程度：anonymous（對應 resume.json portfolio id `reflex`）。理由：舊站縮圖是打過馬賽克的投注型介面、舊站語系檔有「在線投注」字串、iOS 殼的資源檔帶多組品牌代號的圖示（白牌）→ 推斷為博弈相關（待確認）。博弈相關：依 `src/content/schema.ts` 規則不可 public。不放截圖、不放 logo、不放連結，標題用代稱。 若使用者確認它不是博弈產品，可改回 slug `reflex`／masked。
- 建議 tier：archive

## 待確認
- 是否確為博弈相關（決定 slug 與 disclosure）；所屬公司與年份；角色
