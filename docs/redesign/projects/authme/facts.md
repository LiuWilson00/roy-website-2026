# Authme｜身份驗證 Web SDK（slug: authme）

> 對應 `src/data/resume.json` portfolio id：`authme`｜年份：2022–2023｜整理日期 2026-11-29（MW-2）

- 一句話：KYC 身份驗證方案的 Web SDK：在瀏覽器裡完成證件辨識（OCR／MRZ）與人臉活體偵測，辨識引擎以 WASM 執行。
- 給誰用：需要線上開戶／身分驗證的企業（銀行、金融等）；resume 舊版寫「協助將產品導入各銀行模組」（出處：`docs/old-resume/roy-resume-data.json`）。
- 問題：原本的 Web SDK 難以整合進現代前端框架、發版流程繁瑣，影像辨識在瀏覽器裡的效能也要顧。（依舊履歷 achievements 推斷）
- 我的角色與負責範圍：數位身分（Authme）前端工程師（resume experience `authme`，2022/12–2023/10）。`web-client-sdk` 非 merge commits 534/1300（約 41%，全 repo 最多），期間 2022-12-14 → 2023-11-01；`dashboard-frontend`（Angular 後台）41/73；C++ 引擎 `EngineLib` 4 commits（WASM blob 加密、MRZ 型別修正）。（指令：`git log --all --no-merges --format=%ae | grep -c <使用者的 email>`）
- 團隊規模：`web-client-sdk` 主要貢獻者約 5–6 人（shortlog 合併同一人後估算）；公司規模 30–100 人（舊履歷）。
- 時間：2022-12 → 2023-10（resume）；git 上最後一筆 2023-11-01。
- 技術棧：TypeScript、Nx 15 monorepo、Angular 15、RxJS 7、WebGL、Web Worker、WASM（C++ 引擎）、lottie-web、Docker、GitHub Actions、GCP。（出處：`~/Desktop/Projects/authme/web-client-sdk/package.json`、resume.json）注意：resume.json 的 responsibilities 寫「Web SDK（React、TypeScript、RxJS）」，repo 的 SDK 本體是 Nx＋Angular／純 TS libs，React 應是指整合範例 → 待確認。
- 架構重點：Nx monorepo 把 SDK 拆成 `core`、`engine`（載入 WASM 引擎）、`flow-manager`、`identity-verification` 與 `modules/id-recognition`、`modules/liveness`；影像前處理走 WebGL＋Web Worker，辨識在 WASM；另有 demo app、webpack 整合範例與 e2e。
- 規模數字：`web-client-sdk` 1883 commits（含 merge）、使用者非 merge 534（git，2026-11-29 本機版本）。接入客戶數、驗證次數：待確認。
- 亮點功能：
  - 把 SDK 引入現代前端框架並改善 release 流程（舊履歷 achievements）
  - WebGL＋Web Worker 的影像辨識效能優化
  - 接手 C++ WASM 引擎的前端側維護（含 WASM blob 加密）
- 素材清單：`landing`（Authme 官網首頁：AI 身分驗證與 KYC 解決方案）；`landing-mobile`（Authme 官網首頁（手機版））（對應 `src/content/media/authme.ts`）
- 需要插圖：否（截圖夠用；以下是給 MW-6 的主題插圖說明）。手機外框裡一張證件線稿被四個角標框住、一條掃描線橫過；旁邊一個人臉輪廓加活體偵測的橢圓導引框。下方管線：Camera → WebGL 前處理 → Web Worker → WASM 引擎 → 結果，節點用等角方塊、資料流用虛線。
- 可公開程度：public（公司與產品名稱公開、現有網站已放官網連結）。截圖只用公開官網首頁（官網是公司行銷團隊做的，不是使用者的作品——卡片上建議標「官網」而非「作品畫面」）；SDK 內部畫面、客戶名稱不放。
- 建議 tier：archive

## 待確認
- React 的說法是否正確；能否提客戶產業（銀行）；官網截圖當封面是否合適（非本人作品）
