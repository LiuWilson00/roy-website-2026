# tools/blender — 3D 資產產生腳本（MW-4）

規格：`docs/redesign/DESIGN.md` §8.5、`docs/redesign/ENGINE.md` §7。`.blend` 不進 repo，**這些腳本就是原始檔**。

```bash
bash tools/blender/build.sh            # Blender headless 產 glb → Meshopt 壓縮 → public/models/，最後跑 check
bash tools/blender/build.sh iris       # 只做 IRIS
bash tools/blender/build.sh bodies     # 只做網格天體
bash tools/blender/build.sh life       # 只做生態資產（MW-20）：ships／creatures／locals／iris-parts → public/models/life/，並更新 src/assets3d/life/manifest.ts
node tools/blender/life/cards.mjs [kind…]      # 收集冊圖 public/models/life/cards/<kind>.webp ×19（256²、透明底、≤10KB）
node tools/blender/life/cards.mjs --shots <資料夾>   # 驗收用截圖：每個節點／clip／LOD／instancing／IRIS 掛零件
node tools/blender/check.mjs           # 檢查大小上限、IRIS 節點／clip／獨立材質、Meshopt、海報圖
cd tools/capture && npm install        # （一次）海報與冒煙腳本借用 MW-2 的 playwright
node tools/blender/posters/render.mjs [id…]    # 海報圖 public/models/posters/<BodyId>.webp（1024²、透明底）
node tools/blender/posters/smoke.mjs [輸出資料夾] [tier]   # 在真正的引擎場景逐站截圖，console 有錯就 exit 1
```

需要：Blender 5.x（`/opt/homebrew/bin/blender`，換路徑用 `BLENDER=…`）、node（`npx @gltf-transform/cli@4`，不進 package.json）、`cwebp`。

| 檔 | 產出 |
|---|---|
| `common.py` | 共用：bmesh 基本形、材質、動畫 clip（每個 clip 一條同名 NLA 軌）、匯出 |
| `iris.py` | `public/models/guide/iris.glb`：導引探測器，clip `idle`／`cruise`／`boost`／`scan`／`dock` |
| `bodies.py` | `public/models/bodies/{launchpad,beacon,signal-station,asteroids}.glb` |
| `life/kit.py` | 生態資產的共用積木：`Model`（根節點＋Rig＋樞紐，同一個樞紐底下的幾何自動合併）、`paint`／`mark`（頂點色）、`Anim` |
| `life/ships.py`／`creatures.py`／`locals.py` | `public/models/life/{ships,creatures,locals}.glb`：16 種居民＋6 個 `_LOD1`，clip 名稱 `<Node>.<clip>` |
| `life/parts.py` | `public/models/life/iris-parts.glb`：12 個 IRIS 零件（18 個節點），以掛點的 local 原點建模 |
| `life/cards.mjs` | 收集冊圖與驗收截圖（Playwright 開 `src/assets3d/dev/posters.html?life=…`） |
| `build.sh` | 產生＋壓縮（`resample` → `weld` → `meshopt`；**不 join、不 dedup**） |
| `check.mjs` | 規格檢查（不用任何套件，直接讀 glb 的 JSON） |

## 改模型時要知道

- 座標：Blender +Z 上、**機頭朝 +Y**；匯出後是 glTF 的 +Y 上、−Z 朝前。
- **有名字、引擎會直接操作的網格（`Body`、`LensRing`、`Lens`、`ThrusterL/R`、`Antenna`）一律是不帶動畫、沒有子節點的葉子**，動畫做在它上面的空節點（`Rig`、`LensMount`、`LensSlide`、`AntennaPivot`、`ThrusterLMount/RMount`、`WingLPivot/RPivot`）。原因：Meshopt 壓縮會量化頂點，並在網格節點上補一個變換；節點如果自己有動畫或子節點，名字會留在多出來的父節點上，引擎用 `getObjectByName` 拿到的就不是 Mesh。`check.mjs` 會擋。
- `LensRing` 不上動畫：引擎每幀轉它的 `rotation.z`。clip 要讓虹膜開合就縮放 `LensMount`。
- 每個 clip 都把所有會動的節點寫滿（`pose()`），匯出時保留固定值的軌（`export_optimize_animation_keep_anim_object`），交叉淡入才不會殘留上一個 clip 的姿勢。
- 引擎分開調 emissive 的零件各自一份材質；數值故意差一點，避免之後有人加 `dedup` 被合併。
- 場景沒有環境貼圖：metallic 高的材質會變黑，所以都壓在 0.3 以下。
- 材質名稱以 `Glow` 開頭的是發光件，`src/assets3d/lib/kit.tsx` 的 `useBodyModel` 會把 emissive 換成該區的強調色。

## 生態資產（MW-20，`life/`）要知道

規格 `docs/redesign/LIFE.md` §3；程式端的用法寫在 `src/assets3d/life/index.ts` 的檔頭。

- **居民只有兩個材質 `Life`／`LifeGlass`，顏色全部在頂點色**：`COLOR_0.rgb`＝底色，`a＝0` 的是發光件（rgb 是預設發光色）。
  原因是大小：一個 pack 有十幾個居民、每個又分好幾個會動的零件，glb 的 JSON 每多一個網格／材質就多 1KB 以上，
  照 IRIS 那樣逐件分 `Hull`／`Glow*` 材質會超過 LIFE.md §3.1 的上限（ships 第一版 149KB／上限 110）。
  程式端用 `lifeMaterial()` 把遮罩變成 emissive 並換成區域強調色。LIFE.md §3.2 寫的 `GlowSpots`／`GlowRim`…這些具名材質**沒有做**；
  要單獨控制的發光件不再拆網格（每個網格多一個 draw call）：用頂點色 a 帶編號（`kit.glow_id(i)`：a＝0.04＋0.03×i，仍 < 0.25），
  程式端的材質照編號算（例：星鯨腹部斑點 0…5 由頭到尾，`lifeMaterial({ sing: true })`，MW-26）。
- IRIS 的零件（`parts.py`）不走上面那套：照 IRIS 本體用具名材質（塗裝與發光色要照名字換）。
- **人造物（ships／locals／iris）用 `begin(weighted=True)`**（MW-31）：頂點法線照面積加權，倒角塊（`cbox`）、凸板（`slab`）、鉚釘（`studs`）、細管（`pipe`）不必拆硬邊，
  頂點只要三分之一。glb 大小幾乎跟頂點數成正比（約 8KB／千頂點），加細節前先想能不能 `soften()`。貼花（`decal`／`label`／`hazard`）是單片面、不重算法線。
- 根節點（`Hauler`、`Whale`…）是空節點、**不上動畫**；clip 動 `<Node>_Rig` 與樞紐。`check.mjs` 會擋。
- 生態 pack 用 `meshopt --level high`，動畫不保留「固定值的軌」（clip 只寫真的會動的樞紐）——這兩點跟 IRIS 不同，都是為了大小。
- 塗頂點色用 `s = mark(bm)` → 加形狀 → `paint(bm, s, 顏色)`。不要用 `bm.faces[n:]` 切新加的面：bmesh 的面不照建立順序排。
- `src/assets3d/dev/posters.html` 要留著 `<!--hero-static-->`：`vite.config.ts` 的 hero-static-html 會轉換每一個 HTML，沒有標記就 500。
- 改了模型：`bash tools/blender/build.sh life`（會重寫 manifest）→ `node tools/blender/life/cards.mjs` → `npx vitest run src/assets3d/life`。
