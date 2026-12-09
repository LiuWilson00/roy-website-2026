# 3D 資產來源與授權（MW-4、MW-20）

**沒有使用任何外部模型、貼圖或素材包。** `public/models/**` 的每個檔都是這個 repo 裡的腳本產生的，著作權屬於本專案。

| 資產 | 怎麼來的 | 授權 |
|---|---|---|
| `public/models/guide/iris.glb` | `tools/blender/iris.py`（Blender headless 程式建模＋動畫） | 自製 |
| `public/models/bodies/{launchpad,beacon,signal-station,asteroids}.glb` | `tools/blender/bodies.py` | 自製 |
| 星球（homeworld、6 顆作品星球）、衛星 | 程式化 shader：`src/assets3d/bodies/*.tsx`、`src/assets3d/lib/Moon.tsx`，沒有貼圖 | 自製 |
| `public/models/life/{ships,creatures,locals}.glb`（MW-20：16 種宇宙居民＋LOD） | `tools/blender/life/{ships,creatures,locals}.py`（Blender headless 程式建模＋動畫） | 自製 |
| `public/models/life/iris-parts.glb`（MW-20：12 個 IRIS 改造零件） | `tools/blender/life/parts.py` | 自製 |
| `public/models/life/cards/*.webp`（MW-20：收集冊圖 ×20） | `tools/blender/life/cards.mjs` 把上面的模型即時渲染後截圖；`wisp`／`link-courier`／`seat-lantern`（MW-30）／`plankton` 是檢視頁用程式畫的示意 | 自製 |
| `public/models/posters/*.webp` | `tools/blender/posters/render.mjs` 把上面的 3D 資產即時渲染後截圖 | 自製 |

## 用到的第三方程式碼

| 內容 | 來源 | 授權 |
|---|---|---|
| GLSL 3D simplex noise（`src/assets3d/lib/glsl.ts` 的 `snoise`） | Ian McEwan、Stefan Gustavson，webgl-noise（https://github.com/stegu/webgl-noise） | MIT |

## 工具（不隨網站散布）

Blender 5.2（GPL，只用來產生檔案）、`@gltf-transform/cli` 4（MIT，Meshopt 壓縮）、meshoptimizer（MIT，解碼器隨 three／drei 載入）、cwebp（BSD）、Playwright（Apache-2.0，截海報圖）。

之後若加入外部素材（CC0 優先），在這裡補一列：檔名、作者、來源網址、授權、改了什麼。
