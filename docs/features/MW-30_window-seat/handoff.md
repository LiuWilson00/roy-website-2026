# MW-30 交接

## 2026-12-09 spec（feature-spec）
- 分支 `feat/MW-30`（worktree `worktrees/mw30/my-website-2026`，從 redesign c080493 開）；spec 在 `docs/features/MW-30_window-seat/`：requirement、research-window-seat（每個數字附指令）、design、tasks（§0 有 AC1–AC10）。
- 使用者已決定：第 9 顆 featured 星球、Window Seat 內容都可以公開。
- 設計的預設（未決問題 Q1–Q5，使用者沒表示意見就照建議）：強調色 `#E6EDF7`、排最後（order 70）、不放 repo 連結（repo 私有）、不動 resume.json、截圖用虛構假資料。
- 加星球的完整清單照 MW-12 handoff「加星球要動的地方」＋design §G；隱藏工作是生活層在地居民（`life.test.ts` 強制每顆星球一種），用 `model: null` 點精靈最省。
- 風險：mid tier draw call 已超預算（91／75），新星球限 3 個 draw call；`content.test.ts` 禁用字有 `remotenc`，文案不能出現 hub 的路徑名。
- 下一棒：`/review-design`。
