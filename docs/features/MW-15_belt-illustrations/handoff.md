# MW-15 小行星帶專屬插圖＋舊縮圖清理 — 交接

## 2026-11-29 20:20 MW-15 任務鏈

- 做了：小行星帶 19 個舊專案各一張專屬 SVG 插圖（`src/illustrations/belt/<slug>.tsx`，320×200 藍圖線稿，照各自 facts.md／media 的插圖說明畫；進場依 step 描線、滑鼠移上去重播、資料流與脈動循環），取代七種共用線框（線框留作後備）。刪掉 `public/images/portfolio/`（2.5 MB、15 個檔），`resume.json` 的參照改掉。commit 見 `git log feat/MW-15`（`feat(MW-15): …` 一筆＋merge 進 redesign）。
- 怎麼跑／怎麼測：
  - `npm run lint && npm run build && npm test && npm run content:check && npm run resume`（全綠；test 88 個，本票新增 5 個在 `src/illustrations/illustrations.test.ts`）
  - `npm run dev` → `/?debug=1#belt` 滑過石頭；直接開 `/#works/hr`、`/#works/game-platform-a` 看展開後的插圖
  - 重截驗收圖：`cd tools/capture && npm install`（一次）→ `node docs/features/MW-15_belt-illustrations/screens.mjs`（自己起 vite :5197，console 有錯 exit 1）→ `docs/redesign/screens/belt-illus-*`（每張插圖一張 png＋4 張 hover＋2 張 case study）
  - 驗收報告：https://hub-share.roy-a7c.workers.dev/s/thhIotRI_ViI690dhbjAyw/ （原始檔 `docs/redesign/screens/belt-illus-report.html`）
- 替使用者做的假設：
  - 「每個專案」＝目前 archive 的 19 個（laushu、virsody 已升 featured，不在內）。原本有截圖的 8 個（moonhalf、key-man、educraft、hanaline、better2025、lonely-island、mangachat、authme）也畫了。
  - 小行星帶摘要的小圖：**有公開截圖的專案維持顯示截圖**，沒有截圖的 11 個顯示專屬插圖；**展開的 case study 開頭，19 個都顯示專屬插圖**（有截圖的專案，截圖照舊在下面的畫面區）。想讓星帶摘要一律用插圖，改 `src/sectors/belt/index.tsx` 的 `Thumb`（拿掉 `getCover` 那段）即可。
  - 插圖顏色：小行星帶摘要用 belt 區的強調色，case study 用該專案的強調色（沿用原本的做法）。
  - 博弈類 6 張只有抽象幾何與中性字（WS、FPS、LATENCY、帳號、白牌換版…）；game-platform-a 的 brief 寫「骰子外框」，我改成三角／圓／方塊，避免任何下注聯想；fps 與延遲只標名稱、不寫數字（沒有可查證的數字）。
  - 插圖裡出現的數字只用 facts／brief 已有的：key-man「38 列／36 秒」、bocchi-rock「BPM 92」、lonely-island「08.17、14:00–23:00」。
  - `resume.json` portfolio 的 `thumbnail`：有公開素材的 6 個（laushu、virsody、mangachat、hanaline、better2025、authme）改指 `public/media/projects/<slug>/` 的封面；其餘 9 個（tianwei、ytg-game、icybox、reflex、chatroom、backstage、hr、crypto、games）拿掉欄位。履歷 HTML／PDF 本來就不印縮圖（`generate-resume.ts` 只有型別用到，已改成選填），輸出不變。
  - `public/resume/*.pdf` 沒有重產（內容沒變；`npm run resume` 產 HTML 正常）。
- 後面的票要知道：
  - 新增 archive 專案：在 `src/illustrations/belt/slugs.ts` 加 slug、寫 `belt/<slug>.tsx`（一個 `Art` 元件，只回傳 `<Step>` 群組）、在 `belt/index.tsx` 的 `beltArts` 加一行（型別會擋漏掉的）；沒畫的會退回 `glyphs.tsx` 的類型線框，但測試「每個 archive 專案都有自己的一張」會紅。
  - `src/illustrations/index.ts`：`Glyph` 匯出改名為 `BeltIllustration`（props 多 `slug`、`fallback`）；`glyphs.tsx` 不再有 default export，改匯出 `GLYPHS`。
  - `kit.tsx` 的 `Blueprint` 多一個選用 prop `replayOnHover`（預設 false，主題插圖行為不變）；`illustrations.css` 多 `.bp--glyph`（小畫布的字級與虛線節奏）。
  - 石頭按鈕多了 `data-slug`（截圖腳本用）；`.belt-thumb--glyph` 的比例從 16/7 改成 2/1（原本插圖下半被裁掉）。
  - MW-10 注意：插圖是 `role="img"`＋`aria-label`（「<專案名> 示意圖」），裡面的 `<text>` 是裝飾性的短標；`pointerenter` 重播只對滑鼠有意義，reduced-motion／static 不播。
  - 入口 chunk 155.65 KB gz（預算 160，沒變）；插圖在 lazy chunk 裡。
  - `docs/` 裡舊文件還有提到 `public/images/portfolio/` 的字樣（歷史紀錄，沒改）；REPORT.md「已知問題」那兩列已標成解決。
- 還沒做到的驗收條件：
  - 沒驗：實體手機、Safari／Firefox、螢幕閱讀器。手機與 static tier 的小行星帶是清單檢視（沒有摘要小圖），插圖在點進 case study 後才看得到——沒有另外截手機圖。
  - `docs/redesign/screens/` 裡 MW-6 的舊圖（belt-hover-desktop.jpg 等）沒有重截。
