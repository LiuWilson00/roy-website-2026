# tools/blender — 3D 資產產生腳本（MW-4）

規格：`docs/redesign/DESIGN.md` §8.5、`docs/redesign/ENGINE.md` §7。`.blend` 不進 repo，**這些腳本就是原始檔**。

```bash
bash tools/blender/build.sh            # Blender headless 產 glb → Meshopt 壓縮 → public/models/，最後跑 check
bash tools/blender/build.sh iris       # 只做 IRIS
bash tools/blender/build.sh bodies     # 只做網格天體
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
