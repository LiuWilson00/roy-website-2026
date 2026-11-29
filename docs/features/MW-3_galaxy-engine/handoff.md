# MW-3 交接

## 2026-11-29 10:25 MW-3 任務鏈
- 做了：星系引擎骨架。升 React 19、裝 three／R3F v9／drei v10／postprocessing／Lenis／Fontsource／vitest；刪掉舊粒子系統（`src/components`、`src/particles`、舊 hooks、`src/data/resume.ts`）；新增 `src/engine/**`（捲動→航程、版面、相機路徑、tier、IRIS 狀態、深連結、hooks、3D 場景、debug 面板）、`src/ui/**`（16 個小模組＋HUD）、`src/styles/**`（token）、`src/sectors/index.ts`＋七區佔位、`docs/redesign/ENGINE.md`；改寫 `CLAUDE.md`。分支 `feat/MW-3`，已 merge 回 `redesign`。
- 怎麼跑／怎麼測：`npm ci && npm run lint && npm run build && npm test && npm run content:check`（全綠）。`npm run dev` 後開 `http://localhost:5173/?debug=1`；`?tier=static` 看降級；`#works/ghost` 看深連結。冒煙測試報告（截圖）：`docs/features/MW-3_galaxy-engine/smoke/index.html`。
- 替使用者做的假設：
  - 區域 DOM 用「`<section>` 高度＝捲動長度＋sticky 100svh 舞台」，不是全部 fixed 疊起來：沒有 JS／static 時還是正常頁面
  - 相機路徑自己寫 Catmull-Rom（不依賴 three，可測），沒用 `CatmullRomCurve3`；降級偵測自己數 fps，沒用 drei `PerformanceMonitor`
  - 天體的世界座標、相機停留姿勢是我定的（ENGINE.md §2.2），之後可以調
  - Vite 留在 6（沒升 8）、vitest 用 3.x；拿掉沒人用的 `react-icons`
  - Noto Sans TC 只載 400／700（三個字重的切片 CSS 164KB gz）
  - 履歷下載連結先指 `/resume/resume-<zh|en>.pdf`（MW-5 還沒產，現在會 404）
  - 「減少動態」開關放頂列（手機藏起來，手機靠系統設定）；IRIS 台詞的關閉開關只有 API（`guide.setMuted`），還沒有 UI
- 後面的票要知道：
  - **先讀 `docs/redesign/ENGINE.md`**：§3 怎麼寫一個區域、§4 API、§7 3D 資產介面
  - MW-6／MW-7：只改 `src/sectors/<id>/`。3D 的 import 只能放 `Scene.tsx`／`scene/` 且 `Scene` 用 `lazy()`（ESLint 會擋）。會被 SplitText 拆的標題加 `key={language}`。首屏 JS 154KB／預算 160KB，大的東西請 lazy
  - MW-4：`src/assets3d/index.ts` 匯出 `bodies`；元件半徑 1、原點置中；`beacon` 會掛 7 次；`asteroid-belt` 掛 1 次（外層縮放 14，自己 instancing）；low tier 改用海報圖。IRIS 的節點要是 Mesh＋各自獨立的 MeshStandardMaterial，`Body` 必須有，−Z 朝前
  - 加套件：MW-3 做完了，照 OWNERSHIP.md §2 自己加一行＋在板上發 info
  - 地雷：macOS 檔名不分大小寫，`voyage.ts` 與 `VoyageRoot.tsx` 不要再建只差大小寫的檔
  - 地雷：canvas 在內容底下、事件從 `#root` 收，滑鼠在 DOM 面板上時 3D 物件也會收到 pointer 事件
  - 地雷：Playwright MCP 的截圖只能存在座位目錄底下；`.playwright-mcp/` 已加進 `.gitignore`
  - `README.md` 還是舊站的說明，留給 MW-8
- 還沒做到的驗收條件：
  - 正式 IRIS glb 的載入與 clip 播放沒有實測（還沒有模型）；placeholder 與「檔案不存在」的路徑有驗
  - 實體手機／低階 GPU 沒測，只用 `?tier=` 與視窗寬度模擬；掉幀自動降級沒有實機觸發過
  - low tier 的「轉場改淡出淡入」只做到拿掉曲速星線；IRIS 的尾跡、掃描光錐、看游標、點它開星圖沒做；頂列只縮 padding（差異表在 ENGINE.md §9）
  - 小模組（SplitReveal、CountUp、TiltCard、Marquee、ShinyText、ClickSpark、DeviceFrame）有過型別與 lint，但佔位區域沒用到的那幾個沒有在瀏覽器裡看過
