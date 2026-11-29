# Laushu 勞贖｜雲端記帳事務所（slug: laushu）

> 對應 `src/data/resume.json` portfolio id：`laushu`｜年份：2025–至今｜整理日期 2026-11-29（MW-2）

- 一句話：給會計師／記帳士事務所的雲端作業平台：勞報單、收款對帳、LINE 通知到線上開公司，一站處理（官網首頁文案，2026-11-29 擷取）。
- 給誰用：會計師與記帳士事務所、其公司客戶、領勞報的工作者（repo 分成事務所端／公司客戶端／員工端／管理後台四個前端，出處：`~/Desktop/Projects/laushu/README.md`、`CLAUDE.md`）。
- 問題：事務所每月例行公事（勞報單、發票、薪資、收款對帳、客戶通知）分散在紙本與多套工具；需要一套多角色共用的雲端系統。（依官網文案與 repo 模組推斷，待確認）
- 我的角色與負責範圍：熊熊幹大事（resume experience `beardo`）的技術夥伴，全端開發。git 佔比（`git shortlog -sne --all`，作者 LiuWilson00）：React monorepo `laushu_neo` 946/2231、後端 286/2753、公司客戶前端 146/1285、事務所前端 117/1908、員工前端 44/237、管理後台 15/214。主導 Vue 3 → React monorepo 遷移與 AntD → shadcn 設計系統重構（出處：`~/Desktop/Projects/laushu` workspace repo 的 commit 訊息 `docs(react-migration)`、`docs(design-system-shadcn)`；「主導」為推斷，待確認）。
- 團隊規模：歷來 commit 作者約 7–8 人（同一人多個 email 已合併估算；出處同上 shortlog）。實際同時在職人數待確認。
- 時間：產品 repo 自 2024-03-12 起（`git log --all` 最早 commit）；使用者的 commit 2025-07-17 → 2026-09-06，專案到 2026-11 仍在開發（後端最新 commit 2026-11-27）。
- 技術棧：NestJS 9、TypeORM、MySQL、AWS S3、Puppeteer（PDF）；前端 Vue 3＋Ant Design Vue＋Pinia（舊）、React 19＋Vite＋pnpm monorepo（新，`apps/accountant`、`apps/customer`、`packages/ui|form-kit|http|cloud-drive|analytics`）、Tailwind。（出處：`laoshuBackend/package.json`、`CLAUDE.md`、`laoshuFrontendReact/apps|packages`）注意：resume.json 的 tags 寫 React／Next.js／NestJS，repo 內沒看到 Next.js → 待確認。
- 架構重點：一個 NestJS API 供四個前端共用；JWT（access＋refresh）與角色權限；金流（藍新、ezPay 電子發票）、LINE 通知、S3 檔案、PDF／Excel 產生、排程任務；前端正從多個 Vue 3 站台收斂成一個 React monorepo。
- 規模數字：後端 `src/` 下約 60 個功能模組（`ls laoshuBackend/src`，2026-11-29 本機版本）；前端 4 個應用＋1 個 monorepo（README）。使用者數、事務所家數：待確認。
- 亮點功能：
  - 四種角色（事務所／公司客戶／員工／管理員）共用同一套後端
  - 勞報單、電子發票、薪資、收款對帳、雲端硬碟、公司登記等事務所流程數位化
  - Vue 3 多站台 → React monorepo 的漸進式遷移（含設計系統替換）
- 素材清單：`landing`（Laushu 勞贖官網首頁：打造未來雲端事務所）；`landing-mobile`（Laushu 官網首頁（手機版））（對應 `src/content/media/laushu.ts`）
- 需要插圖：否（截圖夠用；以下是給 MW-6 的主題插圖說明）。一疊勞報單／發票從左側流進中央的「雲端事務所」方塊（等角 30°），右側分流到三個端點：事務所、公司客戶、工作者；資料流用虛線，標註「勞報單 → 對帳 → LINE 通知」。
- 可公開程度：public（官網公開、現有網站已放連結 https://laushu.app/；截圖只有公開行銷頁，沒有登入後畫面。產品內部畫面含客戶帳務資料，不放）
- 建議 tier：archive（依票上指示）。註：以 commit 量與持續時間看是使用者近一年最大的專案之一，若 featured 名額有空可考慮升級 → 待使用者決定。

## 待確認
- 角色是否可寫「主導 React 遷移」；Next.js 標籤是否正確；規模數字
