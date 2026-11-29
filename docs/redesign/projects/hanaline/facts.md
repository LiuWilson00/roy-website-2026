# Hanaline｜實境解謎／走讀設計系統（slug: hanaline）

> 對應 `src/data/resume.json` portfolio id：`hanaline`｜年份：2025｜整理日期 2026-11-29（MW-2）

- 一句話：讓創作者用節點流程編輯器快速做出實境解謎與語音導覽（走讀）體驗的設計平台。
- 給誰用：活動策劃、地方創生與文化導覽的創作者，以及到現場用手機遊玩的玩家（登入頁標語「走讀就從這裡開始」，2026-11-29 擷取）。
- 問題：做一場實境解謎要自己串關卡、地圖、圖片與語音，門檻高；需要一個不用寫程式就能編排流程並發佈的工具。（依 resume.json 描述與 repo 功能推斷，待確認）
- 我的角色與負責範圍：熊熊幹大事（`beardo`）的技術夥伴，全端開發。git：LiuWilson00 109/424 commits（約 26%，`git shortlog -sne --all`），參與期間 2025-06-14 → 2025-11-18（第二階段 `develop-2025`）。從 commit 看負責：前端 i18n、語音導覽模組、文字轉語音（Game TTS）、遊戲預覽、節點複製貼上、作品（artwork）節點、遊戲複製邏輯。
- 團隊規模：4 位 commit 作者（含使用者；`git shortlog -sne --all`）。
- 時間：repo 2023-12-26 → 2025-11-18；使用者 2025-06 → 2025-11（git log）。
- 技術棧：前端 React 18、Vite、Ant Design 5、React Flow、Redux Toolkit／zustand、TanStack Query、react-i18next、Google Maps、Tailwind；後端 NestJS 9、TypeORM、MySQL、AWS S3、Google Cloud Text-to-Speech、ElevenLabs。（出處：`~/Desktop/Projects/Hanaline/frontend|backend/package.json`）注意：resume.json 的 tags 寫 Next.js，repo 實際是 Vite＋React → 待確認要不要改。
- 架構重點：創作者端是 React Flow 的節點式流程編輯器（章節、題目、作品節點）；後端存遊戲結構與素材（S3），TTS 模組把文字轉成多語語音導覽（Google／ElevenLabs 兩家供應商）；玩家端依流程逐步解鎖。
- 規模數字：git：424 commits、4 位作者（2026-11-29 本機版本）。作品數、玩家數：待確認。
- 亮點功能：
  - 節點式流程編輯器：拖拉編排關卡，支援鍵盤複製貼上節點
  - 文字轉語音的多語語音導覽（Google TTS＋ElevenLabs）
  - 整個遊戲可一鍵複製（含作品、素材與音訊）、手機預覽
- 素材清單：`game-list`（創作者後台的遊戲列表）、`chapter-flow`（章節順序節點圖）、`node-graph`（章節內的劇情／答題分支節點圖，封面）、`story-editor`（劇情編輯器與文字轉語音）、`qa-editor`（答題關卡編輯與手機預覽）。本機只起前端、API 全部 mock 的假資料（`tools/capture/projects/hanaline-creator.mjs`）。公開登入頁因頁尾有真實公司名沒有收。（對應 `src/content/media/hanaline.ts`）
- 需要插圖：否（截圖夠用；以下是給 MW-6 的主題插圖說明）。畫面主體是節點流程圖：5–6 個圓角節點（起點、謎題、地點、語音、終點）用連線串起，其中一個節點展開成手機外框顯示題目；旁邊一個地圖圖釘與聲波圖示，虛線表示玩家在現場的移動路線。
- 可公開程度：public（公開站台、現有網站已放連結）。編輯器畫面是 demo 資料；不寫營運公司名。
- 建議 tier：archive

## 待確認
- resume.json 寫 Next.js 但 repo 是 Vite＋React；連結目前指向 /creator/login；作品數／玩家數
