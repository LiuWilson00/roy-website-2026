# 海關表單產製系統（slug: customs-forms）

> 對應 `src/data/resume.json` portfolio id：`wanrui`｜年份：待確認（約 2023）｜整理日期 2026-11-29（MW-2）

- 一句話：進出口表單自動轉換的桌面程式：用 NLP 模型把自然語言的品名歸到指定類別，自動產出不同格式的海關表單（resume.json 描述）。
- 給誰用：報關／貨運承攬業者的內勤人員（推斷，待確認）。
- 問題：同一批貨的品名要人工對到固定的申報類別，再謄到不同格式的表單，量大又容易錯。（依 resume.json 描述推斷）
- 我的角色與負責範圍：待確認（原始碼在使用者的 Windows 電腦，本次沒有連）。推測是接案、獨立開發（推斷，待確認）。本機有一個疑似相關的模型訓練資料夾 `~/Desktop/Projects/sheet-shift-model`（非 git；檔案時間 2023-10-23／24）。
- 團隊規模：待確認（推測 1 人）。
- 時間：待確認。`sheet-shift-model` 的檔案時間是 2023-10（`ls -la`），推測專案在 2023 下半年前後（推斷，待確認）。
- 技術棧：Electron、TypeScript（resume.json tags）；NLP 部分推測為 Python＋PyTorch＋Hugging Face Transformers，`bert-base-chinese` 微調成文字分類器，由 Node.js 以子行程呼叫（出處：`sheet-shift-model/model-train.py`、`test.py` 註解「印出結果以供 Node.js 接收」；該資料夾是否就是本專案 → 推斷，待確認）。
- 架構重點：Electron 桌面程式讀入來源表單 → 每一列品名丟給分類模型 → 得到標準類別 → 套進目標表單範本輸出。模型：BERT 序列分類，訓練 3 個 epoch（`model-train.py`）。
- 規模數字：訓練資料 24,406 筆「輸入品名 → 類別」配對（`wc -l sheet-shift-model/data.csv` 扣掉表頭）、689 個類別（`id_to_category.json` 的鍵數）——前提是該資料夾屬於本專案（推斷，待確認）。節省工時等成效：待確認。
- 亮點功能：
  - 用微調的中文 BERT 把自由填寫的品名自動歸類
  - 一次輸入、產出多種格式的海關表單
  - 做成 Electron 桌面程式，內勤人員離線可用（推斷，待確認）
- 素材清單：沒有截圖（`items: []`），只有插圖說明。（對應 `src/content/media/customs-forms.ts`）
- 需要插圖：是。左邊一張雜亂的來源表格（幾列手寫感的品名文字），中間一個標著「NLP」的等角方塊（裡面是幾層節點連線），右邊展開成兩三張整齊的表單線框（欄位對齊、格式各不同）。品名 → 類別的對應用虛線一條條拉過去，其中一條用洋紅強調。不出現任何公司名或真實品名。
- 可公開程度：masked（客戶是真實公司；作品名用「海關表單產製系統」即可，不寫客戶名；畫面只用插圖）。**注意**：slug 已改成中性的 `customs-forms`（原 id `wanrui` 是客戶名）； `docs/new-project-image/wanrui.png`（內容就是客戶公司名稱的字樣圖）、現站縮圖 `public/images/portfolio/wanrui.png` 都帶客戶名 → slug 是否改成中性（例 `customs-forms`）、舊縮圖是否下架，請使用者決定。
- 建議 tier：archive（票上提到的「海運專案」可能就是它；若使用者補得出畫面與數字再考慮升級）

## 待確認
- 時間、角色、團隊；`sheet-shift-model` 是否就是本專案的模型；slug 與舊縮圖帶客戶名
