# MW-21 宇宙居民 — 交接

## 2026-11-29 23:40 MW-21 任務鏈（進行中的中途紀錄）
- 狀態：第一輪 session 寫完居民系統雛形後中斷；第二輪已把它 commit 成 wip、merge 最新 `redesign`（含 MW-22），lint／tsc／`vitest run src/life`（58）綠。
- 還在做：`npm run build`、`node tools/perf/checks.mjs`、`node tools/perf/life-residents.mjs`（截圖＋檢查＋短片）、`node tools/perf/fps.mjs`、merge 回 `redesign`。
- 程式位置：`src/life/scene/**`（3D，一個 useFrame）、`src/life/residents/**`（DOM：台詞泡泡、打招呼鈕）、`src/engine/scene/index.tsx`（lazy 掛 LifeScene）。
