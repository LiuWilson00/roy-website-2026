# 線上遊戲平台 A（slug: game-platform-a）

> 對應 `src/data/resume.json` portfolio id：`ytg-game`｜年份：2023–2026｜整理日期 2026-11-29（MW-2）

- 一句話：包含多款自製即時遊戲的線上遊戲平台（resume.json 描述）。
- 給誰用：海外市場的遊戲玩家（舊縮圖介面為越南文；推斷，待確認）。
- 問題：多款即時遊戲要在手機瀏覽器上流暢運作，連線要穩。（依 resume experience 的職責「前端效能優化、通信穩定性優化」推斷）
- 我的角色與負責範圍：資深前端工程師（resume experience `yuntong`，2023/11–2026/01）：多款遊戲前端開發、前端效能優化、通信穩定性優化。本機沒有 repo，無法用 git 佐證 → 細節待確認。
- 團隊規模：待確認。
- 時間：2023-11 → 2026-01（resume.json experience）。個別遊戲的時間待確認。
- 技術棧：Next.js、React、RxJS、P5.js、Three.js、GSAP（出處：resume.json portfolio tags＋experience techStack）。
- 架構重點：待確認。可確定的只有：遊戲畫面用 P5.js／Three.js 繪製、即時狀態以 RxJS 串流處理（由技術標籤推斷）。
- 規模數字：待確認（遊戲款數、同時在線都查不到）。
- 亮點功能：
  - 多款自製即時遊戲的前端
  - 前端效能優化
  - 即時通訊（連線）穩定性優化
- 素材清單：沒有截圖（`items: []`），只有插圖說明。（對應 `src/content/media/game-platform-a.ts`）
- 需要插圖：是。不出現任何品牌、遊戲名稱或下注元素。畫一個抽象的「遊戲大廳」線框：3×2 的遊戲卡片格（每格只是幾何圖形：骰子外框、圓盤、方塊堆），其中一格放大成 canvas 視窗，裡面是粒子與幾何動畫；視窗下方一條 WebSocket 心跳線（穩定的脈衝）連到伺服器節點，旁邊標註 fps 與延遲的尺寸標註線。
- 可公開程度：anonymous（對應 resume.json portfolio id `ytg-game`、experience `yuntong`）。博弈相關：依 `src/content/schema.ts` 規則不可 public。不放截圖、不放 logo、不放連結，標題用代稱。
- 建議 tier：archive

## 待確認
- 遊戲款數、角色細節；公司名稱（云桐）在經歷區是否照常顯示
