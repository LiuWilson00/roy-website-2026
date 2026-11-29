# Virsody｜線上策展平台（slug: virsody）

> 對應 `src/data/resume.json` portfolio id：`virsody`｜年份：2025｜整理日期 2026-11-29（MW-2）

- 一句話：免安裝 App、打開網頁就能佈展的 3D 虛擬展覽空間，可放圖片、影片與 3D 模型（官網文案＋resume.json 描述）。
- 給誰用：學校成果展、設計展、品牌與創作者（官網左側分類：新一代設計展、校園合作等；2026-11-29 擷取）。
- 問題：實體成果展有檔期與場地限制；需要一個不必裝軟體、三分鐘能建好的線上展間。（官網文案）
- 我的角色與負責範圍：熊熊幹大事（`beardo`）的技術夥伴。本機只有兩個周邊 repo：`virsody_real_frontend`（實景展間前端，使用者 6/8 commits，2025-03-28 → 2025-06-29）與 `virsody-dashboard`（管理後台，使用者 2/67 commits，2025-05-22 → 2025-06-08）。主產品（resume.json 標 Vue 3＋NestJS）的 repo 不在本機，使用者在主產品的角色：待確認。
- 團隊規模：dashboard 3 位作者、real_frontend 2 位作者（`git shortlog -sne --all`）；整體團隊規模待確認。
- 時間：本機 repo：dashboard 2023-04-10 → 2025-06-08；real_frontend 2025-03-26 → 2025-06-29。使用者參與 2025-03 → 2025-06（git log）。主產品起訖：待確認。
- 技術棧：實景展間前端：Next.js 15、React 19、Matterport SDK、three.js、zustand、next-intl、Tailwind 4。管理後台：Next.js 14、Refine、MUI。主產品：Vue 3、NestJS（僅見於 resume.json，待確認）。（出處：兩個 repo 的 `package.json`）
- 架構重點：以 Matterport SDK 嵌入實景掃描空間，再用 three.js 疊加展品與互動；展間 UI（操作說明、展覽介紹抽屜）以 zustand 管狀態、next-intl 做多語；後台用 Refine 管使用者與外部 token。
- 規模數字：待確認（展間數、使用者數都查不到）。
- 亮點功能：
  - 把 Matterport 實景掃描整合進網頁展間（SDK bundle 整合、連線與錯誤處理）
  - 展間前端的多語系與操作引導 UI
  - 後台使用者管理（列表、重設密碼、外部 token 產生）
- 素材清單：`landing`（Virsody 官網首頁：三分鐘建立屬於你的成果展）；`landing-mobile`（Virsody 官網首頁（手機版））（對應 `src/content/media/virsody.ts`）
- 需要插圖：否（截圖夠用；以下是給 MW-6 的主題插圖說明）。等角視角的展間線框：三面牆上掛著畫框（圖片／影片播放鍵／3D 模型線框各一），地面格線；一條虛線路徑代表觀眾動線，角落標註「瀏覽器直接開啟」。
- 可公開程度：public（官網公開、現有網站已放連結 https://virsody.io/；截圖是公開首頁，上面的展覽名稱是官網自己公開的內容）
- 建議 tier：archive

## 待確認
- 主產品（Vue 3＋NestJS）的參與範圍與時間；resume.json 的技術標籤與本機 repo（Next.js）不一致
