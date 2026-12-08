# MW-28 作品頁拿掉硬湊的小數字與「我負責」說法

## 根因
作品頁數字列直接列出每個 featured 專案 `metrics` 中 `confirmed: true` 的項目（`src/sectors/works/CaseStudy.tsx:144,197`，`catalog.ts:24 confirmedMetrics`；星球卡取前 3 個 `works/index.tsx:119`）。
內容資料本身有個位數／湊數的統計（如 `hypelink.ts:56`「2 天」、`virsody.ts:63/70/77`「5 個 repo／4 種／3 個語系」、cadasu-pro／cadasu-saas「介面語系」、ghost「2 代產品」），
也有強調個人歸屬的字串：統計（ceg 94%、laushu 93%、laushu「由我建立」）、區塊標題 `strings.ts:13`「我負責的範圍」、架構圖圖例 `ArchDiagram.tsx:10`「我負責的部分／別人負責」、
架構說明與 tagline 裡的「我負責…／我做…／不是我做的」、作品區導言 `site.ts:82`「我負責哪一塊」。程式沒有問題，要改的是文案資料。

## 改法
- 刪掉的統計（中英同步）：hypelink「2 天做出 mini app 與 TON 串接」；virsody 三個（5 個 repo／4 種 Matterport 載入方式／3 個語系）；cadasu-pro「8 介面語系」；cadasu-saas「5 介面語系」；ghost「2 代產品」；ceg-community「94% 住戶端 Web 的程式由我提交」；laushu「93% monorepo 主線的 commit 出自我」。
- 改寫：laushu「12 由我建立的後端模組」→「12 從零建立的後端模組」；shangliu 英文「API routes in my backend」→「…in the custom-built backend」。
- 統計整區變空（virsody、hypelink）：既有程式 `metrics.length > 0` 才渲染，整區自動不出現，不留空格；剩 1–3 個時 grid 自動排。
- 其他文案：區塊標題「我負責的範圍／What I owned」→「工作範圍／Scope」；架構圖圖例「我負責的部分／別人負責」→「主要模組／其他團隊」；hypelink、virsody tagline 拿掉「我負責／我做」；cadasu-saas、ghost、ceg、laushu、virsody 的架構說明拿掉「我負責的部分…／我做…／不是我做的／我建立的」；ceg 問題段「我負責住戶每天打開的那一支 App」改寫；cadasu-pro 成果拿掉「…都由我參與開發」；laushu 重點「12 個模組由我建立」→「從零建立」；作品區導言拿掉「我負責哪一塊」。
- 加回歸測試 `content.test.ts`「MW-28: …」：featured 的數字列不准有歸屬字眼、不准個位數的天／個／種／代、不准語系數；tagline／問題／架構／成果／重點不准有歸屬字眼。
- `src/content/generated/summary.json` 由 `npm run content:summary` 重產。

## 驗證
見 smoke-test-1.md。
