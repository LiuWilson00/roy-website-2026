# 設計聖經：ROY.DEV 2026「深空航行」

> MW-1 產出。改版鏈（MW-2 … MW-8）**只照這份做**，不各自發明。
> 相關文件：[OWNERSHIP.md](./OWNERSHIP.md)（誰能改哪些檔）、[research.md](./research.md)（技術調查與來源）。
> Moodboard／分鏡：https://hub-share.roy-a7c.workers.dev/s/m3G6gaOxzr67JF4tS660pQ/（原始檔 `docs/redesign/moodboard/index.html`）
> 文件裡寫「必須」的是硬規則；寫「建議」的，實作的票可以調，調了寫進自己的交接。

---

## 1. 概念

**一句話**：訪客搭上一趟由探測器 **IRIS** 領航的深空航行，從母星出發，沿著航跡看完經歷、穿過技能星座、曲速跳進作品星系，一顆星球看一個作品，最後在訊號站靠港留下聯絡方式。

**三個原則**（衝突時照順序取捨）：

1. **視覺第一，但內容永遠讀得到**。3D 是舞台，文字是 DOM。沒有 WebGL、關掉動畫、用螢幕閱讀器，都還是一份完整的履歷網站。
2. **每次滑動都有事發生**。捲動＝推進航程：相機在動、IRIS 在飛、HUD 在讀數。沒有「捲了半屏什麼都沒變」的空段。
3. **一套節奏**。全站只有 4 種時長、4 種 easing、一種進場順序（框 → 字 → 主視覺）。看起來像一個人做的。

**傳承**：舊站概念是「Cyber Iris：混沌 → 秩序」（80 顆粒子聚成虹膜環）。新站把它收成兩件事：探測器叫 IRIS、它的鏡頭就是那圈虹膜環；Hero 開場的粒子由散亂聚成環，然後那個環「變成」IRIS 的鏡頭。青／品紅配色沿用。

**讀者**：發案者（能不能交付、做過類似的嗎、怎麼聯絡）與面試官（技術深度、角色與影響、規模）。所以：Hero 首屏就要有「是誰＋做什麼＋怎麼聯絡／下載履歷」；作品給完整 case study；任何地方 2 次操作內到得了聯絡方式。

---

## 2. 現有網站分析

現況：React 18＋Vite 6＋GSAP 3.14＋Tailwind v4。一個 550 行的 `ParticleCanvas.tsx` 當總指揮，80 顆 SVG 粒子依 `scrollProgress`（0–4）在 5 種隊形間內插，5 個 overlay 元件依捲動進度淡入淡出。內容全在 `src/data/resume.json`（經歷 7、技能 3、作品 16、核心價值 5、聯絡），`scripts/generate-resume.ts` 讀同一份 JSON 產單頁履歷 HTML／PDF。build 後 JS 123 KB gz。

問題：粒子是 SVG DOM 逐顆更新，撐不起「星系」的規模；overlay 的可見範圍寫死在各自的 `types.ts`，加一區要改很多地方；作品只有一張縮圖＋一句話，沒有 case study；素材大小風格不一；沒有 ESLint 設定檔（`npm run lint` 原本是壞的，MW-1 已補 `eslint.config.js`）。

### 2.1 留／砍／遷移

| 現有 | 處置 | 說明 |
|---|---|---|
| `src/data/resume.json` | **留，仍是經歷／技能／核心價值／聯絡的唯一來源** | 履歷 PDF 與新站都讀它。MW-5 更新內容到 2026。`portfolio` 陣列留給履歷 PDF 用；新站的作品改讀 `src/content/projects/` |
| `src/data/resume.ts` | 留到 MW-3 清完舊元件後刪 | 新站改用 `src/content/profile.ts`（已寫好，從 resume.json 轉成雙語格式） |
| `scripts/generate-resume.ts`、`npm run resume*` | **留，必須一直能跑** | MW-5 同步更新；產出的 PDF 複製到 `public/resume/` 給訊號站下載 |
| `src/i18n/`（context、zh／en、localStorage） | 留 | 只放全站 UI 字（導覽、按鈕）。區域自己的 UI 字放 `src/sectors/<id>/strings.ts`；內容用 `Localized` |
| `src/hooks/useIsMobile`、`useMousePosition`、`src/utils/math.ts` | 留，搬進 `src/engine/` 或 `src/utils/` | MW-3 決定 |
| `usePerformanceSettings` | 砍，改成 §9.1 的四級 tier | |
| `src/particles/**`、`ParticleCanvas`、`useParticleSystem`、`useStageComputation`、`useScrollProgress`、`utils/cache.ts` | **砍** | 概念以 GPU 粒子在 Hero 重做（§4.2 launch） |
| `src/components/**`（Intro／Stage05／1／2／4 overlay、CoreGlow、FlyingObjects、StarField、GlobalNav、SVGFilters、StageDebugger） | **砍** | 版面全部重做。可參考：`HudCard` 的切角框、`StarField.css`（static tier 的星空底可沿用）、`StageDebugger`（新的 debug 面板） |
| `public/images/portfolio/*`（2.5 MB，舊縮圖） | 留到 MW-5 更新履歷 PDF 之後；新站不用 | 新素材在 `public/media/projects/<slug>/` |
| `docs/` 舊文件（`STAGE*.md`、`PARTICLE_ARCHITECTURE.md` …）、`docs/old-website-backup/`、`docs/ui-image/` | 留著不動 | MW-8 收尾時搬到 `docs/legacy/` |
| `index.html` 的 title／OG | MW-3 換字體與 meta；OG 圖 MW-8 換 | |
| `CLAUDE.md` 的架構說明 | MW-3 骨架完成後改寫成新架構 | hub 那一節保留 |

### 2.2 資料遷移

```
src/data/resume.json ──┬─→ scripts/generate-resume.ts ─→ dist/resume-{zh,en}.{html,pdf} ─→ public/resume/
                       └─→ src/content/profile.ts ─→ experience / skills / coreValues / contact
docs/redesign/projects/<slug>/facts.md (MW-2) ─→ src/content/projects/<slug>.ts (MW-5)
public/media/projects/<slug>/* (MW-2) ─→ src/content/media/<slug>.ts (MW-2)
                                          └──────────→ src/content/index.ts（唯一入口，區域元件只 import 這裡）
```

resume.json 的 16 個舊作品：MW-5 逐一決定進 archive（`src/content/projects/`）或不收，博弈類一律 `disclosure: 'anonymous'`。

---

## 3. 技術選型與架構

理由、來源、bundle 數字見 research.md §2。結論：

| 用途 | 選擇 | 備註 |
|---|---|---|
| 框架 | React **19**＋Vite＋TypeScript＋Tailwind v4 | React 18 → 19 是為了 R3F v9。MW-3 升級 |
| 動畫 | **GSAP**（ScrollTrigger、SplitText、DrawSVG、MorphSVG、MotionPath、ScrambleText、Flip）＋`@gsap/react` | 全站唯一的動畫引擎。**不裝** Anime.js、Motion／framer-motion |
| 平滑捲動 | **Lenis**（接 GSAP ticker） | 觸控裝置用原生慣性（不開 syncTouch） |
| 3D | **three（WebGL2）＋ React Three Fiber v9 ＋ drei v10** | lazy chunk，首屏不等它 |
| 後製 | `@react-three/postprocessing`（Bloom、Noise、Vignette、曲速時的色差） | 只有 `high` tier 載入 |
| 3D 資產 | Blender headless 產 glb → `gltf-transform` 壓 Meshopt；星球多數是 shader | §8.4 |
| 小模組 | 自己用 GSAP 寫，React Bits 當原始碼參考 | 清單 §5.7 |
| 不用 | WebGPU／TSL、Theatre.js、Spline、Rive、Unicorn Studio、Magic UI／Aceternity 的套件 | research.md §2 |

### 3.1 分層

```
┌─ DOM 層（語意 HTML，正常文件流，可捲動）────────────────────────┐
│  <header> 導覽 · <main> 7 個 <section id="…"> · case study 覆蓋層 │  ← 內容、SEO、無障礙都在這
├─ HUD 層（fixed，pointer-events 多數關閉）──────────────────────┤
│  星圖迷你導覽 · 航段讀數 · 準星游標 · IRIS 的對話泡泡              │
├─ 3D 層（fixed <canvas>，z-index 最底，aria-hidden）─────────────┤
│  星空／星雲 · 天體 · IRIS · 後製                                 │  ← lazy，可整層不存在（static tier）
└───────────────────────────────────────────────────────────┘
        捲動位置（Lenis）→ ScrollTrigger → 航程進度 voyage（0…1）→ 相機沿路徑、各區 timeline
```

- **捲動是唯一的時間軸**。相機位置、IRIS 位置、星雲顏色都是航程進度的函數（scrub）。DOM 內容的進場是「到點觸發、自己播完」（不 scrub，字不跟著手抖）。
- **3D 層可以不存在**：`static` tier 不載 three，背景是 CSS 星空＋天體海報圖，區域照樣進場。所以區域的 DOM 元件**不可以依賴 3D 物件才能顯示內容**。
- 每幀更新的值（進度、滑鼠、proximity）走 ref／訂閱，不進 React state（沿用舊站「直接改 DOM」的效能做法）。

### 3.2 資料夾（誰擁有見 OWNERSHIP.md）

```
src/
  content/        內容與星系地圖（schema.ts、voyage.ts、projects/、media/、profile.ts、site.ts、index.ts）
  engine/         捲動、航程進度、相機路徑、tier 偵測、3D 場景殼、IRIS 行為、區域框架（MW-3）
  ui/             全站共用的小模組與基本元件：HudFrame、GlassPanel、SplitReveal、ScrambleText…（MW-3）
  styles/         tokens.css（§6）、全域樣式（MW-3）
  sectors/<id>/   每個區域一個資料夾：DOM、區域專屬 3D 佈景、strings.ts（MW-6／MW-7）
  illustrations/  作品的 SVG／canvas 插圖（MW-6）
  assets3d/       天體元件（shader 星球等）與資產清單（MW-4）
  i18n/           全站 UI 字
public/
  media/projects/<slug>/   作品素材（MW-2）
  models/                  glb、海報圖（MW-4）
  resume/                  履歷 PDF（MW-5）
```

---

## 4. 星系地圖

順序、捲動長度、顏色、天體 id 的**程式來源是 `src/content/voyage.ts`**；這一節是它的說明。

### 4.1 航線總覽

| # | id（＝`#錨點`） | 名稱 | 內容 | 天體 | 捲動 | 光色 | 進場轉場 | 票 |
|---|---|---|---|---|---|---|---|---|
| 00 | `launch` | 啟航 Launch | Hero | 發射平台 `launchpad` | 100vh | 青 `#3DE8FF` | boot：開機 | MW-7 |
| 01 | `origin` | 母星 Origin | About＋Core values | 母星 `homeworld`＋5 顆衛星 | 200vh | 暖金 `#FFC978` | ascent：升空 | MW-7 |
| 02 | `trail` | 航跡 Trail | Experience 時間軸 | 航標 `beacon` ×7 | 240vh | 冰藍 `#7AA8FF` | slingshot：重力彈弓 | MW-7 |
| 03 | `constellation` | 星座 Constellation | Skills | 星雲 `nebula`＋3 個星座 | 160vh | 紫 `#9B7BFF` | nebula：穿入星雲 | MW-7 |
| 04 | `works` | 作品星系 Works | Featured 專案 | 9 顆星球（§4.4；MW-12 加了 Laushu、Virsody；MW-30 加了 Window Seat） | 80＋N×100vh | 各星球自己的 | **warp：曲速**（全站唯一一次） | MW-6 |
| 05 | `belt` | 小行星帶 Archive Belt | 舊案、博弈類 | `asteroid-belt` | 180vh | 沙褐 `#B8A78A` | drift：減速漂入 | MW-6 |
| 06 | `signal` | 訊號站 Signal | Contact、履歷下載 | `signal-station` | 120vh | 訊號綠 `#5CFFB0` | beam：循訊號光束 | MW-7 |

總長 1980vh（9 顆星球；6 顆時 1680vh、8 顆時 1880vh）。有星圖導覽與鍵盤可以跳站，不必一路滑到底。

空間配置（建議，MW-3 定案寫進 ENGINE.md）：航線大致沿 −Z 前進，每站左右錯開讓相機有轉向；母星在右前方、航標沿一條弧線、星雲包住星座、曲速把一大段距離壓縮掉、星球左右交錯、小行星帶橫過航線、訊號站在盡頭背對一顆遠方恆星。相機路徑用 `CatmullRomCurve3`，路徑點放設定檔。

### 4.2 各區域

每一區都照 §5.5 的進場範本（框 → 字 → 主視覺）。下面只寫這一區**特有**的東西。

**00 launch｜啟航**
- 畫面：近乎全黑。散亂的粒子聚成一圈虹膜環（舊站的招牌），環縮小、鎖進 IRIS 的鏡頭，IRIS 亮燈、轉頭看訪客。背景是發射平台的幾何剪影與遠方的母星弧線。
- DOM：名字（超大、逐字）、職稱、一句標語、兩個按鈕（開始航行＝捲到 `origin`；下載履歷）、捲動提示。**名字與標語是 LCP 元素，不等 3D 就顯示**。
- 開機序列 ≤ 1.6 秒：HUD 框線描出 → 名字逐字 → 粒子成環 → IRIS 上線說一句。這段同時當 3D chunk 的載入遮罩；3D 還沒好就先播 DOM 的部分，好了再淡入，不擋操作。
- 滑動：推進器點火，相機跟著 IRIS 抬頭離開平台。

**01 origin｜母星（About＋Core values）**
- 畫面：一顆暖色的母星佔右半邊，5 顆衛星繞行＝5 個核心價值。
- DOM：前半段 About（短文 2–3 段＋幾個快速事實）；後半段核心價值：捲動讓衛星一顆顆轉到正面，對應的 HUD 卡片展開（符號、標題、副標、內文）。桌機可以直接點衛星。
- IRIS：繞母星半圈，停在目前那顆衛星旁邊對它「掃描」。
- 手機：衛星改成水平卡片輪播（scroll-snap），母星縮在上方。

**02 trail｜航跡（Experience）**
- 畫面：一條發光的航跡線穿過星空，上面 7 個航標（每段經歷一個，新的在前）。相機沿航跡飛，經過哪個航標，哪個就亮起。
- DOM：左側固定「航行日誌」面板，內容隨目前的航標切換：期間（等寬字）、公司、職稱、負責的事、技術標籤。旁邊一條細的年份刻度尺標示現在位置。
- IRIS：飛在航跡線上，每到一個航標閃一下鏡頭。
- 長期合作（`period: 'long-term'`）的那筆放在最前面，航標造型不同（雙環）。
- 手機：改成垂直時間軸清單，航跡線在左側當裝飾線。

**03 constellation｜星座（Skills）**
- 畫面：穿進紫色星雲，三個星座浮現（Frontend／Backend／DevOps），每顆星是一項技術，連線用 DrawSVG 或 3D 線段描出。
- DOM：三個群組各一張玻璃卡：名稱、年資（CountUp）、亮點條列。hover 技術名稱 → 對應的星變亮並拉出標籤；反之亦然。底部一條技術名稱的無限捲動帶。
- 星座的連線圖形由 MW-7 設計（每個星座的節點座標寫在區域自己的設定檔）。
- 手機：星座圖縮成每張卡片上方的小 SVG。

**04 works｜作品星系（Featured）** — 全站重點，細節 §4.4
- 進場：曲速。星星拉成線、FOV 拉開、色差，0.8 個螢幕的捲動後「掉出」曲速，第一顆星球迎面而來。
- 每顆星球 100vh：前 40% 飛近，後 60% 停在它面前，HUD 卡片展開：專案名、一句話定位、角色、期間、2–4 個數字、技術標籤、「看完整案例」按鈕。
- 點按鈕（或 Enter）→ case study 覆蓋層（§4.5）。
- 星球之間：軌道跳躍，相機帶一點側傾（banking）划弧線過去。同一個 `system`（CADASU 兩顆）排成主星＋伴星，一個畫面看得到兩顆。

**05 belt｜小行星帶（Archive）**
- 畫面：減速，漂進一片小行星。每顆小行星＝一個舊專案，大小依年份（越新越大），博弈類的用同一種暗色調、不特別標示。
- DOM：小行星 hover／focus → 小卡（名稱、年份、一句話、技術）。上方一排分類篩選（全部／Web／Mobile／遊戲…），篩掉的小行星變暗。右上角可切換成**清單檢視**（表格式，鍵盤與螢幕閱讀器走這個）。
- IRIS：在石頭間穿梭，hover 哪顆就飛過去照它。
- 手機：直接用清單檢視，上方一小條小行星帶當裝飾。

**06 signal｜訊號站（Contact）**
- 畫面：一道綠色訊號光束從遠方掃過來，循著它抵達一座有碟型天線的小太空站。IRIS 靠港、展開天線。
- DOM：一句邀請、聯絡方式（Email 可一鍵複製、GitHub、LinkedIn、Cake）、履歷 PDF 下載（中／英）、回到起點的按鈕。Email 複製成功時天線發一道脈衝。
- 頁尾資訊（版權、技術說明一行）放在這一區最下面，不另做 footer 區。

### 4.3 轉場一覽

| 轉場 | 用在 | 相機 | 畫面 | 時長（捲動） |
|---|---|---|---|---|
| boot | → launch | 靜止，微微呼吸 | 開機序列 | 自動播 1.6s |
| ascent | launch → origin | 抬頭上升、輕微震動 | 平台下沉、母星從地平線升起 | 約 60vh |
| slingshot | origin → trail | 貼著母星繞半圈後甩出 | 母星的弧線掃過畫面、光色由暖轉冷 | 約 60vh |
| nebula | trail → constellation | 直線前進、減速 | 霧色漸濃、星點變大變柔 | 約 50vh |
| **warp** | constellation → works | FOV 50° → 85° → 50°，前衝 | 星星拉線、色差、Bloom 加強、HUD 讀數亂跳 | 80vh |
| orbital hop | 星球 → 星球 | 弧線＋側傾 8° | 上一顆星球從側邊滑出 | 每顆的前 40vh |
| drift | works → belt | 減速、輕微漂移 | 石塊由遠而近、光色變沙褐 | 約 50vh |
| beam | belt → signal | 被光束牽引、最後對正靠港 | 綠色光束掃過、太空站亮燈 | 約 50vh |

規則：曲速只用一次。`mid` tier 的曲速拿掉色差與 Bloom，只留星線與 FOV；`low` 只做快速淡出淡入；`static` 沒有轉場。

### 4.4 作品星球

星球的身分是「暫定」：MW-2 的事實表出來後，若產品實際樣貌差很多，MW-4 可以調造型，但 `body` id 與強調色照這張表（要改色先在板上說）。

| 專案（slug） | 星球 `body` | 造型 | 強調色 | 版面 |
|---|---|---|---|---|
| CADASU Pro／v3（`cadasu-pro`） | `planet-cadasu-pro` | **藍圖行星**：深色球體上是發光的工程圖線框與經緯格，外圈繞著尺寸標註線與刻度環 | `#3DE8FF` | 旗艦，最大顆，case study 最長 |
| CADASU v2 SaaS（`cadasu-saas`） | `planet-cadasu-saas` | **雲層伴星**：較小，藍白雲帶，一圈資料環；緊跟在 Pro 後面、自己一站（MW-31；原本同框會被 Pro 擋住） | `#5B8CFF` | 中 |
| Ghost Desktop／agar（`ghost`） | `planet-ghost` | **霧行星**：半透明霧殼，內部有忽明忽暗的光，邊緣有飄散的霧絲 | `#C9B8FF` | 大 |
| 全社區（`ceg-community`） | `planet-ceg-community` | **聚落行星**：夜面佈滿一簇簇暖色燈火，像社區的窗 | `#FFB547` | 大 |
| 上流物業（`shangliu`） | `planet-shangliu` | **環帶行星**：大理石紋氣態行星，細緻的金色行星環 | `#E8C98A` | 中 |
| Laushu 勞贖（`laushu`，MW-12 加） | `planet-laushu` | **帳本行星**：球面是帳本的欄列與對帳掃描線，上面飄著雲（雲端事務所），外圈繞著一帶單據 | `#FF8A7A` | 大 |
| Virsody（`virsody`，MW-12 加） | `planet-virsody` | **展間行星**：實景掃描的點雲球，一道掃描環上下掃過，外面浮著一圈畫框 | `#B6F35A` | 中 |
| hypelink（`hypelink`） | `planet-hypelink` | **節點行星**：二十面體線框，光點沿著邊線流動，節點會脈動 | `#FF4FD8` | 中 |
| Window Seat（`window-seat`，MW-30 加） | `planet-window-seat` | **舷窗行星**：深色岩殼上一格一格的窗，一區一區輪流亮起（像很多座位上的 session 在工作），外圈一道虛線刻度環 | `#FFE45C` | 中 |

- Featured 的最終名單與 slug 由 MW-2（事實）＋MW-5（內容）定。要增減星球：改 `schema.ts` 的 `BodyId` 與 `voyage.ts` 需先在板上問；作品區的捲動長度由 `worksScrollVh(featured 數)` 自動算。
- Ghost 與 agar 若事實表顯示是兩個獨立產品，建議仍用同一顆星球、case study 內分兩段，不加星球。
- 海運專案等其他今年的案子：素材夠就升 featured（要加星球，先問），不夠就進小行星帶。

### 4.5 Case study 覆蓋層

- 開啟：星球 HUD 的按鈕、鍵盤 Enter、深連結 `#works/<slug>`。關閉：Esc、關閉鈕、瀏覽器上一頁。
- 行為：背景的 3D 停在星球特寫並變暗（主捲動鎖住，`lenis.stop()`），覆蓋層是一個自己可捲動的全屏面板，從星球的位置「展開」（Flip／clip-path）。
- 版面由上到下：標題區（名稱、定位、角色／期間／團隊／技術）→ 數字列（CountUp，只顯示已確認的）→ **問題** → **做法**（每一步文字在一側、素材或插圖在另一側，左右交錯）→ 架構圖（SVG 描線）→ **成果** → 連結 → 上一個／下一個專案。
- 素材用程式畫的裝置框（§8.1）；沒有素材的步驟用插圖（§8.3）。
- 手機：單欄，素材在文字上方。

### 4.6 導引探測器 IRIS

造型：小型無人探測器。圓角機身、正面一顆大鏡頭（外圈是會轉的虹膜環，發青光）、兩側小推進器、背上一根天線、兩片可收折的小翼板。白灰機身＋青色發光件，比例偏可愛（鏡頭佔正面 1/2），要有「表情」：虹膜環的轉速與開合就是它的情緒。資產規格 §8.4。

位置：預設在畫面右下三分之一處，領先相機一小段，身體朝前進方向。永遠不擋內容面板（面板在左時它在右，反之亦然）。

| 狀態 | 什麼時候 | 行為 | clip |
|---|---|---|---|
| idle | 停在一站、沒操作 | 上下浮動（週期 3s）、虹膜環慢轉、偶爾眨一下 | `idle` |
| cruise | 捲動中 | 機身前傾、推進器亮、拖一條短尾跡；速度越快傾越多 | `cruise` |
| boost | 曲速 | 推進器全開、機身拉長的殘影、衝到畫面中央領航 | `boost` |
| scan | 抵達一站 | 轉向這一站的重點（衛星、航標、星球），鏡頭射出掃描光錐；**HUD 面板的框線從光錐碰到的那一角開始描**；可說一句台詞（`site.sectors[id].guideLine`） | `scan` |
| point | hover／focus 互動物件 | 轉頭看那個物件，虹膜環加速 | 程式控制（不用 clip） |
| look | 游標靠近它 | 轉頭看游標；點它＝打開星圖導覽 | 程式控制 |
| dock | 訊號站 | 靠上泊位、天線展開、鏡頭變綠 | `dock` |
| sleep | 閒置 > 20s | 燈變暗、縮成一團慢慢漂；一動就醒 | `idle` 慢速 |

台詞：每區最多一句、≤ 24 字，出現在它旁邊的小對話泡泡（HUD 風、ScrambleText 進場），3 秒後消失；不擋內容、可在設定關閉。內容在 `src/content/site.ts`（MW-5 寫）。

降級：`mid` 少尾跡與掃描光錐（改成鏡頭閃光）；`low` 只有 idle／cruise；`static` 沒有 3D 的 IRIS，改成導覽列上的 SVG 小圖示。手機：縮小、移到右上角，點它開星圖。

### 4.7 導覽

- **頂列**：左 `ROY.DEV` 字標（回起點）；右：語言切換（中／EN）、履歷下載、（手機）星圖按鈕。捲動時縮成細條。
- **星圖迷你導覽**（桌機右側固定）：一條直線上 7 個節點，作品區展開成各星球的小節點；目前位置有一個沿線移動的亮點（＝IRIS）。hover 顯示名稱，點擊飛過去（`lenis.scrollTo`，時長依距離 1.2–2.4s，中途有簡化的轉場）。
- **航段讀數**（左下角）：`04 / WORKS · CADASU PRO` ＋假座標＋航程百分比，等寬字，切換時 ScrambleText。
- **深連結**：`#origin`、`#works`、`#works/cadasu-pro`（直接開 case study）。進站時 `history.replaceState` 更新 hash，不產生歷史紀錄；case study 開關用 `pushState`（上一頁可關）。
- **鍵盤**：`↓`／`PageDown`／`Space` 下一站、`↑`／`PageUp` 上一站、`1`–`7` 跳區、`Enter` 開 case study、`Esc` 關、`Tab` 順序＝文件順序。第一個可聚焦元素是「跳到內容」連結。

---

## 5. 動態語言

學的是 animejs.com 的語言（research.md §1），用 GSAP 實作。**token 之外的時長與 easing 不准出現在區域程式碼裡**（MW-8 會 grep）。

### 5.1 時長

| token | 秒 | 用在 |
|---|---|---|
| `dur.micro` | 0.18 | hover、按下、tooltip、游標 |
| `dur.fast` | 0.4 | 小元件進出、標籤、切換狀態 |
| `dur.base` | 0.8 | 面板、標題、卡片的進場（預設） |
| `dur.slow` | 1.4 | 一區的主視覺、case study 展開、星圖跳站的最短時長 |

相機與航程是 scrub（跟捲動），不用時長；scrub 的平滑值 `scrub: 0.6`（`mid` 0.4、`low` true）。

### 5.2 Easing

| token | GSAP | 用在 |
|---|---|---|
| `ease.enter` | `expo.out` | 所有進場（快進慢停） |
| `ease.exit` | `power2.in` | 所有退場 |
| `ease.move` | `power3.inOut` | 位置對位置的移動、面板切換、跳站 |
| `ease.spring` | `elastic.out(1, 0.6)`（小元件可用 `back.out(1.6)`） | **只給可以摸的東西**：磁吸按鈕回彈、卡片 tilt 回正、IRIS 被點到 |

不用 `linear`（scrub 除外）、不用 `bounce`。

### 5.3 Stagger

| 對象 | 間隔 | 規則 |
|---|---|---|
| 標題逐字 | 0.025s／字 | 整行總延遲上限 0.5s（字多就縮小間隔）；中英文都拆到字 |
| 內文逐行 | 0.06s／行 | 內文只拆行，不拆字 |
| 列表／卡片／標籤 | 0.06s／項 | 最多 8 項有延遲，之後的一起出 |
| 2D 排列（點陣、星座節點、小行星） | 0.03s，`grid` ＋ `from: 'center'` 或 `from: 被點的那個` | |
| HUD 框線描線 | 每段 0.08s，從 IRIS 掃到的那一角開始 | |

### 5.4 捲動節奏

- **連續＋軟吸附**：相機跟著捲動連續飛；桌機在每一「站」（區域的停留點、每顆星球、每個航標不算）有軟吸附：停手 0.15s 後、離站 < 18% 視窗高才吸過去，時長 0.4–0.8s，`ease.move`。觸控裝置與 `low` tier **不吸附**。
- 每一區的捲動長度分三段：進場轉場（前 25–40%）→ 停留（內容進場、可互動）→ 離場（最後 10–15%，內容先退、轉場開始）。
- 內容的進場在抵達停留點時觸發一次、自己播完；往回捲離開再回來會重播（`toggleActions: 'play reverse play reverse'` 的效果，退場用 §5.5 的快退）。
- 捲很快（一次甩過好幾站）時：中間各站的進場直接跳到結束狀態，不排隊播。
- 一個畫面同時在動的「小模組」最多 2 種（research.md §3 的規則）。

### 5.5 進出場範本（每一區都用）

進場三拍，每拍跟上一拍重疊 40%：

1. **框**（`dur.fast`）：HUD 框線 DrawSVG 描出、玻璃底淡入（opacity 0→1、`backdrop-filter` 不做動畫）。
2. **字**（`dur.base`）：小標 ScrambleText → 大標 SplitText 逐字，從遮罩下方滑入（`yPercent: 110 → 0`）→ 內文逐行淡入上移 12px。
3. **主視覺**（`dur.slow`）：這一區的重點（卡片組、星座連線、數字 CountUp、素材）依 §5.3 stagger 出現。

退場：整塊一起（不 stagger、不逐字），`dur.fast`、`ease.exit`，opacity → 0 ＋朝捲動方向位移 24px。

MW-3 把這個範本做成一個 hook（`useEnterTimeline` 或同等的東西），區域只填「哪些元素屬於哪一拍」。

### 5.6 Anime.js → GSAP 對照

| animejs.com 的手法 | Anime.js v4 | 我們用的 GSAP |
|---|---|---|
| 時間軸、位置參數 | `createTimeline().add(…, '<')` | `gsap.timeline().to(…, '<')`、`'-=0.3'` |
| stagger（含 grid、from center） | `stagger(0.03, { grid, from: 'center' })` | `stagger: { each: 0.03, grid: 'auto', from: 'center' }` |
| 逐字文字 | `splitText()` | `SplitText.create(el, { type: 'chars,lines', mask: 'lines', autoSplit: true })` |
| SVG 描線 | `svg.createDrawable()` | `DrawSVGPlugin`：`drawSVG: '0% 100%'` |
| 形狀互換 | `svg.morphTo()` | `MorphSVGPlugin`：`morphSVG: '#target'` |
| 沿路徑移動 | `svg.createMotionPath()` | `MotionPathPlugin` |
| 捲動同步 | `onScroll({ sync: true })` | `ScrollTrigger`（`scrub`） |
| 彈簧 | `createSpring()` | `elastic.out` ／ `back.out` |
| 拖曳 | `createDraggable()` | `Draggable`（目前只有星圖可能用到；沒用到就不 import） |
| 亂碼解字 | （社群範例） | `ScrambleTextPlugin` |

### 5.7 小模組清單（放 `src/ui/`，MW-3 做基本款，區域票可以加新的）

| 模組 | 行為 | 用在 |
|---|---|---|
| `SplitReveal` | 大標逐字從遮罩滑入 | 每區大標、Hero 名字 |
| `ScrambleText` | 亂碼解成字 | HUD 小標、航段讀數、IRIS 台詞 |
| `HudFrame` | 切角框線描出，四角有刻度 | 所有面板 |
| `GlassPanel` | 玻璃底＋游標位置的邊框光暈（Spotlight） | 內容卡片 |
| `CountUp` | 數字滾到定值，進場觸發一次 | case study 數字、年資 |
| `MagneticButton` | 游標靠近被吸、離開彈回 | CTA、聯絡按鈕、星圖節點 |
| `TiltCard` | 跟游標 3D 傾斜＋反光 | 作品素材、archive 小卡 |
| `Marquee` | 無限橫向捲動 | 技術名稱帶 |
| `Reticle` | 準星游標，hover 可互動物件時收成鎖定框 | 全站桌機（觸控不啟用，系統游標保留給文字輸入） |
| `StarMap` | §4.7 的迷你導覽 | 全站 |
| `useSlidingLine` | 分頁底線滑到目前的分頁 | 關於我的分頁 |
| `ShinyText` | 一道光掃過文字 | Hero 名字、重點詞（一個畫面最多一處） |
| `ClickSpark` | 點擊處迸出幾道短線 | 點星球、點主要按鈕 |
| `DeviceFrame` | 程式畫的瀏覽器／桌面視窗／手機外框 | 作品素材 |

每個模組都要：吃 §6 的 token、`prefers-reduced-motion` 時直接顯示最終狀態、觸控裝置上 hover 類效果不啟用、有鍵盤 focus 樣式。

---

## 6. 設計 token

MW-3 寫成 `src/styles/tokens.css`（CSS 變數＋Tailwind v4 `@theme`），GSAP 用的時長／easing 另有一份 TS 常數。**區域程式碼不准寫死色碼與字體**。

### 6.1 色彩

| token | 值 | 用途 |
|---|---|---|
| `--c-void` | `#04050A` | 頁面底色（太空黑，帶一點藍） |
| `--c-deep` | `#0A0F1E` | 面板底、漸層的亮端 |
| `--c-panel` | `rgba(10, 15, 30, 0.55)` | 玻璃面板底 |
| `--c-line` | `rgba(140, 200, 255, 0.18)` | 框線、分隔線 |
| `--c-line-strong` | `rgba(140, 200, 255, 0.45)` | hover／focus 的框線 |
| `--c-text` | `#E8EEF7` | 主要文字（冷白） |
| `--c-text-dim` | `#9AA6BC` | 次要文字（在 `--c-void` 上對比 ≥ 7:1） |
| `--c-text-faint` | `#7886A0` | 裝飾性的讀數、刻度（不放必要資訊）。MW-8 從 `#5E6A80` 調亮：原值在底色上對比只有 3.7:1 |
| `--c-cyan` | `#3DE8FF` | **主強調**：連結、焦點、IRIS、主要按鈕 |
| `--c-magenta` | `#FF4FD8` | 副強調：少量點綴、hover 的第二色、漸層另一端 |
| `--c-amber` | `#FFB547` | 數字、尺寸標註、警示 |
| `--c-signal` | `#5CFFB0` | 成功狀態、訊號站 |
| `--c-accent` | 預設 `--c-cyan` | **區域強調色**：每區、每張作品卡自己帶；HUD 由引擎在進入每一區／每顆星球時設成 `voyage.ts` 的 accent |

規則：
- 一個畫面的顏色＝中性色＋青＋**一個**區域強調色。品紅與琥珀是調味，面積不超過 5%。
- 區域強調色主要用在 3D 的打光／星雲／星球，UI 上只給一個重點（大標的一個詞、目前項目的指示條、數字）。
- 內文一律 `--c-text`／`--c-text-dim`，不用彩色字。強調色字只用在 ≥ 18px 或粗體。
- 漸層只有兩種：`cyan → magenta`（Hero 名字的掃光、重點線條）與 `accent → transparent`（光暈）。

### 6.2 字體

| 用途 | 字體 | 備註 |
|---|---|---|
| 英文標題／數字大字 | **Space Grotesk**（500、700） | |
| 英文內文 | **Inter**（400、500、600） | 現有 |
| 中文（標題與內文） | **Noto Sans TC**（400、500、700） | 標題用 700＋字距 0.04em |
| HUD／讀數／標籤／程式感的字 | **JetBrains Mono**（400、500） | 全大寫＋字距 0.12em |

- 字體堆疊：標題 `'Space Grotesk', 'Noto Sans TC', system-ui, sans-serif`；內文 `'Inter', 'Noto Sans TC', system-ui, sans-serif`；HUD `'JetBrains Mono', 'Noto Sans TC', ui-monospace, monospace`。
- 載入：建議用 Fontsource 自架（`@fontsource-variable/space-grotesk`、`inter`、`jetbrains-mono`、`@fontsource/noto-sans-tc`，中文已依 unicode-range 切片，只下載用到的字）；`font-display: swap`；首屏只 preload Space Grotesk 700 與 Inter 400 的 latin 子集。Fontsource 的中文切片有問題就退回 Google Fonts 的 `<link>`（履歷 PDF 產生器本來就這樣用）。
- 字級（流動，`clamp`）：

| token | 大小 | 行高 | 用在 |
|---|---|---|---|
| `--t-hero` | `clamp(3.5rem, 11vw, 10rem)` | 0.92 | Hero 名字 |
| `--t-display` | `clamp(2.25rem, 5.5vw, 4.5rem)` | 1.05 | 每區大標 |
| `--t-title` | `clamp(1.5rem, 2.6vw, 2.25rem)` | 1.2 | 卡片標題、專案名 |
| `--t-lead` | `clamp(1.125rem, 1.5vw, 1.375rem)` | 1.55 | 引言、一句話定位 |
| `--t-body` | `1rem`（中文 1.0625rem） | 1.7（中文 1.85） | 內文 |
| `--t-small` | `0.875rem` | 1.5 | 說明、標籤 |
| `--t-hud` | `0.75rem` | 1.4 | HUD 讀數（等寬、全大寫） |

- 內文欄寬上限：中文 34 字、英文 62 字元。中英混排時英數前後不手動加空白，用 CSS `text-autospace`（不支援的瀏覽器就算了）。

### 6.3 間距與版面

- 間距基數 4px：`4 8 12 16 24 32 48 64 96 128`（對應 `--s-1 … --s-10`）。
- 版面邊界：桌機左右 `clamp(24px, 6vw, 96px)`；內容面板最大寬 560px（case study 內文 720px），靠左或靠右，**另一側留給 3D**。
- 斷點：`sm 640`、`md 900`（以下算手機／直式平板版面）、`lg 1200`、`xl 1600`。
- z-index 階層：canvas 0 → 區域內容 10 → HUD 20 → 頂列 30 → case study 40 → 準星游標 50。

### 6.4 面板、HUD、光暈

- **切角**：面板不用圓角，用切角（`clip-path` 削掉左上與右下各 14px；小元件 8px）。按鈕、標籤同理（6px）。只有頭像、圓形指示點用圓。
- **玻璃面板**：底 `--c-panel`＋`backdrop-filter: blur(16px) saturate(120%)`＋1px `--c-line` 框線（切角處用 SVG 畫框）。`mid` 以下的 tier 與 Firefox 手機把 blur 降到 8px，`low`／`static` 不用 blur、底色改成 0.85 不透明。
- **HUD 細節**（裝飾，`aria-hidden`）：框的四角有 L 形刻度、邊上有小編號（`04-A`）、面板頂部一行等寬小標 `// SECTOR 04 · WORKS`。密度要克制：每個面板最多 3 個裝飾元素。
- **光暈**三級：`--glow-1: 0 0 12px color-mix(in srgb, var(--c-accent) 35%, transparent)`（文字、小圖示）；`--glow-2: 0 0 32px …45%`（按鈕 hover、目前項目）；`--glow-3: 0 0 80px …30%`（主視覺背後的大光暈，用 radial-gradient 而不是 box-shadow）。
- **雜訊與掃描線**：全站一層很淡的顆粒（opacity 0.04），`high` 由後製做、其他用一張 128px 的 tile。不做全屏掃描線（傷閱讀）。
- **焦點樣式**：2px `--c-cyan` 外框＋2px 間隔，全站一致，不可拿掉。

---

## 7. 內容 schema

程式定義：**`src/content/schema.ts`**（型別＋檢查函式，欄位說明都寫在註解裡）。入口：`src/content/index.ts`。

| 檔案 | 內容 | 誰填 |
|---|---|---|
| `src/content/projects/<slug>.ts`＋`projects/index.ts` | 作品：slug、tier（featured／archive）、order、期間、角色、負責範圍、團隊、技術、數字、問題→做法→成果、亮點、連結、可公開程度、星球與強調色 | MW-5 |
| `src/content/media/<slug>.ts`＋`media/index.ts` | 素材清單：每個素材的路徑、尺寸、裝置框、alt、是不是 demo 資料；是否需要插圖與插圖說明 | MW-2 |
| `src/content/site.ts` | Hero、About、各區標題與一句話、聯絡文案、IRIS 台詞 | MW-5 |
| `src/data/resume.json` → `src/content/profile.ts` | 經歷、技能、核心價值、聯絡 | MW-5 改 JSON |
| `docs/redesign/projects/<slug>/facts.md` | 事實表（不是程式，給 MW-5 寫文案的依據） | MW-2 |

範例：`projects/cadasu-pro.ts`（featured 的格式）、`projects/game-platform-a.ts`（archive＋匿名的格式）、`media/cadasu-pro.ts`。都是 `status: 'draft'` 的佔位內容，MW-2／MW-5 直接改寫或刪掉。

重點規則（`npm run content:check` 會檢查）：
- **不編數字**。不確定的 `Metric.confirmed = false`，畫面不顯示（用 `confirmedMetrics()`），並列進 `docs/redesign/content-todo.md` 給使用者補。
- `disclosure`：`public`（名稱、連結、畫面都可）／`masked`（名稱可、畫面只能 demo 資料或插圖、不放連結）／`anonymous`（代稱、只用插圖、不放連結）。**博弈類不可以是 public**。
- 截圖與錄影一定要 `demoData: true`。素材路徑一定在 `/media/projects/<slug>/` 底下，檔案要真的存在。
- featured 必須有 `story`、`body`、`accent`；archive 只要 1–3 條 `highlights`。
- 上線前 MW-8 跑 `npm run content:check -- --strict`（draft、待確認、缺素材都算失敗）。

`facts.md` 的格式（MW-2）：

```markdown
# <專案名>（slug: <slug>）
- 一句話：
- 給誰用：
- 問題：
- 我的角色與負責範圍：
- 團隊規模：
- 時間：
- 技術棧：
- 架構重點：
- 規模數字：（每個數字後面寫出處；查不到寫「待確認」）
- 亮點功能：
- 素材清單：（對應 src/content/media/<slug>.ts 的 id）
- 需要插圖：是／否（要畫什麼）
- 可公開程度：public／masked／anonymous（理由）
- 建議 tier：featured／archive
```

---

## 8. 素材與 3D 資產規格

### 8.1 截圖

| 類型 | 擷取 | 輸出 | 上限 |
|---|---|---|---|
| 網頁／SaaS | 視窗 1440×900、DPR 2 | WebP 1920×1200（16:10），品質 82 | 180 KB |
| 桌面 app（Electron） | 視窗 1440×900、DPR 2（視窗內容，不含系統標題列） | WebP 1920×1200 | 180 KB |
| 手機 | 390×844、DPR 3 | WebP 780×1688 | 120 KB |

- **不要把裝置框、陰影、背景做進圖裡**。框由程式畫（`DeviceFrame`：`browser`／`desktop`／`phone`），這樣全站一致。圖就是純畫面、直角、滿版。
- 畫面內容：demo／假資料；沒有真實客戶名、email、金鑰、內部網址；介面語言用繁中（沒有就英文）；產品有深色主題就用深色；不要有游標、捲軸、開發者工具、瀏覽器外框。
- 每個專案挑**最能說故事的 3–6 張**，不是每頁都截。第一張當封面（`coverId`）。
- 取景：盡量讓重點在畫面中央 60%（卡片上會裁成 16:10 或 4:3）。

### 8.2 錄影

- 6–12 秒、可無縫循環（頭尾畫面接近）、一段只示範**一個**操作。
- 1600×1000（16:10）、30fps、無聲音、H.264 MP4（`-crf 26 -preset slow -movflags +faststart -pix_fmt yuv420p -an`），每支 ≤ 1.5 MB。
- 附 poster（第一格，WebP，同尺寸）。播放一律 `muted playsinline loop`，進視窗才載入與播放；reduced-motion 與 `low`／`static` 只顯示 poster。
- 每個專案最多 2 支。

### 8.3 路徑與命名

```
public/media/projects/<slug>/
  01-<id>.webp              截圖（id＝MediaItem.id，kebab-case）
  02-<id>.mp4               錄影
  02-<id>.poster.webp       錄影的 poster
  logo.svg                  （有且可公開才放）
```

每個專案資料夾 ≤ 4 MB。原始未壓縮檔不進 repo。

### 8.4 SVG／canvas 插圖（MW-6 畫；也是素材不足時的替代方案）

風格叫「**藍圖線稿**」，跟星球與 HUD 同一套語言：

- viewBox `0 0 1600 1000`，深色底透明（放在玻璃面板或 `--c-deep` 上）。
- **只有線**：主線 2px、次線 1px、`stroke-linecap: round`、`stroke-linejoin: round`。不用實心填色；需要面的地方用強調色 8% 透明度的淡填或 45° 斜線陰影。
- 顏色：主線＝該專案的強調色；次線與標籤＝`--c-text-dim`；尺寸標註與數字＝`--c-amber`；重點一處可用 `--c-magenta`。
- 元素語彙：40px 淡格線底、尺寸標註線（兩端短豎線＋等寬數字）、引線標籤、節點與連線、虛線表示資料流、等角 30° 的方塊表示系統元件。
- 文字：JetBrains Mono，在 SVG 裡是 `<text>`（可翻譯的字由元件依語言帶入，不寫死在路徑裡）。
- **為動畫而畫**：元素依出場順序分組，`<g data-step="1">`、`data-step="2"`…（1＝格線與外框、2＝主體輪廓、3＝細節、4＝標註與文字、5＝資料流／重點脈動）。進場用 DrawSVG 依 step 描出；資料流用 `stroke-dashoffset` 循環；狀態切換用 MorphSVG。
- 每個 featured 專案至少一張**主題插圖**（呼應產品：CADASU＝工程圖被掃描、尺寸逐一亮起；Ghost＝桌面上的半透明助手；全社區＝社區樓棟與住戶的訊息流；hypelink＝連結卡片與節點網路…照 facts 的插圖說明畫）與一張**架構圖**（有 `story.architecture` 才畫）。
- 做成 React 元件放 `src/illustrations/<slug>/`，不是靜態檔（要能吃語言與動畫進度）。需要大量粒子或連續變形的才用 canvas。

### 8.5 3D 資產（MW-4）

| 項目 | 規格 |
|---|---|
| 格式 | glTF 2.0 二進位（`.glb`）、**Meshopt 壓縮**（`EXT_meshopt_compression`；drei `useGLTF` 內建解碼器，不必另外放 Draco 的 wasm）。貼圖 WebP，≤ 1024²；能用頂點色或 shader 就不要貼圖 |
| 座標 | +Y 朝上、−Z 朝前（glTF 預設）、原點在物件中心、套用所有變換；IRIS 身長約 1 單位，天體半徑 1 單位 |
| 材質 | PBR metallic-roughness；發光件用 emissive（強度由程式調）；不烘焙光影（場景自己打光） |
| IRIS | `public/models/guide/iris.glb`，**≤ 350 KB**，≤ 15k 三角面。節點名稱必須有：`Body`、`LensRing`、`Lens`、`ThrusterL`、`ThrusterR`、`Antenna`。動畫 clip：`idle`、`cruise`、`boost`、`scan`、`dock`（名稱與 `voyage.ts` 的 `GUIDE` 一致；轉頭、看游標由程式做，不用 clip） |
| 星球 | **預設是程式化 shader**（球體＋自訂材質），放 `src/assets3d/bodies/<BodyId>.tsx`，props 是 `voyage.ts` 的 `BodyProps`；真的需要網格的（訊號站、發射平台、航標、小行星、環）才用 glb：`public/models/bodies/<BodyId>.glb`，每個 ≤ 250 KB |
| 小行星 | 3–5 種石塊網格，引擎用 instancing 複製；數量 `high` 400／`mid` 150／`low` 0（改用海報圖） |
| 海報圖 | **每個天體一張** `public/models/posters/<BodyId>.webp`：1024×1024、透明底、≤ 120 KB。`static`／`low` tier、手機的作品卡、OG 圖都用它 |
| 總量 | `public/models/` 全部 ≤ **2.5 MB**；單一檔 ≤ 350 KB |
| 原始檔 | 產生腳本放 `tools/blender/`（headless：`blender -b -P tools/blender/<name>.py`），`.blend` 不進 repo（腳本就是原始檔）。壓縮：`npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp` |
| 授權 | 用了外部素材要寫進 `docs/redesign/assets-credits.md`（CC0 優先） |

**資產介面**（MW-3 ↔ MW-4，兩邊同時開工所以先講死）：

```ts
// src/assets3d/index.ts — MW-4 建立並擁有
import type { ComponentType, LazyExoticComponent } from 'react'
import type { BodyId, BodyProps } from '../content'
export const bodies: Partial<Record<BodyId, LazyExoticComponent<ComponentType<BodyProps>>>> = { /* lazy(() => import('./bodies/planet-ghost')) … */ }
```

- 引擎（MW-3）用 `import.meta.glob('../assets3d/index.ts')` 取得這個模組：**檔案還不存在或某個 `BodyId` 沒有對應元件時，引擎畫自己的 placeholder**（強調色的線框球）。所以兩張票誰先 merge 都不會壞。
- IRIS：引擎用 `GUIDE.model` 的路徑載 glb；載不到就用 placeholder（幾個基本幾何體拼的探測器）。行為狀態機（§4.6）在引擎，MW-4 只負責模型與 clip。
- 引擎負責：天體的位置、縮放、出現時機、LOD／tier 傳遞、`proximity` 的更新。天體元件負責：長相、自己的自轉與 shader 動畫。天體元件不可以碰相機與捲動。

---

## 9. 降級與效能

### 9.1 四級 tier

| tier | 誰 | 3D | 後製 | DPR 上限 | 其他 |
|---|---|---|---|---|---|
| `high` | 桌機、獨顯或 Apple Silicon | 全部 | Bloom＋Noise＋Vignette＋曲速色差 | 2 | 準星游標、軟吸附 |
| `mid` | 一般筆電內顯、平板、高階手機 | 全部，粒子與小行星減量，shader 用簡化版 | 無（光暈改用 additive sprite） | 1.5 | 手機無吸附、無準星 |
| `low` | 低階手機（`deviceMemory ≤ 4` 或 `hardwareConcurrency ≤ 4`）、執行中掉幀被降級的 | 只有星空與目前這一站的天體（海報圖貼在面片上）、IRIS 簡化 | 無 | 1 | 轉場改淡出淡入 |
| `static` | `prefers-reduced-motion`、沒有 WebGL2、`Save-Data` | **不載 three** | — | — | CSS 星空＋海報圖；見 §9.3 |

- 偵測順序：先看 reduced-motion／WebGL2／Save-Data → 再看裝置（觸控、記憶體、核心數、`UNMASKED_RENDERER` 字串）→ 執行中用 drei `PerformanceMonitor`：連續掉到 45fps 以下降一級（只降不升，降級時不重載頁面）。
- 網址加 `?tier=high|mid|low|static` 可強制（debug 與驗收用）。`?debug=1` 開 debug 面板（各區進度、fps、目前 tier、draw calls）。

### 9.2 手機

- 版面：單欄。面板佔滿寬度、靠下半部；3D 的重點移到上半部。`md`（900px）以下套用。
- 捲動：原生慣性、不吸附；每區的捲動長度是桌機的 0.7 倍（MW-3 定案）。
- 互動：沒有 hover，全部改成點擊；可點區域 ≥ 44×44px；準星游標、磁吸、tilt 不啟用。
- 各區的手機版差異寫在 §4.2。case study 單欄。
- 高度用 `svh`／`dvh`，避免網址列伸縮時跳動；不在捲動中改變依賴視窗高度的版面。

### 9.3 `prefers-reduced-motion`

- 走 `static` tier：沒有相機飛行、沒有曲速、沒有視差、沒有自動播放的影片。
- 頁面就是一份正常的直向捲動頁：每區一屏左右、深色底、該區的天體海報圖當插圖。
- 允許的動態：opacity 淡入（≤ 0.2s）與顏色變化。SplitText、Scramble、CountUp、DrawSVG 全部直接顯示最終狀態。
- Lenis 關閉（用原生捲動）；錨點跳轉用瞬間定位。
- 使用者也可以在頂列手動切「減少動態」（存 localStorage），效果相同。

### 9.4 效能預算（MW-8 量測，超過要修或寫明原因）

| 項目 | 預算 |
|---|---|
| LCP（Hero 名字，文字） | 桌機 ≤ 1.8s；手機（4G、中階機）≤ 2.5s |
| CLS | ≤ 0.05 |
| INP | ≤ 200ms |
| 首屏 JS（gz） | ≤ **160 KB**（React＋GSAP core／ScrollTrigger／SplitText＋Lenis＋殼＋Hero） |
| 3D chunk（gz，延遲載入） | ≤ 280 KB（three＋R3F＋drei 用到的部分）；後製另計 ≤ 40 KB，只有 `high` 載 |
| 首屏 CSS（gz） | ≤ 20 KB |
| 字體（首屏實際下載） | ≤ 150 KB |
| 3D 資產 | 全部 ≤ 2.5 MB；到作品區之前只載 IRIS＋前兩區的天體（≤ 600 KB） |
| 作品素材 | 每專案 ≤ 4 MB；全部 lazy（進入該星球的前一站才預載封面；case study 打開才載其餘） |
| 幀率 | `high` 60fps；`mid` ≥ 50fps；`low` ≥ 30fps |
| 繪製 | draw calls ≤ 150、三角面 ≤ 350k（`high`）；`mid` 減半 |
| Lighthouse（手機） | Performance ≥ 80、Accessibility ≥ 95、SEO ≥ 95 |

做法上的硬規則：
- three 相關一律動態 import，Hero 的 DOM 不等它。3D 還沒好時背景是 CSS 星空（跟 3D 星空的底色一致，接上時不閃）。
- 分頁不可見時停掉 render loop（`frameloop` 切 `never`）；case study 打開時 3D 降到 `demand`。
- 不在捲動的每一幀 setState；不對 `backdrop-filter`、`filter`、`box-shadow` 做動畫；位移一律 transform。
- 圖片有 `width`／`height`、`loading="lazy"`、`decoding="async"`；影片 `preload="none"`。

### 9.5 無障礙與 SEO

- 7 個區域是 `<section aria-labelledby>`，各有一個 `<h2>`；Hero 的名字是唯一的 `<h1>`。內容全在 DOM，canvas `aria-hidden="true"`。
- 所有能用滑鼠做的事鍵盤都能做（§4.7）。小行星帶與星座有等價的清單檢視。
- 文字對比 ≥ 4.5:1（放在 3D 上面的字一定有玻璃底或文字陰影墊著）。
- 逐字拆開的標題：外層放 `aria-label` 原文、拆出來的字 `aria-hidden`（SplitText 的 `aria: 'auto'` 預設就會做）。
- 語言切換時更新 `<html lang>`（`zh-Hant`／`en`）。title、description、OG 由 MW-3 接上、MW-8 定稿。

---

## 10. 給各票的介面約定

以下名稱**必須**照用（細節由 MW-3 在 `docs/redesign/ENGINE.md` 寫清楚；若實作上非改不可，MW-3 在板上發 info）。

**區域模組**：每個區域一個資料夾 `src/sectors/<SectorId>/`，`index.tsx` 預設匯出：

```ts
interface SectorModule {
  id: SectorId
  /** DOM 內容。引擎把它包在 <section id={id}> 裡，高度依 voyage.ts 的 scrollVh */
  Dom: ComponentType
  /** 這一區專屬的 3D 佈景（選用）；static tier 不會掛 */
  Scene?: ComponentType
}
```

- MW-3 先為 7 個區域各建一個佔位的 `index.tsx`（顯示區域名稱與假內容），並在 `src/sectors/index.ts` 把它們排好。之後 **`src/sectors/index.ts` 只有 MW-3 能改**；MW-6／MW-7 只改自己那幾個資料夾裡面的東西——所以兩張票平行做不會撞檔。
- 區域自己的 UI 字放 `src/sectors/<id>/strings.ts`（`{ zh, en }`），不要加到 `src/i18n/translations/`。

**引擎提供給區域的東西**（從 `src/engine` 匯出）：

| 名稱 | 作用 |
|---|---|
| `useSectorProgress(id)` | 這一區的捲動進度 0–1（ref＋訂閱，不觸發 re-render）與是否為目前區域 |
| `useEnterTimeline(scope, build)` | §5.5 的進場範本；區域填三拍各有哪些元素 |
| `useTier()` | 目前的 tier |
| `motion` | §5 的時長、easing、stagger 常數 |
| `useBodyAnchor(bodyId)` | 天體在螢幕上的位置（給 HUD 引線、case study 展開的起點用） |
| `guide.focus(target)`／`guide.say(line)` | 叫 IRIS 看某個東西／說一句 |
| `voyage.goTo(id 或 slug)` | 跳站（星圖、按鈕用） |
| `useHashRoute()` | 深連結與 case study 的開關 |
| `scrollLock(on)` | case study 開啟時鎖主捲動 |

**內容**：只從 `src/content`（`index.ts`）import。

**3D 資產**：§8.5。

**驗收截圖**：`docs/redesign/screens/<SectorId>[-<slug>]-{desktop,mobile}.png`（MW-6／MW-7 用 Playwright 截）。

---

## 11. Moodboard／分鏡

https://hub-share.roy-a7c.workers.dev/s/m3G6gaOxzr67JF4tS660pQ/

每個星系一格關鍵畫面的草圖＋說明、作品星球六格、IRIS 設定、色彩與字體、動態節奏。原始檔在 `docs/redesign/moodboard/index.html`（單一 HTML，CSS 與 SVG 都在檔內）。草圖是方向，不是成品的精確版面。

---

## 12. 替使用者做的決定（可推翻）

| 決定 | 為什麼 | 想改的話 |
|---|---|---|
| 導引模型是**探測器 IRIS**，不是飛船或太空人 | 剛體零件、不用骨架蒙皮，Blender 程式建模做得好看的機率最高；鏡頭的虹膜環承接舊站概念，也讓它有表情 | 換造型只影響 MW-4 與 §4.6 |
| 不裝 Anime.js，用 GSAP 做出同樣的語言 | 一套引擎才有一套節奏；GSAP 外掛已全部免費 | — |
| Case study 是**覆蓋層**，不排進主捲動 | 主航程不會被長文拖到失去節奏；每個專案想寫多長都可以 | 改成內嵌會讓作品區變很長 |
| 博弈類與舊案在小行星帶，博弈類匿名、不放連結與截圖 | 票上的要求＋避免爭議 | 逐案改 `disclosure` |
| Featured 暫定 6 顆：CADASU Pro、CADASU v2、Ghost（含 agar）、全社區、上流物業、hypelink | 照票上的名單；CADASU 兩代分兩顆是因為資訊最多 | MW-2／MW-5 依事實調整，§4.4 |
| 星球的造型與顏色是照產品名稱與類型推想的 | 我沒有看到這些產品的實際畫面 | MW-4 依 facts 調整造型 |
| 繁中與英文並行，預設語言沿用舊站（英文，記住使用者的選擇） | 不改既有行為 | MW-3 可改成依瀏覽器語言 |
| 站名維持 `ROY.DEV` | 沿用 | — |
| React 18 → 19 | R3F v9 需要 | 留在 18 就要用 R3F v8 |
