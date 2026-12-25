# Smoke test 1：手機破版修正上線後，對正式站檢查（2026-12-25）

判定：PASS

正式站 https://www.roy-dev.com = cdfe048（Vercel Production success，2026-12-25 11:53；檔案雜湊與本機 build 相同：`voyage-Cx2ekWpQ.js`、`voyage-DvJvDJcJ.css`）。

- 推之前：vitest 215/215、lint、tsc、build 通過；網站程式跟 QA 報告 3 驗過的 eb2d847 相同。
- `mobile-overlap.mjs` 改成直接對正式站跑：393×852 中文、375×553 英文，各 9/9。含慢滑、快滑、來回滑逐幀檢查（共 5,603 幀，沒有重疊），沒有橫向溢出，每個面板讀得到最後一行。
- 桌機與手機各開首頁、起點、CADASU 雲端版、聯絡：0 錯誤。手機截圖 `mobile-fix/live-20261225.jpg`。
- 沒驗：其他尺寸只在本地版驗過；實體 iPhone 由使用者看過；Firefox。
