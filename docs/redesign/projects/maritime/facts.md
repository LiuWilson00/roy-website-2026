# 海運專案（slug: maritime）

> 整理日期 2026-11-29（MW-2）。**本機找不到這個專案的任何原始碼或文件**；票上寫 source 在使用者的 Windows 電腦，這次依指示沒有去連。以下除了「已知線索」之外，全部待使用者提供。

## 已知線索（都查過了）
- 票 `docs/tickets/MW-2_…md`：「**海運專案**的 source 在使用者的 Windows 電腦…不行就用插圖＋文字介紹，不要卡住」。
- `docs/redesign/DESIGN.md` §4.4：「海運專案等其他**今年**的案子：素材夠就升 featured（要加星球，先問），不夠就進小行星帶。」→ 是 2026 年的案子。
- 本機搜尋（檔名：海運／shipping／maritime／vessel／船／報關／wanrui／萬瑞／customs／貨櫃／航運／forwarder／提單，`find -maxdepth 4` 於 `~/Desktop/Projects`、`~/Documents`、`~/Downloads`；內容：`grep -rIl` 於 `~/Desktop/Projects/接案相關`、`~/Documents`、`~/Downloads`、`resume`、`roy-website`、`aboutme`、`文章`，以及 `mdfind`）：**沒有任何相關檔案**。`接案相關/` 只有三份接案合約範本（doc／pages／pdf），沒有提到海運。命中的只有：
  - `my-website-2026/docs/new-project-image/wanrui.png`（舊作品「海關表單產製系統」的縮圖）
  - `laushu/…/AddCustomsClearanceToInvoices.ts`、`remotenc/RemoteNC-CAM/userguide/shipping_list.md`（別的專案，無關）
- 舊履歷 PDF `docs/old-resume/roy.pdf`：沒有海運／報關字樣（`pdftotext | grep`）。

## 跟 `wanrui`（海關表單產製系統）的關係
- `wanrui` 是 resume.json 裡的舊作品（Electron＋NLP，把品名歸類後產出海關表單），本機疑似相關的 `~/Desktop/Projects/sheet-shift-model` 檔案時間是 **2023-10**（BERT 品名分類，24,406 筆訓練資料、689 類）。facts 由另一位代理寫在 `docs/redesign/projects/wanrui/facts.md`。
- 判斷：**兩者領域相近（進出口／報關文件），但時間對不上**——DESIGN 說海運專案是「今年（2026）的案子」，wanrui 約 2023。所以比較可能是 (a) 同一個客戶的新一期／重寫版，或 (b) 完全不同的新案。沒有證據能定案。
- 建議：請使用者一句話確認。若是 (a) → **合併成一個作品**（用 `wanrui`／或改中性 slug，period 拉長成 2023–2026，海運的新功能當 highlights），刪掉 `maritime`；若是 (b) → 保留 `maritime`，補下面的欄位。

## 事實表
- 一句話：待使用者提供（海運／貨運相關的系統，2026 年的案子）。
- 給誰用：待使用者提供（推測：船務代理、貨運承攬或報關行的內勤）。
- 問題：待使用者提供。
- 我的角色與負責範圍：待使用者提供。
- 團隊規模：待使用者提供。
- 時間：2026（月份待確認；出處 DESIGN.md §4.4「今年的案子」）。
- 技術棧：待使用者提供（source 在 Windows 機器 → 可能是桌面程式或 .NET／Electron，純推測）。
- 架構重點：待使用者提供。
- 規模數字：待確認（全部）。
- 亮點功能：待使用者提供。
- 素材清單：無（`items: []`）。
- 需要插圖：是（見 `src/content/media/maritime.ts`；等使用者說明實際功能後要改 brief）。
- 可公開程度：anonymous（暫定；接案、客戶不明，先當不能出現客戶名、只用插圖。使用者確認後可放寬為 masked）。
- 建議 tier：archive（素材與事實都還沒有；使用者若能從 Windows 機器補出畫面與數字，依 DESIGN §4.4 可考慮升 featured，要先問加星球）。

## 要問使用者的
1. 海運專案是不是 `wanrui` 的延續？還是另一個客戶的新案？
2. 一句話說明它做什麼、給誰用、你負責什麼、幾個人、什麼時候開始。
3. 技術棧；有沒有能脫敏的畫面（Windows 機器上跑起來截幾張，或給 repo 位置）。
4. 客戶名能不能出現。
