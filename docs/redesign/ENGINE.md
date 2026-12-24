# 引擎手冊（MW-3）

> 給 MW-4、MW-6、MW-7、MW-8 看：怎麼在引擎骨架上掛內容。設計規則在 [DESIGN.md](./DESIGN.md)，誰能改哪些檔在 [OWNERSHIP.md](./OWNERSHIP.md)。
> 這份寫的是**已經做出來、可以用的東西**；跟 DESIGN.md §10 的差異列在最後一節。

## 1. 跑起來

```bash
npm ci
npm run dev                 # http://localhost:5173
npm run lint && npm run build && npm test && npm run content:check
```

| 網址參數 | 作用 |
|---|---|
| `?debug=1` | 開 debug 面板：每區進度、航程位置、目前的站、tier、fps／draw calls、IRIS 狀態；可切 tier、跳站。console 多了 `__voyage`、`__guide`、`__tier` |
| `?tier=high\|mid\|low\|static` | 強制分級（鎖住，不自動降級） |
| `#origin`、`#works`、`#works/<slug>` | 深連結；最後一種直接開 case study |

鍵盤：`↓`／`PageDown`／`Space` 下一站、`↑`／`PageUp` 上一站、`1`–`7` 跳區、`Home`／`End`、`Enter` 開目前星球的 case study、`Esc` 關。

## 2. 架構

```
src/
  engine/            引擎（MW-3）。對外只有 index.ts
    voyage.ts        捲動（Lenis）→ 航程位置 s → 區域／站／曲速；跳站、軟吸附、鎖捲動
    layout.ts        每區高度 → 範圍、釘住範圍、站（純函式，有測試）
    galaxy.ts        天體的世界座標、相機路徑（純函式，有測試）
    hooks.ts         useSectorProgress／useEnterTimeline／useStation／useBodyAnchor
    tier.ts          四級 tier 偵測與降級
    guide.ts         IRIS 的狀態與 focus／say
    hashRoute.ts     深連結、case study 開關
    motion.ts        時長／easing／stagger 常數
    gsap.ts          GSAP 與外掛的唯一註冊處
    VoyageRoot.tsx   <Voyage>：把區域排成 <section>，掛上以上全部
    DebugPanel.tsx   ?debug=1
    scene/           3D 層（lazy chunk；three／R3F 只能在這裡 import）
  ui/                共用小模組（§6）
  styles/            tokens.css（設計 token）、base.css、engine.css、ui.css
  sectors/<id>/      七個區域（MW-6／MW-7）；index.ts 是註冊表（只有 MW-3 改）
  i18n/              全站 UI 字
```

三層（DESIGN.md §3.1）：`<main>` 裡 7 個 `<section>`（內容、SEO、無障礙）→ fixed 的 HUD（`src/ui/Hud.tsx`）→ fixed 的 `<canvas>`（最底層、`aria-hidden`、可以整層不存在）。

### 2.1 捲動模型

單位是 **vh**。航程位置 `s = scrollY ÷ (視窗高 ÷ 100)`，桌機 0 … 1880（MW-12：作品區 6 → 8 顆，works 之後各 +200；MW-30：8 → 9 顆，再 +100）。

```
<section id="origin" 高 200svh>          ← 高度＝voyage.ts 的 scrollVh（手機 ×0.7，至少 100；trail 手機不縮，見 layout.ts 的 MOBILE_FULL_LENGTH）
  <div class="sector-stage" sticky 100svh>   ← 舞台：釘在畫面上，你的 Dom 畫在這裡
```

- **釘住範圍**＝`[top, top + 高 − 100]`：舞台停在畫面上的那段。
- **區域範圍**（`useSectorProgress` 的 0–1）以畫面中線切：相鄰兩區各分一半的換場。
- **站（station）**＝停留點。每區一個（key＝區域 id），作品區每顆星球一個（key＝`BodyId`）。站有「在場範圍」（釘住範圍前後各多 20vh；星球是那 100vh 的 35%–92%）：`s` 在裡面，這一站的內容是進場狀態；兩站之間是換場（`station === null`）。
- 桌機、high／mid：停手 150ms 後離站 < 18vh 會軟吸附。觸控、low、static 不吸附。
- static tier：不開 Lenis，`<section>` 高度由內容決定（一般直向頁面），同一套 API 照常運作。

桌機的數字（`buildLayout()`）：

| 區域 | top | 高 | 區域範圍 | 釘住範圍 | 站 |
|---|---|---|---|---|---|
| launch | 0 | 100 | 0–50 | 0–0 | 0 |
| origin | 100 | 200 | 50–250 | 100–200 | 100 |
| trail | 300 | 240 | 250–490 | 300–440 | 300 |
| constellation | 540 | 160 | 490–650 | 540–600 | 540 |
| works | 700 | 980 | 650–1630 | 700–1580 | 曲速 650–730；星球 k：飛近 730+100k，站 785+100k |
| belt | 1680 | 180 | 1630–1810 | 1680–1760 | 1680 |
| signal | 1860 | 120 | 1810–1880 | 1860–1880 | 1860 |

### 2.2 空間配置與相機

座標：+Y 上、航線沿 −Z。天體位置在 `src/engine/galaxy.ts` 的 `BODY_ANCHORS`（`pos`、`radius`、`side`），航標 7 顆在 `BEACONS`。

| 天體 | 位置 | 半徑 | 在畫面哪側 |
|---|---|---|---|
| launchpad | (0, −2.4, 0) | 3.2 | — |
| homeworld | (8, 0, −40) | 6 | 右 |
| beacon ×7 | z −75 … −141，左右擺動 | 0.6 | — |
| nebula | (0, 3, −190) | 16 | 中 |
| planet-cadasu-pro | (7, 0, −340) | 4.2 | 右 |
| planet-cadasu-saas（MW-31 起自己一站） | (−5, 2, −366) | 1.9 | 左 |
| planet-ghost | (−8, 1, −395) | 3.6 | 左 |
| planet-ceg-community | (8, −0.5, −445) | 3.6 | 右 |
| planet-shangliu | (−8, 0.5, −495) | 3.2 | 左 |
| planet-laushu | (8, −0.5, −545) | 3.4 | 右 |
| planet-virsody | (−8, 1, −595) | 3.2 | 左 |
| planet-hypelink | (7.5, 1, −645) | 2.8 | 右 |
| planet-window-seat | (−8, 0.5, −695) | 3 | 左 |
| asteroid-belt | (0, −1, −762) | 14 | 中 |
| signal-station | (2.6, 0, −840) | 2.2 | 右 |

相機：`buildCameraKeys(layout, portrait)` 依版面把每個停留姿勢排到航程上，`sampleCamera(keys, s)` 用 Catmull-Rom 取樣（停留點速度歸零、航標等速通過、星球之間側傾 8°）。停留姿勢由 `stationPose()` 算：橫式天體在 `side` 那側、**內容面板放另一側**；直式（寬高比 < 0.8）天體在上半部、面板在下半部。航跡（trail）的姿勢在 `trailPose(i, portrait)`：橫式相機在航標同一側；直式（MW-13）相機拉高俯視、沿航跡往前飛，目前的航標落在畫面上方約 1/4（參數 `TRAIL_PORTRAIT`，要跟 `trail.css` 的 `--trail-drawer-top` 一起調，`galaxy.test.ts` 會檢查航標落在抽屜上方）。曲速＝作品區開頭 80vh：FOV 50→85→50、星線、（high）色差與 Bloom。

要調位置：改 `BODY_ANCHORS`；個別天體要特寫角度給 `pose`。`npm test` 會檢查路徑連續、每站都對得到。

## 3. 新增／實作一個區域

七個區域的資料夾與註冊都排好了（`src/sectors/index.ts`，**不要改**）。你只改 `src/sectors/<id>/` 裡面：

```tsx
// src/sectors/origin/index.tsx
import { lazy } from 'react'
import type { SectorModule } from '../../engine'

function Dom() { /* 語意 HTML。畫在 100svh 的 sticky 舞台裡 */ }

const sector: SectorModule = {
  id: 'origin',
  Dom,
  Scene: lazy(() => import('./Scene')),   // 選用：這一區專屬的 3D 佈景
}
export default sector
```

規則：

1. **`Dom` 不可以依賴 3D 才看得到內容**。static tier 沒有 canvas；`useBodyAnchor` 會是 null。
2. **3D 的 import（`three`、`@react-three/*`）只能放在 `src/sectors/<id>/Scene.tsx` 或 `scene/` 資料夾**，而且 `Scene` 一定用 `lazy()`。寫在別處 ESLint 會擋（會把 three 拉進首屏，預算 160KB gz，現在 155KB）。
3. 每一區要有一個標題掛 `id={sectorTitleId(id)}`（`<h2>`；launch 是全站唯一的 `<h1>`）——`<section aria-labelledby>` 指向它。用 `SectorIntro` 的話已經處理好。
4. 區域自己的 UI 字放 `strings.ts`（`{ zh, en }`）；內容只從 `src/content` import；色碼、字體、時長用 token（§5）。
5. 版面：`.sector-layout.sector-layout--left|right` 把面板放一側（最大寬 560px），另一側留給 3D；手機自動變成滿寬靠下。面板放哪側看 `BODY_ANCHORS[body].side`（天體在右 → 面板在左）。
6. 會被 SplitText 拆開的元素（`useEnterTimeline` 的 `title`、`SplitReveal`）**加 `key={language}`**，並把 `language` 放進 `deps`：換語言時要整個重掛，否則 React 會更新到被換掉的節點。
7. static tier 的作品區等長內容：元素加 `data-station="<key>"`，`voyage.goTo()` 會捲到它。

區域的 `Scene`（在 `<Canvas>` 裡）：世界座標直接用 `BODY_ANCHORS`／`BEACONS`；可以用 `useFrame`、`onClick`／`onPointerOver`（canvas 在內容底下，事件從 `#root` 收，所以**滑鼠在 DOM 面板上時 3D 物件也會收到事件**，需要時自己擋）。引擎只掛目前這一區與前後各一區的 Scene。React context（i18n、`useSectorId`）在 Scene 裡可用。不要碰相機與捲動。

## 4. 引擎 API（`import { … } from '../../engine'`）

| 名稱 | 作用 |
|---|---|
| `useSectorProgress(id, onChange?)` → `{ progress, active }` | `progress.current` 是這一區 0–1 的進度，每幀更新、**不 re-render**；`onChange(p)` 每幀（有變）呼叫，拿來直接改 DOM 或 `tl.progress(p)`。`active`＝是不是目前區域 |
| `useEnterTimeline(scope, build, { station?, deps? })` → `present` | §5.5 的進場三拍＋快退，跟著站自動播／退。見下 |
| `useStation()` | 目前在場的站（`{ key, sectorId, bodyId, … }`）或 null；變了才 re-render |
| `useStationPresent(key)` | 某一站在不在場 |
| `useSectorId()` | 目前元件所在的區域 id |
| `useTier()`／`useReducedMotion()`／`isTouch()` | 分級；static＝直接顯示最終狀態；觸控不做 hover 效果 |
| `motion`、`charStagger(n)`、`itemStagger(i)` | 時長、easing、stagger 常數 |
| `useBodyAnchor(bodyId \| 'guide', onChange?)` | 天體在螢幕上的 `{ x, y, r, visible }`（ref，每幀更新；沒有 3D 時 null） |
| `guide.focus(target)`／`guide.say(line)` | 叫 IRIS 看某個天體（`BodyId`）或世界座標（`[x,y,z]`），`null` 取消／說一句（字串或 `Localized`，3 秒） |
| `voyage.goTo(target, { immediate? })` | 跳站：區域 id、`BodyId` 或專案 slug。`voyage.next()`／`prev()` |
| `voyage.state` | 每幀的值：`s`、`progress`、`velocity`、`sectorId`、`station`、`warp`、`locked`、`layout` … 在自己的 ticker／`useFrame` 讀，不要放進 state |
| `voyage.onFrame／onSector／onStation／onLayout／onLock(cb)` | 訂閱，回傳取消函式 |
| `useHashRoute()` → `{ caseSlug, openCase, closeCase }` | case study 的開關（`#works/<slug>`，`pushState`，上一頁可關） |
| `scrollLock(on)` | 鎖／解鎖主捲動（`CaseOverlay` 已經會呼叫） |
| `BODY_ANCHORS`、`BEACONS`、`FAR_STAR`、`bodyAccent(id, fallback)`、`bodySlug(id)` | 空間配置與顏色 |
| `gsap`、`SplitText`、`useGSAP`、`SCRAMBLE_CHARS` | GSAP 一律從引擎拿（已註冊 SplitText、ScrambleText、DrawSVG）。MorphSVG／MotionPath／Flip／Draggable／ScrollTrigger 用到的元件自己 import＋`registerPlugin`，並放在 lazy 的元件裡（MW-17：ScrollTrigger 不在首屏；要用的話自己在 lazy 元件裡接 Lenis 的 scroll）|

站內連結直接寫 `<a href="#origin">`、`<a href="#works/cadasu-pro">`，引擎會攔下來變成飛過去／開 case study。

### 進場範本

```tsx
const scope = useRef<HTMLDivElement>(null)
const { language } = useLanguage()
useEnterTimeline(scope, ({ frame, text, visual, tl }) => {
  frame('.js-frame')                                             // 拍 1：框與玻璃底（.hud-line 用 DrawSVG 描出）
  text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })  // 拍 2：小標 Scramble、大標逐字、內文逐塊
  visual('.js-card')                                             // 拍 3：主視覺，依序 stagger
  // 要自己加：tl.from(…, 'visual')；label 有 'frame'／'text'／'visual'
}, { deps: [language] })                                         // 作品星球：{ station: bodyId, deps: [language] }
```

- 選擇器的範圍限在 `scope` 裡。`GlassPanel` 自己帶 `.js-frame`、它的 `label` 帶 `.js-kicker`。
- 到站播一次；離站整塊快退（`dur.fast`、朝捲動方向移 24px）並重置；再回來重播。一次甩過好幾站或跳站中：直接跳到結束狀態。
- static tier：全部直接是最終狀態、不退場。
- MW-17：`build` 在**第一次到站**才跑（一開始不在場的區域不在首屏建 timeline）；`build` 只能拿來排 tween，不要在裡面做「掛上就要生效」的事。
- 內文目前是「逐塊」淡入（每個 `.js-body` 元素一塊），不是 SplitText 逐行；要逐行的區域自己在 `tl` 上加。

捲動同步（scrub）的動畫：`useSectorProgress(id, (p) => tl.progress(p))`（MW-17 起 ScrollTrigger 不在首屏，優先用這個）。

## 5. Token

`src/styles/tokens.css`：CSS 變數（`--c-void`、`--c-cyan`、`--c-accent`、`--t-display`、`--s-1…10`、`--gutter`、`--cut`、`--glow-1…3`、`--z-*`）＋ Tailwind v4 `@theme`，所以可以寫 `bg-deep`、`text-dim`、`text-faint`、`text-accent`、`text-cyan`、`font-display`、`font-hud`、`text-hero／display／title／lead／small／hud`、斷點 `md:`（900px）。

- `--c-accent`：每一區、每張作品卡自己帶固定值；HUD（`<main>` 以外的元素）由引擎在換區／換星球時設。不寫在 `<html>`，否則每次換站整頁都要重算樣式（MW-31）。值是 `voyage.ts` 的 accent（星球用專案的 `accent`，沒有專案時用 `BODY_ANCHORS` 裡的備用色）。
- `<html data-tier="…">`：`mid` 的 blur 8px；`low`／`static` 沒有 blur、面板底 0.85 不透明。
- `<html class="is-flat">`＝static tier；`is-locked`＝case study 開著。
- 字體：Space Grotesk／Inter／JetBrains Mono（Fontsource 可變字體，首屏）；Noto Sans TC 400／700 延後載（`src/styles/fonts-cjk.ts`）。

## 6. 共用小模組（`import { … } from '../../ui'`）

| 模組 | 用法 |
|---|---|
| `SectorIntro` | 一區的標題面板（小標→大標→引言→children），已接好進場三拍。`side`、`hero`、`title`、`lead` |
| `GlassPanel` | 玻璃底＋切角＋游標光暈；`frame`（預設有 HudFrame）、`label`、`code`、`size` |
| `HudFrame` | 切角框線＋角落刻度，放進 `position: relative` 的容器 |
| `SplitReveal` | 大標逐字從遮罩滑入；`play` 控制 |
| `ScrambleText` | 亂碼解成字；`text` 變了會重播 |
| `CountUp` | 數字滾到定值；`value`、`prefix`、`suffix`、`decimals`、`play` |
| `MagneticButton` | 磁吸按鈕（有 `href` 就是 `<a>`）；`variant: 'primary' \| 'ghost'` |
| `TiltCard`、`ClickSpark`、`ShinyText`、`Marquee` | 3D 傾斜卡片／點擊火花／掃光文字／無限橫向捲動 |
| `DeviceFrame` | 程式畫的 `browser`／`desktop`／`phone` 外框，裡面放截圖或影片 |
| `BodyPoster` | 天體海報圖（沒有檔就不顯示） |
| `CaseOverlay` | case study 覆蓋層的殼：`<CaseOverlay>{(slug) => <內容 />}</CaseOverlay>`。鎖捲動、Esc、焦點、從星球位置展開都做好了 |
| `StarMap`、`Reticle`、`Hud` | 全站 HUD，已經掛在 App，區域不用管 |

都遵守：static tier 直接顯示最終狀態、觸控不做 hover、每幀的值不進 React state。要新模組：在 `src/ui/` **新增**檔案並在 `index.ts` 加一行（不改既有檔，OWNERSHIP.md §2）。

## 7. 3D 資產介面（MW-4）

**天體**：建 `src/assets3d/index.ts`：

```ts
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { BodyId, BodyProps } from '../content'
export const bodies: Partial<Record<BodyId, LazyExoticComponent<ComponentType<BodyProps>>>> = {
  'planet-ghost': lazy(() => import('./bodies/planet-ghost')),
}
```

- 引擎用 `import.meta.glob('../../assets3d/index.ts')` 找這個檔：**檔不存在、某個 id 沒有、元件丟錯或還在載**，都畫引擎的 placeholder（強調色線框球；launchpad／beacon／signal-station／asteroid-belt 各有簡單造型）。
- 元件以**原點為中心、半徑 1 單位**繪製；位置與縮放由引擎包在外層（`BODY_ANCHORS` 的 `pos`、`radius`）。props：`tier`（`high`／`mid`／`low`）、`accent`、`proximity`（`{ current: 0…1 }`，每幀更新，用 ref 讀）、`focused`。
- `beacon` 的元件會被掛 7 次（7 個航標）；`asteroid-belt` 的元件掛 1 次、外層縮放 14——在半徑 1 的範圍內自己做 instancing（引擎的 placeholder 是 x±1.7、y±0.25、z±1.1 的帶狀，high 400／mid 150 顆）。`nebula` 沒有 placeholder（霧由引擎的 sprite 畫）。
- **low tier 不掛元件**：改用海報圖 `/models/posters/<BodyId>.webp` 貼在面向相機的面片上（圖不存在就用低面數 placeholder）。static tier 同一張圖當 DOM 插圖。
- 元件不可以碰相機與捲動；自轉、shader 動畫自己做。

**IRIS**：`public/models/guide/iris.glb`（`GUIDE.model`），Meshopt 壓縮（引擎用 drei `useGLTF(path, false, true)`）。檔案存在就自動載入，載不到退回 placeholder。

- 身長約 1 單位、**−Z 朝前**、+Y 上；引擎外層縮放 0.44（直式 0.3）。
- clip 名稱：`idle`／`cruise`／`boost`／`scan`／`dock`（依模式 0.4 秒交叉淡入；sleep＝0.4 倍速的 idle）。缺哪個 clip 就不播那個。
- 節點名稱（引擎用 `getObjectByName` 直接操作）：`Body`（必須有，用來確認模型載好）、`LensRing`（引擎每幀轉它的 `rotation.z`，轉速＝情緒）、`Lens`（跟 LensRing 的 emissive 一起調亮度；靠港變 `#5CFFB0`）、`ThrusterL`／`ThrusterR`（emissive 強度跟捲動速度）、`Antenna`。這些節點要是 **Mesh、材質是 MeshStandardMaterial 且各自獨立**（共用材質會一起變色）。
- 位置、朝向（看前進方向／看這一站的天體／看訪客）、上下浮動、曲速時拉長，都是程式做的，clip 裡不要有根節點的位移。

## 8. 降級與效能

| tier | 3D | 其他 |
|---|---|---|
| `high` | 全部＋後製（Bloom、Noise、Vignette、曲速色差，另一個 lazy chunk）；DPR ≤ 2；星 7000 | 準星游標、軟吸附 |
| `mid` | 全部，無後製；DPR ≤ 1.5；星 3500、小行星 150 | 軟吸附（非觸控） |
| `low` | 星空 1400＋附近的天體（海報圖）、無曲速星線、IRIS 只有 idle／cruise；DPR 1；無 MSAA | 不吸附、面板不 blur |
| `static` | **不載 three**（實測只載主 chunk） | CSS 星空、原生捲動、內容全部直接顯示 |

- 偵測（`decideTier`，有測試）：`?tier=` → reduced-motion／無 WebGL2／Save-Data／手動「減少動態」→ static；軟體繪製 → low；觸控最高 mid（記憶體 ≤4GB 或 ≤4 核 → low）；桌機獨顯或 Apple Silicon → high，其餘 mid。
- 執行中：連續 3 個 2 秒視窗 < 45fps 降一級（只降不升，`?tier=` 鎖住時不動）。
- 分頁不可見 `frameloop='never'`；case study 開著 `'demand'`。
- 目前的大小（gz，MW-8 量）：入口 chunk 155KB（預算 160）、其餘六區 DOM 14KB＋作品摘要 11KB（緊接著非同步載）、3D chunk 249KB（預算 280）、後製 41KB、glb 載入器 21KB、case study 55KB（打開才載）、首屏 CSS 14KB；中文字體 CSS 110KB（延後載）。
- 入口 chunk 只帶引擎、HUD 與 launch 區：其餘六區在 `src/sectors/rest.ts`；作品內容分 `content/index`（`PLANETS`）／`catalog`（摘要）／`full`（全文）三層，入口不可以 import 後兩個。
- 天體元件飛到看得見的距離（`CULL`）才掛，掛了就留著：開場只編譯前兩區的 shader。
- 寫區域時：每幀的值不進 React state；不對 `backdrop-filter`／`filter`／`box-shadow` 做動畫；一個畫面同時在動的小模組最多 2 種；入口 chunk 只剩約 5KB 的空間——大的東西（插圖、case study 內容、額外的 GSAP 外掛）請 `lazy()`。

## 9. 跟 DESIGN.md §10 的差異

| DESIGN.md | 實際 | 原因 |
|---|---|---|
| `useSectorProgress(id)` | 多了第二個參數 `onChange`，回傳 `{ progress, active }` | 「ref＋訂閱」的具體形狀 |
| `useEnterTimeline(scope, build)` | `build` 拿到 `{ frame, text, visual, tl }`；第三個參數 `{ station, deps }` | 作品星球要指定站；換語言要重建 |
| `SectorModule.Scene` | 必須是 `lazy()` | 不然 three 進首屏 |
| 相機用 `CatmullRomCurve3` | 自己的 Catmull-Rom（`math.ts`） | 路徑計算不依賴 three，可以單元測試 |
| 執行中降級用 drei `PerformanceMonitor` | 自己數 fps | 少載一塊 drei |
| 進站「軟吸附」每顆星球、每個區域 | 同；航標不吸附 | 照 §5.4 |
| 手機捲動長度 0.7 倍 | 0.7 倍、每區至少 100vh；trail 不縮（240vh） | 舞台本身就 100svh；8 顆航標縮成 0.7 倍每顆只剩 8vh（MW-13） |
| low tier：轉場改淡出淡入 | 目前只是拿掉曲速星線（FOV 變化還在） | 後續（MW-8） |
| Noto Sans TC 400／500／700 | 只載 400／700 | 三個字重的切片 CSS 要 164KB gz |
| 頂列捲動時縮成細條、IRIS 的 point／look（看游標）／尾跡／掃描光錐 | 頂列只縮 padding；IRIS 有 idle／cruise／boost／scan／dock／sleep 與 `guide.focus`，沒有尾跡、光錐、看游標、點它開星圖 | 骨架先求動起來；MW-4 的正式模型進來後由 MW-8 收 |
| （MW-14 補上）IRIS 尾跡／掃描光錐／看游標 | `scene/GuideFx.tsx`（lazy chunk；high：尾跡＋光錐，mid：少量尾跡，low 不載）、`scene/Guide.tsx` 的 look（桌機 idle 時頭偏向游標）。還沒做：點 IRIS 開星圖、HUD 框線從光錐碰到的那一角開始描、頂列縮成細條 | 見 `docs/features/MW-14_visual-extras/handoff.md` |

## MW-31 補充：背景、曲速、光效、讓位規則

- `scene/Sky.tsx`：星雲背景載入後分 16 幀烤成一張貼圖，之後每幀只取樣一次。`scene/Starfield.tsx` 只剩星星。
- `scene/Warp.tsx`：曲速（光帶、隧道、出曲速的光環），進度讀 `warpProgressAt(layout, s)`，往回捲會倒著播；low 不畫。
- `assets3d/lib/softRing.ts`：要畫往外擴的能量環用這個，不要用實心的 `ringGeometry`。
- `sectors/trail/scene/energyLine.ts`：航跡線，粗細在螢幕上限制在 5–11px（半寬、含光暈）。
- `Bodies.tsx` 的 `REVEAL`：作品星球與小行星帶在 58–100 單位之間長出來，畫面上最多看到下一顆。
- `<html data-panel-side="left|right">`（不可以叫 data-panel：那是「指標在面板上」的選擇器）（`ui/Hud.tsx`）：目前這一站的面板在哪一側。HUD 上會壓到面板的東西照它讓位。
- `EffectComposer` 不要開 `multisampling`：實測飛到作品區後整個 3D 畫面會變黑（原因沒查到底），抗鋸齒用 SMAA。

### 人造物與 UI 小特效（MW-31 追加）

- 人造物（船、站、平台、航標、IRIS）用 `src/assets3d/lib/hull.ts` 的共用船殼：接縫、板差、環境反射。新的居民在 `lifeMaterial({ hull: 節點名 })` 開；生物與 low 不套。
- UI 特效只在互動或到站時出現一次，減少動態時停在最終狀態：`HudFrame` 的 `.hud-frame__glint`（到站由 `useEnterTimeline` 的 frame 拍播）、`MagneticButton` 的邊框掃光（hover／focus-visible 都有）、`MetricValue` 的細線、`StarMap` 的尾光（`src/ui/tail.ts`）、`useSlidingLine`（分頁底線）。
- 跳站（`voyage.goTo`）時，目的地那一站照樣播進場，沿途的站直接到結束狀態（`voyage.state.jumpTo`）。
- `SCRAMBLE_CHARS` 不要放 `<`、`>`、`&`：外掛會把 HTML 實體拆開，畫面上出現「LT;&」。

### 居民的行為（MW-31 第二次追加）

- 新的船路徑一律過 `src/life/scene/clear.ts` 的 `steerClear()`（推離實心天體，連續、有測試）；天體改大小或位置不用改它。
- 發射平台的車道在 `pad.ts`、訊號站的進出港在 `berth.ts`（`SIGNAL_YAW` 固定站體朝向，模型與泊位共用）。兩個都是純函式，`clear.test.ts` 驗距離。
- 技能、小行星帶、訊號站三站不放中景的船、水母群、螢游群：主角是內容。要加居民先想「牠在這一站做什麼事」。
