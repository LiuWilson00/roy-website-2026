# QA 報告（MW-31，2026-12-23）

判定:PASS（AC3 有一項小幅退步，見下）

| AC | 結果 | 證據 |
|---|---|---|
| AC1 改前改後對照 | 通過 | `before/`、`after/` 各 60 張（15 站 × 桌機／iPhone／Android／static）；`report/media/*.mp4` 三段 |
| AC2 幀率 | 通過 | high 59.9→60、mid 59.9→60、low 60→60；降速 59.5→59.4、56.4→56.4、low 三對 51.1–51.3 → 51.1–51.6。中途曾低 2.9fps（讀數文字陰影每幀重畫），已修 |
| AC3 載入 | 大致通過 | LCP 不變、首屏 JS 約 141 KB、heap 20.5 MB 不變；桌機傳輸 1292→1357 KB（+5%）比改前差 |
| AC4 主角不被擋 | 通過 | `galaxy.test.ts` 新測試＋逐站截圖；HUD 標籤不再壓面板。例外：最後一站的完成通知短暫疊在太空站上（舊行為） |
| AC5 減少動態 | 通過 | checks.mjs RM-1／RM-2 |
| AC6 指令 | 通過 | vitest 203/203、lint、build、content:check 0 error、checks.mjs exit 0 |
| AC7 內容不變 | 通過 | `git diff` 沒有 src/data、src/content、public/resume |

沒看過過程的 agent 挑毛病一輪：8 項，7 項修掉，第 4 項只修了手機。

沒驗：實體手機、Safari、Firefox。high／mid 的幀率與 Lighthouse 是在最後一次 CSS 小改之前量的。
