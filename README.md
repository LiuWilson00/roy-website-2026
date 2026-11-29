# ROY.DEV — 深空航行

Roy Liu 的個人網站（2026 改版）：一趟由探測器 **IRIS** 領航的捲動式 3D 星系之旅。
啟航 → 母星（關於我）→ 航跡（經歷）→ 星座（技能）→ 作品星系（八顆星球，各有完整 case study）→ 小行星帶（歷年專案）→ 訊號站（聯絡）。

內容永遠是 DOM：沒有 WebGL、開了「減少動態」、用螢幕閱讀器，都還是一份完整的履歷網站。繁中／英文並行。

## 跑起來

```bash
npm ci
npm run dev            # http://localhost:5173
npm run build          # 產生作品摘要 → tsc → vite build
npm run lint
npm test               # vitest
npm run content:check  # 內容 schema 與素材檔檢查
npm run resume:pdf     # 履歷 PDF（中／英）→ public/resume/
```

網址參數：`?debug=1`（debug 面板）、`?tier=high|mid|low|static`（強制效能分級）、`#<區域>`／`#works/<slug>`（深連結）。

## 文件

| 檔案 | 內容 |
|---|---|
| `docs/redesign/DESIGN.md` | 設計聖經：概念、星系地圖、動態語言、token、效能預算 |
| `docs/redesign/ENGINE.md` | 引擎手冊：怎麼寫一個區域、API、3D 資產介面、降級 |
| `docs/redesign/REPORT.md` | 改版驗收報告：preview 網址、效能數字、已知問題、上線步驟 |
| `docs/redesign/content-todo.md` | 還要補的事實與數字 |
| `CLAUDE.md` | 給 AI 協作者的架構摘要與硬規則 |
| `docs/legacy/` | 2025 舊站的設計筆記（已不適用） |

## 改內容

- 作品：`src/content/projects/<slug>.ts`（文案）、`src/content/media/<slug>.ts`（素材清單）、`public/media/projects/<slug>/`
- Hero／About／各區標題／聯絡：`src/content/site.ts`
- 經歷／技能／核心價值／聯絡方式：`src/data/resume.json`（履歷 PDF 也讀這份）
- 改完跑 `npm run content:check`；`npm run build` 會自動重產首屏用的作品摘要（`src/content/generated/`）

## 驗收工具（`tools/perf/`）

先 `npm run build`，再（第一次要 `cd tools/capture && npm install`）：

```bash
node tools/perf/shots.mjs        # 每一站截圖：桌機／iPhone／Android／static
node tools/perf/checks.mjs       # i18n、鍵盤、reduced-motion、27 個案例、SEO 靜態檔
node tools/perf/lighthouse.mjs   # Lighthouse 手機＋桌機（可帶網址量線上版）
node tools/perf/tour.mjs         # 從頭滑到尾的展示影片（mp4）
node tools/perf/xbrowser.mjs     # WebKit／Firefox 巡迴（先 cd tools/capture && npx playwright install webkit firefox）
node tools/perf/fps.mjs          # high／mid／low 三個 tier 的幀率（Chromium＋CPU 降速）
```

## 技術

React 19 · TypeScript · Vite 6 · Tailwind CSS v4 · GSAP（ScrollTrigger／SplitText／ScrambleText／DrawSVG）· Lenis · three.js＋React Three Fiber v9＋drei · vitest

## 部署

Vercel。`master` 是正式站；`redesign` 是改版整合分支（push 後有 preview 網址）。上線步驟見 `docs/redesign/REPORT.md`。
