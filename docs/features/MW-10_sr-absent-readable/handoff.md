# MW-10 螢幕閱讀器：不在場的區域也讀得到

## 2026-11-29 20:28 MW-10 任務鏈
- 做了：非 static tier 時，不在場的區域／作品卡不再用 `visibility:hidden`，改成「opacity 0＋`data-absent`（engine.css 設 `pointer-events:none !important`）」，留在無障礙樹裡；焦點（Tab 或螢幕閱讀器）進到不在場的站時，`<Voyage>` 的 focusin 把航程跳過去（作品卡用 `data-station`＝BodyId → `voyage.goTo` 那顆星球；其他區用 `<section data-sector>`）。區域內的分頁（origin 的頁與核心價值、trail 條目、constellation 群組）也從 visibility 改成透明＋點不到；origin 第 3 頁、constellation 群組在焦點進來時切過去；手機 trail 抽屜沒輪到的條目從 `display:none` 改成視覺隱藏（clip）。case study 的 `.js-reveal` 也改用 opacity。commit 見 `git log redesign --grep MW-10`。
- 怎麼跑／怎麼測：`npm run build && node tools/perf/a11y.mjs`（新檔，桌機＋手機 14 項：無障礙樹裡有六區大標＋8 張卡、main 沒有 visibility:hidden、不在場的卡點不到、Tab 進 origin 跳過去、焦點到第 3 張卡跳到那顆星球、再 Tab 到下一張跟著跳）；`node tools/perf/lighthouse.mjs`（Accessibility 手機 100／桌機 100）；`node tools/perf/checks.mjs`（15/15）。截圖：`docs/features/MW-10_sr-absent-readable/screens/`。
- 替使用者做的假設：
  - 焦點跳站等下一幀才 goTo（先讓瀏覽器自己把焦點捲進畫面，再由 Lenis 飛過去），沒做「飛行中鎖住焦點」。
  - 窄螢幕上為了版面拿掉的次要文字（belt／origin／constellation 的 lead、手機 constellation 的技術 chips、signal note、作品卡第 5 個以後的 tag）維持 `display:none`，讀屏使用者在手機上讀不到這些——視為設計取捨，沒改。
  - VoiceOver 沒有實際開起來走（會接管整台 Mac 的鍵盤與聲音，使用者不在場時不適合）；用 Chromium 的 ARIA snapshot＋Lighthouse／axe 代替。
- 後面的票要知道：
  - `ABSENT`（`'data-absent'`）從 `src/engine` 匯出。區域自己的進場動畫請用 `opacity`，不要用 `autoAlpha`（會設 visibility:hidden，讀屏就讀不到）；hooks.ts 的範本已全部換掉，belt／constellation／works 的自訂 tween 也換了。
  - 不在場的內容是透明但還在版面上，用 `elementFromPoint`／可見性判斷的工具要看 `opacity` 或 `[data-absent]`，不能只看 visibility（`tools/perf/checks.mjs` 的 I18N-1 仍只看 visibility，目前還是全綠）。
  - Shift+Tab 從後面倒著進 constellation／origin 時，跳站會把分頁重設回第 1 頁（useManualOverride 跟著捲動格重設），焦點落在透明的群組上；往前 Tab 沒這問題。
- 還沒做到的驗收條件：「用 VoiceOver 實際走一輪」要使用者在實機上做（Safari＋VoiceOver：VO+→ 一路讀過去、Tab 到作品卡看會不會跳星球）。
