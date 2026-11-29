# 遊戲平台（slug: game-center）

> 對應 `src/data/resume.json` portfolio id：`games`｜年份：約 2020–2022｜整理日期 2026-11-29（MW-2）

- 一句話：整合多款即時互動遊戲的綜合站台：單一帳號、同一種遊戲幣玩遍所有遊戲，遊戲以獨立服務介接到不同平台（resume.json／舊站描述）。
- 給誰用：手機端的遊戲玩家；平台可依客戶換版（舊站描述）。
- 問題：多款遊戲要共用帳號與錢包，又要能各自獨立開發、接到不同的平台。（舊站描述）
- 我的角色與負責範圍：規劃與開發多款即時互動遊戲（resume experience `poyue`「即時互動遊戲開發」；舊履歷 achievements「規劃及開發多款即時互動遊戲（跨平台）」），並帶領前端團隊。推測為博悅（resume experience `poyue`，2020/05–2022/12）時期的作品：舊站 `~/Desktop/Projects/roy-website` 的作品集圖片在 2022-09-12 加入（commit「add porifolio images」，作者信箱為博悅網域）。（推斷，待確認） 本機沒有 repo → 無 git 佐證。
- 團隊規模：前端團隊 5–8 人（resume experience `poyue`）。
- 時間：2020-05 → 2022-12 之間（確切時間待確認）。
- 技術棧：React、Canvas、WebSocket（resume.json tags）；舊站另提到 Web3 區塊鏈遊戲（Solidity，見 experience techStack）。
- 架構重點：平台大廳＋多款遊戲，各遊戲是可獨立介接的服務，共用帳號與遊戲幣；遊戲畫面用 Canvas 繪製、狀態靠 WebSocket 即時同步。
- 規模數字：待確認（遊戲款數查不到；舊站圖片資料夾至少有 3 款：`roy-website/public/image/portfolio/{meta,blockLottery,77lottery}`）。
- 亮點功能：
  - 單一帳號與遊戲幣通用多款遊戲
  - 遊戲以獨立服務介接不同平台
  - Canvas 即時互動遊戲，含區塊鏈遊戲
- 素材清單：沒有截圖（`items: []`），只有插圖說明。（對應 `src/content/media/game-center.ts`）
- 需要插圖：是。手機外框裡的平台大廳線框：上方一個錢包膠囊（只有硬幣圖示與佔位橫線），下面 2×3 的遊戲入口格，每格是抽象幾何圖形。其中三格各拉一條虛線到外面三個獨立的等角方塊（遊戲服務），三個方塊再匯到同一個「帳號／錢包」節點。不出現彩票、下注、開獎等字樣與任何品牌。
- 可公開程度：anonymous（對應 resume.json portfolio id `games`）。理由：舊站截圖是彩票／投注類遊戲。博弈相關：依 `src/content/schema.ts` 規則不可 public。不放截圖、不放 logo、不放連結，標題用代稱。
- 建議 tier：archive

## 待確認
- 遊戲款數、年份；與 `game-platform-a`（云桐）的區別要在文案上講清楚
