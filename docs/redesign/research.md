# 改版研究：動態語言、3D 與小模組（MW-1）

> 調查日期：2026-11-29。版本號以當天搜得到的 README／npm 鏡像為準，**MW-3 安裝時以 `npm view <pkg> version` 為準**，與此表不同不用回報，記在 ENGINE.md。
> 結論先講：**GSAP（含 ScrollTrigger／SplitText／DrawSVG／MorphSVG）＋ Lenis ＋ React Three Fiber v9／drei ＋ three（WebGL2）**，React 18 → 19。Anime.js 當「設計參考」，不進 bundle。

---

## 1. animejs.com 拆解（我們要學的是「語言」不是函式庫）

來源：https://animejs.com/（2026-11-29 抓取）、https://animejs.com/documentation/getting-started 、v3→v4 遷移 https://github.com/juliangarnier/anime/wiki/Migrating-from-v3-to-v4

| 它在做的事 | 首頁上的表現 | 我們的對應規則（DESIGN.md §5） |
|---|---|---|
| **時間軸編排** | 每個功能區塊都是一支短 timeline：先出框線、再出字、最後出 demo；`'<'` 位置參數讓兩段同時起跑 | 每個區域進場固定三拍：**框 → 字 → 主視覺**，拍與拍重疊 40%（GSAP `"-=0.4"` 或 `"<0.15"`） |
| **Stagger（含 grid stagger `from:'center'`）** | 13×13 點陣由中心向外漣漪 | 列表／點陣／星座節點一律 stagger；2D 排列用 `grid` + `from:'center'` 或 `from: 被點的那個` |
| **SVG 描線（createDrawable）、morph（morphTo）、motion path** | 電路圖描線、形狀互換、小車沿線跑 | 作品插圖與 HUD 框線一律「描出來」而不是淡入（GSAP DrawSVG / MorphSVG / MotionPath） |
| **逐字文字動畫（splitText）** | 標題逐字由下滑入、帶 stagger | 標題 SplitText（chars/words/lines）＋ mask 由下滑入；英文用 chars、中文用 chars（每字一格） |
| **滾動驅動（onScroll sync）** | 動畫 progress 直接綁捲動 | 相機飛行與「旅程感」綁捲動（scrub）；內容出現用「觸發後自己播完」（不 scrub，避免字跟著手抖） |
| **精準節奏** | 時長幾乎只用少數幾種、easing 統一（`inOutExpo`、`inOut(3)`、spring） | 只准用 DESIGN.md 的 4 種時長 × 4 種 easing（token 化） |
| **Springs / draggable** | 可甩的圓、彈簧回位 | 只用在「可以摸」的東西：磁吸按鈕、拖曳星圖、卡片 tilt |
| **一頁就是 demo** | 說明文字旁邊就是會動的例子 | 每個作品星球旁的 case study：文字旁就是會動的插圖／畫面 |
| **單色＋一個強調色** | 黑底、灰字、少量強調色 | 太空黑＋冷白字＋青色主強調、品紅副強調、琥珀只做警示／數字 |

Anime.js v4 本身：模組化 ESM、全量約 24.5 KB（官網標示，各模組 Timer 5.6 / Animation 5.2 / Scroll 4.3 / Draggable 6.4 KB…）、有 `createTimeline`／`stagger`／`onScroll`／`splitText`／`createDrawable`／`morphTo`／`createSpring`。最新版本在 4.3–4.4 之間（4.4.0 有 splitText 型別的 breaking change：https://newreleases.io/project/npm/animejs/release/4.4.0）。

**為什麼不裝 Anime.js**：專案已經有 GSAP，而且 GSAP 現在所有外掛免費、能力是 Anime.js 的超集（ScrollTrigger pin/snap、SplitText 自動遮罩與 resize 重算、MorphSVG 比 morphTo 支援點數不同的形狀）。兩套引擎並存會出現兩套 easing／ticker，正好違反「節奏統一」。我們照 Anime.js 的**語言**寫 GSAP 範本（DESIGN.md §5.6 有對照表）。

---

## 2. 候選技術評估

| 技術 | 現況（來源，日期） | 用不用 | 理由／代價 |
|---|---|---|---|
| **GSAP 3.13+**（ScrollTrigger、SplitText、DrawSVG、MorphSVG、MotionPath、Flip、Observer） | 2025-04-30 起由 Webflow 宣布**全部外掛免費含商用**，npm `gsap` 套件內含（https://webflow.com/blog/gsap-becomes-free 、https://gsap.com/community/standard-license/ ）。SplitText 3.13 全面重寫 | ✅ **主動畫引擎** | 已在專案；core ~25 KB gz，ScrollTrigger ~12 KB，SplitText ~6 KB，DrawSVG/MorphSVG 各 ~3–6 KB。`@gsap/react` 的 `useGSAP` 自動清理。授權條款屬 Webflow ToS，個人網站沒問題 |
| **Lenis 1.3.x** | 最新約 1.3.26（https://npmjs.com/package/lenis ，README 鏡像 2026-11）；有 `lenis/react`；跟 ScrollTrigger 的接法：`lenis.on('scroll', ScrollTrigger.update)` + `gsap.ticker.add(t => lenis.raf(t*1000))` + `gsap.ticker.lagSmoothing(0)`；不支援 CSS scroll-snap，要用 `lenis/snap` | ✅ 平滑滾動 | ~4 KB gz。手機上 Lenis 預設不接管觸控（syncTouch false）— **保持預設**，手機用原生慣性 |
| **three.js（r18x）** | WebGPURenderer 成熟中，但 WebGL2 仍是最穩的基線 | ✅ | three 全量 ~170 KB gz（tree-shake 後 R3F 場景實際約 150–200 KB gz）。**一定 lazy load**（首屏不等它） |
| **React Three Fiber v9 + drei v10** | v9 是 React 19 的相容版（https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide ）；**R3F 8 ↔ React 18、R3F 9 ↔ React 19**；v10／drei v11 是 WebGPU-first 的 alpha（https://newreleases.io/project/npm/@react-three/fiber/release/10.0.0-alpha.6 ） | ✅ v9 + drei v10 | 因此**要把 React 升到 19**（MW-3 做；現有程式只用基本 hooks，風險低）。drei 只 import 用到的（`useGLTF`、`Float`、`Stars`/`Sparkles`、`PerformanceMonitor`、`AdaptiveDpr`、`Html` 少用） |
| **@react-three/postprocessing** | 跟 R3F v9 相容 | ✅ 僅桌機高階 | Bloom＋Noise＋Vignette＋ChromaticAberration（曲速時）。~30 KB gz，`tier: high` 才載 |
| **WebGPU / TSL** | 2025-11 起四大瀏覽器都有（Chrome/Edge、Safari 26、Firefox 141 Win／145 Apple Silicon）；Linux、Android Firefox、Intel Mac 仍在路上（https://web.dev/blog/webgpu-supported-major-browsers ）；W3C 仍是 CR Draft | ❌ 先不用 | 我們的視覺（星空、星雲、幾顆星球）WebGL2 綽綽有餘；R3F 的 WebGPU 路線還在 v10 alpha。shader 用 GLSL 寫，之後要換 TSL 再說 |
| **Theatre.js** | 最後正式版 0.7.0（2023-08）；開發轉私有 repo（https://www.theatrejs.com/docs/0.5/releases 、https://bestofjs.org/projects/theatrejs ） | ❌ | 停滯風險；相機路徑用 CatmullRomCurve3＋GSAP 就夠，路徑點寫在設定檔，好調 |
| **Spline** | 匯出 runtime 大、無官方體積數字；相機／物件難用程式精準控制 | ❌ | 我們要程式化的相機飛行與降級，不適合黑盒 runtime |
| **Rive** | Web runtime 以 WASM 為主，~1.6 MB 未壓縮（https://rive.app/docs/runtimes/runtime-sizes ，2026-01） | ❌ | 為了幾個 icon 動畫不值得；需要狀態機的小動畫用 SVG＋GSAP |
| **Unicorn Studio** | 無程式碼 WebGL 特效、嵌入腳本＋雲端專案，查無官方體積數字 | ❌ | 資產鎖在外部服務、不能版本控制；需要的「流體／顆粒背景」自己寫 shader |
| **Motion（framer-motion）** | 主流，但與 GSAP 重疊 | ❌ | 不引第二套動畫引擎 |
| **React Bits**（https://reactbits.dev ） | 110+ 元件，**不依賴 framer-motion**，複製原始碼式；常見 GSAP／純 CSS／OGL 實作；據稱內建 reduced-motion 控制（比較文 https://www.pkgpulse.com/guides/react-bits-vs-aceternity-magic-ui-2026 ，待逐一確認）。授權 MIT + Commons Clause（可用於自己的網站，不可轉賣元件本身） | ✅ **當原始碼參考，複製改寫** | 不裝套件。照 §3 清單挑元件、改成我們的 token、改用 GSAP |
| **Magic UI / Aceternity UI** | 都靠 framer-motion＋shadcn/Tailwind；Aceternity 偏誇張特效、部分付費 | ⚠️ 只看靈感 | 不複製（會拖進 framer-motion）；看到喜歡的效果用 GSAP 重做 |
| **Motion Primitives** | 偏「積木」、依賴 motion | ⚠️ 只看靈感 | 同上 |
| **Blender（本機 `/opt/homebrew/bin/blender`）** | 可 headless 跑 Python | ✅ MW-4 | 導引探測器與部分天體用 bpy 程式建模→ glTF；星球多數走 shader（見 DESIGN.md §8） |
| **gltf-transform CLI** | 業界標準壓縮工具 | ✅ MW-4 | `gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress ktx2`（或 webp）；只放 devDependency／npx |

### 2.1 Bundle／效能代價總表（目標見 DESIGN.md §9）

| 區塊 | 首屏必載（gz） | 延遲載入（gz） |
|---|---|---|
| React 19 + react-dom | ~45 KB | |
| GSAP core + ScrollTrigger + SplitText | ~45 KB | DrawSVG/MorphSVG/MotionPath ~12 KB（進入作品區前預載） |
| Lenis | ~4 KB | |
| App 殼＋Hero DOM＋i18n＋內容資料 | ~30 KB | 作品 case study 內容 chunk |
| three + R3F + drei（選用部分） | | ~200 KB（Hero 首次繪製後 idle 載入） |
| postprocessing | | ~30 KB（只有 high tier） |
| **合計** | **≈125 KB（< 160 KB 預算）** | ≈250 KB |

---

## 3. 「設計師小模組」清單（2026 流行的 micro-interaction，全部用 GSAP 自己寫或從 React Bits 改寫）

| 模組 | 用在哪 | 參考 |
|---|---|---|
| **ScrambleText / Decrypted text**（亂碼解碼成字） | HUD 標籤、區域名稱進場、座標讀數 | React Bits「Decrypted Text」、GSAP ScrambleText 外掛（也免費了） |
| **SplitReveal**（逐字遮罩滑入） | 所有大標 | animejs.com 首頁、GSAP SplitText `mask: "chars"` |
| **CountUp**（數字滾動） | case study 成果數字、經歷年數 | React Bits「Count Up」 |
| **MagneticButton**（游標靠近被吸） | CTA、聯絡按鈕、導覽點 | React Bits「Magnet」 |
| **SpotlightCard / GlowBorder**（游標位置光暈邊框） | 玻璃卡片、作品卡 | React Bits「Spotlight Card」、Aceternity 靈感 |
| **TiltCard**（3D 傾斜＋反光） | 作品截圖、archive 小卡 | React Bits「Tilted Card」 |
| **Marquee / InfiniteTags**（無限捲動標籤） | 技術棧帶 | Magic UI 靈感 |
| **Reticle cursor**（準星游標＋hover 鎖定框） | 全站桌機（觸控裝置不啟用） | 遊戲 HUD 常見 |
| **StarMap mini-nav**（迷你星圖導覽，可點跳轉） | 右側固定導覽 | 我們自己設計 |
| **DrawSVG frame**（HUD 框線描出來） | 所有面板進場 | animejs createDrawable |
| **Shiny text / gradient sweep** | Hero 名字、重點詞 | React Bits「Shiny Text」 |
| **Click spark / ripple** | 點星球、點按鈕的回饋 | React Bits「Click Spark」 |

規則：同一個畫面最多 2 種小模組同時在動；reduced-motion 時全部退化為即時顯示（見 DESIGN.md §9.3）。

---

## 4. 其他參考
- 字體：Google Fonts 的 Noto Sans TC 會自動依 unicode-range 切片（只下載用到的字），不必自己子集化；英文標題 Space Grotesk、數字／HUD JetBrains Mono（現有履歷 PDF 也用 JetBrains Mono + Noto Sans TC）。
- 現有網站概念「Cyber Iris（混沌→秩序）」與青／品紅配色保留為色彩傳承（docs/legacy/CONCEPT_DESIGN.md）。
