# ICY BOX 品牌官網與後台（slug: icybox）

> 對應 `src/data/resume.json` portfolio id：`icybox`｜年份：2023–2024｜整理日期 2026-11-29（MW-2）

- 一句話：德國電腦週邊品牌的多語系產品官網與內容管理後台：接手既有 Laravel 系統做維護、重構與新功能（2023–2024）。
- 給誰用：品牌的行銷與產品團隊（後台上架產品、規格、下載檔）、歐美市場的消費者與通路（前台）。
- 問題：既有系統老舊、產品規格資料散在試算表與 PDF、沒有開發規範與部署流程；要在不停機的前提下漸進式重構。（出處：resume experience `aiboda` 的職責；repo README 的需求表）
- 我的角色與負責範圍：愛伯達（resume experience `aiboda`）資深全端工程師：建立團隊規範／GitFlow／DevOps、架構設計、舊資料分析與轉換、LLM 整合、漸進式重構。git：`Backend` repo 使用者兩個 email 合計 365/676 commits（約 54%；`git shortlog -sne --all`：（個人信箱） 212＋（公司信箱） 153），期間 2023-11-16 → 2024-07-18。
- 團隊規模：管理 4 人以下（舊履歷）；repo 有 5–6 位作者（shortlog）。
- 時間：2023-11 → 2024-11（resume.json）；本機 git 的最後一筆是 2024-07-18。
- 技術棧：Laravel 7（PHP）、MySQL、Redis、AWS S3、Vue 2＋React 18（Laravel Mix）、Mailchimp、Google Sheets API、Swagger；另有 Python 的 LLM 資料管線。（出處：`~/Desktop/Projects/icybox-backstage/Backend/composer.json`、`package.json`、`~/Desktop/Projects/pdf-auto-transform`）
- 架構重點：Laravel 單體同時提供前台、後台與 API；產品規格以「規格範本＋列舉值＋多語翻譯表」建模，並能跟 Google Sheets 同步；另一條 Python 管線把產品 PDF 轉成 HTML → 摘要 → 抽出規格 JSON → 複核 → 對不上列舉值的再交給模型比對，最後回寫試算表（出處：`pdf-auto-transform/README.md` 的流程圖；該 repo 屬於本專案為推斷，待確認）。
- 規模數字：`Backend` 676 commits、PR 編號到 #155 以上（git log，2026-11-29 本機版本）。產品數、語系數：README 寫英文／德文兩語；產品數待確認。
- 亮點功能：
  - 接手舊 Laravel 系統，建立 GitFlow 與部署流程後漸進式重構
  - 產品規格資料模型化＋與 Google Sheets 雙向同步
  - 用微調的 LLM 把產品 PDF 規格書自動抽成結構化資料（推斷屬本專案，待確認）
- 素材清單：沒有截圖（`items: []`），只有插圖說明。（對應 `src/content/media/icybox.ts`）
- 需要插圖：是。左邊一份產品規格 PDF 的線稿（表格與一張擴充基座的外觀線框），中間是「LLM 抽取 → 複核 → 對照列舉值」三個串起來的節點，右邊落成一張整齊的規格表與多語欄位（EN／DE 兩欄）。底部一條細線表示「舊系統 → 新系統」逐段替換的重構進度條。不放品牌 logo。
- 可公開程度：masked（品牌名可以寫，但不放連結、不放截圖：官網已改成別人做的 WordPress 版，跟使用者的作品無關；後台有內部資料）。現站的連結 https://icybox.de/ 建議拿掉。
- 建議 tier：archive

## 待確認
- `pdf-auto-transform` 是否算這個專案；離職月份（resume 2024/11 vs git 2024-07）；品牌名寫法
