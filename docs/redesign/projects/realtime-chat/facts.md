# 即時聊天系統（slug: realtime-chat）

> 對應 `src/data/resume.json` portfolio id：`chatroom`｜年份：約 2020–2022｜整理日期 2026-11-29（MW-2）

- 一句話：跨平台的即時通訊系統：以獨立服務的形式掛進不同產品，支援群組、好友、圖片影片與管理功能（舊站描述）。
- 給誰用：各產品線的終端用戶與客服／管理員。
- 問題：多個產品都需要聊天與客服，各做一套成本高；要一個低耦合、可重複接入的聊天服務。（舊站描述「微服務設計架構，可以很輕鬆的在各個系統擴充聊天室功能」）
- 我的角色與負責範圍：規劃與開發（resume experience `poyue` 的職責「客服聊天軟體開發（WebSocket）」；舊履歷 achievements「規劃及開發客服及聊天軟體（跨平台、Web socket）」）。推測為博悅（resume experience `poyue`，2020/05–2022/12）時期的作品：舊站 `~/Desktop/Projects/roy-website` 的作品集圖片在 2022-09-12 加入（commit「add porifolio images」，作者信箱為博悅網域）。（推斷，待確認） 本機沒有 repo → 無 git 佐證。
- 團隊規模：待確認（前端團隊 5–8 人，出處同上）。
- 時間：2020-05 → 2022-12 之間（博悅任職期間；確切時間待確認）。
- 技術棧：WebSocket、React、React Native（resume.json tags）。
- 架構重點：聊天做成獨立服務，各系統透過 WebSocket 接入；同一套邏輯跑在網頁與 App。功能面（出處：舊站描述＋舊站語系檔 `public/locales/cn/common.json` 的 chatroom-* 字串）：群組、好友、圖片／影片上傳、訊息撤回與刪除、禁言、踢出、黑名單、設管理員、群組密碼。
- 規模數字：待確認。
- 亮點功能：
  - 低耦合：以獨立服務接進多個產品
  - 群組管理全套：禁言、踢出、黑名單、管理員、房間密碼
  - 網頁與 App 共用（React＋React Native）
- 素材清單：沒有截圖（`items: []`），只有插圖說明。（對應 `src/content/media/realtime-chat.ts`）
- 需要插圖：是。中央一個聊天視窗線框（左側群組列表、右側訊息氣泡，其中一則是圖片佔位），視窗上方浮著一個管理選單（禁言／踢出／設管理員的三個小圖示）。視窗後方三個不同外型的產品方塊各拉一條虛線到同一個「Chat Service」節點，表示一個服務接多個產品。不出現品牌與真實訊息內容。
- 可公開程度：anonymous（對應 resume.json portfolio id `chatroom`）。理由：推測為博悅的內部產品，舊站同一份語系檔裡有「在線投注」入口字串 → 視為博弈周邊。博弈相關：依 `src/content/schema.ts` 規則不可 public。不放截圖、不放 logo、不放連結，標題用代稱。
- 建議 tier：archive

## 待確認
- 是否為博悅產品、年份；能否改 masked（若聊天系統本身與博弈無關）
