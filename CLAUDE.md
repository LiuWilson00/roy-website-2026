# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev            # 開發伺服器（http://localhost:5173）
npm run build          # 作品摘要（content:summary）→ tsc -b → Vite production build
npm run lint           # ESLint
npm test               # vitest（引擎的純函式：版面、相機路徑、tier、深連結）
npm run content:check  # 內容 schema 檢查（上線前加 -- --strict）
npm run resume         # 履歷 HTML（讀 src/data/resume.json）
```

網址參數：`?debug=1`（debug 面板）、`?tier=high|mid|low|static`（強制分級）、`#<區域 id>`／`#works/<slug>`（深連結）。

## Architecture Overview

2026 改版「深空航行」：捲動驅動的 3D 星系作品集。**先讀** `docs/redesign/DESIGN.md`（設計聖經）、`docs/redesign/ENGINE.md`（引擎手冊：怎麼寫一個區域、API、3D 資產介面）、`docs/redesign/OWNERSHIP.md`（改版期間誰能改哪些檔）。

```
捲動（Lenis）→ voyage.state.s（航程位置，vh）→ 目前的區域／站／曲速強度
   ├─ DOM 層：<main> 裡 7 個 <section>（launch → origin → trail → constellation → works → belt → signal），
   │          每個是「高度＝捲動長度」＋ sticky 100svh 舞台；內容到站觸發進場（useEnterTimeline）
   ├─ HUD 層：src/ui/Hud.tsx（頂列、星圖、航段讀數、IRIS 對話泡泡、準星）
   └─ 3D 層：src/engine/scene/（lazy chunk；R3F）：相機沿路徑飛、星空、曲速、天體錨點、IRIS
```

- `src/content/`：內容與星系地圖（`voyage.ts` 是區域順序／捲動長度／顏色的來源；`schema.ts`）。作品分三層：`index.ts` 只匯出 `PLANETS`（引擎排站用）；`catalog.ts` 是摘要（works／belt 用，由 `npm run content:summary` 產到 `generated/`）；`full.ts` 是完整文案與素材（只有 lazy 的 case study、scripts、測試可以 import）。`src/data/resume.json` 仍是經歷／技能／聯絡的唯一來源（履歷 PDF 也讀它）。
- `src/engine/`：引擎，對外只有 `index.ts`。`layout.ts`、`galaxy.ts` 是純函式（有測試）。
- `src/ui/`：共用小模組。`src/styles/tokens.css`：設計 token（色碼、字體、`--dur-*`／`--ease-*` 時長、`--t-sector` 區域大標；不准寫死在區域裡）。
- `tools/perf/`：驗收工具（巡迴截圖、行為檢查、Lighthouse、展示影片），用法見 README。
- `src/sectors/<id>/`：每個區域一個資料夾，`index.tsx` 預設匯出 `{ id, Dom, Scene? }`；註冊表 `src/sectors/index.ts`。
- `src/assets3d/`（MW-4）：天體元件；引擎用 `import.meta.glob` 找，沒有就畫 placeholder。

### 硬規則

- 首屏 JS（入口 chunk）預算 160KB gz：入口只帶引擎、HUD 與 launch 區；其餘六區的 DOM 在 `src/sectors/rest.ts`（一個 lazy chunk）。入口不可以 import `content/catalog`、`content/full` 或其他區域。量：`npx vite build --config tools/perf/vite.analyze.config.ts`。
- `three`／`@react-three/*` 只能在 `src/engine/scene/`、`src/assets3d/`、`src/sectors/<id>/Scene.tsx`（或 `scene/`）import，且從外面一律 `lazy()` 載入（ESLint 會擋；首屏 JS 預算 160KB gz）。
- 每幀更新的值（捲動進度、滑鼠、proximity）走 ref／訂閱／直接改 DOM，不進 React state。
- 四級 tier（`high`／`mid`／`low`／`static`）：`static`（reduced-motion、無 WebGL2、Save-Data）不載 three，內容必須照樣完整。
- GSAP 是唯一的動畫引擎，從 `src/engine/gsap.ts` 拿；時長／easing 用 `motion` 常數。
- Hero 的靜態 HTML（MW-9）：`src/sectors/launch/staticHtml.ts` 在 build 時把 launch 區的 DOM 寫進 index.html，React 接手時不重播文字。改 `src/sectors/launch/index.tsx` 的 JSX（或 Hero 文案的結構）要一起改 staticHtml.ts，`staticHtml.test.ts` 會比對兩邊；入口 JS 會等靜態 Hero 被記成 LCP 才載（`vite.config.ts` 的 `deferEntryUntilPaint`）。
- 檔名注意：`src/engine/voyage.ts`（控制器）與 `VoyageRoot.tsx`（元件）——macOS 檔名不分大小寫，不要再建只差大小寫的檔。

## Tech Stack

- React 19 + TypeScript + Vite 6 + Tailwind CSS v4
- GSAP 3.15（首屏註冊 SplitText、ScrambleText、DrawSVG；ScrollTrigger 不在首屏）＋ Lenis
- three + React Three Fiber v9 + drei v10；`@react-three/postprocessing`（只有 high tier）
- Fontsource（Space Grotesk、Inter、JetBrains Mono、Noto Sans TC）；vitest

## Window Seat hub（跨 session 看板）

本機的 Window Seat hub（`127.0.0.1:7777`）把這個專案當一個座位（manifest：`.windowseat/workspace.json`，票號 `MW-n`），提供 MCP 工具 `hub_board`／`hub_claim`／`hub_who_touches`／`hub_note`／`hub_merge`。什麼時候呼叫、merge 的條件，照 hub 的通用協定 `/Users/weiliu/Desktop/Projects/remotenc/tools/hub/protocol/hub.md`。hub 沒連（工具不存在或回 `ok:false`）就略過，照專案自己的流程做。
