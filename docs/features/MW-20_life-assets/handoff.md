# MW-20 生態 3D 資產 — 交接

驗收報告（每個模型／clip／LOD／零件掛上 IRIS 的截圖）：https://hub-share.roy-a7c.workers.dev/s/cr9Z40PKOwEwtbphvM-z-A/ （原始檔 `report/index.html`）

## 2026-11-29 23:05 MW-20 任務鏈
- 做了：LIFE.md §3 的全部資產（commit 見 `git log feat/MW-20`，`feat(MW-20): …` 一筆）。
  - `public/models/life/ships.glb`（87.8KB／110）、`creatures.glb`（109.1／150）、`locals.glb`（46.6／130）、`iris-parts.glb`（66.0／110）、`cards/<kind>.webp` ×19（共 80KB，每張 ≤10KB）。life 合計 389KB／690。
  - 16 種居民模型＋6 個 `_LOD1`、17 個 clip、12 個 IRIS 零件（18 個節點）；`iris.glb` 多了空掛點 `CharmMount`（其餘不變）。
  - 腳本 `tools/blender/life/{kit,ships,creatures,locals,parts}.py`、`cards.mjs`；`build.sh life`；`check.mjs` 加 life 規則與 `--manifest`。
  - 程式端 `src/assets3d/life/index.ts`（載入、`lifeMaterial`、`useLifeModel`、`lifeGeometry`、`PART_MOUNTS`、`mountPart`）、`manifest.ts`（產生的清單）、`manifest.test.ts`；檢視頁 `src/assets3d/dev/life.tsx`。
- 怎麼跑／怎麼測：
  - `node tools/blender/check.mjs`（大小、Meshopt、節點／clip 對 `catalog.ts`、LOD、零件、CharmMount、19 張圖）
  - `npx vitest run src/assets3d/life`（manifest ↔ catalog）；全套 `npm run lint && npm run build && npm test`（110 個測試全過，入口 chunk 137.98KB gz 沒變）
  - 重產：`bash tools/blender/build.sh life` → `node tools/blender/life/cards.mjs`（要先 `cd tools/capture && npm install`）
  - 單看：`npm run dev` → `/src/assets3d/dev/posters.html?life=Whale&clip=swim&bg=1`、`?life=Jelly&inst=1&accent=%23FF4FD8&bg=1`、`?body=iris&parts=thruster:ramjet,antenna:halo,wing:delta,charm:crown&bg=1`
  - 引擎冒煙（重產的 iris.glb）：`node tools/blender/posters/smoke.mjs <資料夾>`，console 沒有錯。
- 替使用者做的假設：
  - **居民不照 LIFE.md §3.2 分 `Hull`／`Glow*` 材質**：只有 `Life`／`LifeGlass` 兩個材質，顏色全在頂點色，`COLOR_0` 的 alpha＝0 是發光件。原因是大小上限（逐件分材質的 ships 第一版 149KB／上限 110）。具名的 `GlowSpots`／`GlowRim`／`GlowEye`／`GlowLantern`／`GlowBeacon`／`GlowWand` 都沒有做。
  - 生態 pack 用 `meshopt --level high`（IRIS 與天體是 medium），clip 只寫真的會動的樞紐（不像 IRIS 每個 clip 寫滿）。
  - 星鯨身體不透明（設計寫半透明）：剛體分段互相重疊，半透明會看到裡面。
  - 沒有用任何外部／CC0 素材，全部是腳本產的。
  - 造型是雛形等級，顏色與比例沒有對過各星球的實際畫面。`wisp`／`link-courier`／`plankton` 的圖卡是檢視頁畫的示意，不是 MW-21 之後真正的樣子。
  - 沒走 hub「素材」分頁的候選流程（比照 MW-4：引擎照固定路徑讀）。
- 後面的票要知道：
  - **MW-21**：先讀 `src/assets3d/life/index.ts` 的檔頭。
    - 一定要用 `lifeMaterial({ accent, strength })` 畫居民——glb 自帶的材質看不到發光。每幀調亮度改 `material.userData.life.strength.value`，不用重編。遠景請把 strength 壓到 ≤0.5。
    - instancing：`lifeGeometry(scene, 'Jelly')`（或 `'Hauler_LOD1'`）→ 一個幾何一個 draw call；**不要直接拿 `mesh.geometry`**（頂點是量化過的整數，還原變換在節點上）。半透明件烤完是 alpha≈0.5，材質要給 `glass`。
    - 單獨一隻播 clip：`useLifeModel('Whale', { accent })` → `new AnimationMixer(root)`、`clips`。根節點不帶動畫，位置朝向隨你擺；clip 動的是 `<Node>_Rig` 以下。
    - 沒有 clip 的（`SyncShuttle`、`LanternFerry`、`RingButler`、`LedgerFreighter`、`PadTug`）整隻是一個網格。有 `_LOD1` 的只有四艘船＋`Whale`＋`Jelly`。
    - 朝向：機頭 −Z、+Y 上；`Jelly` 往 +Y 漂；站著的（`RingButler`、`ExhibitBuoy`、`DockHand`、`RockMiner`）原點在身體中心。尺寸照 LIFE.md §3.2，不用再縮放。
    - 會停在結尾姿勢的 clip（不循環）：`Whale.turn`、`Whale.sing`（結尾回靜止）、`Jelly.startle`、`Pip.dash`（結尾往前 0.9、拉長，程式接手移出畫面）、`Scout.roll`。`*.flash` 是把燈放大兩次（clip 不能改 emissive），要更亮自己同時調 strength。
    - `Ark.cruise` 的環只轉 60°（六重對稱，循環接得起來）；`RockMiner.drill` 同理轉一圈＝看起來三圈。
    - 星鯨腹部斑點是獨立網格 `Whale_Spots1…6`（頭→尾），唱歌要依序亮：各自 clone 一份 `lifeMaterial` 調 strength。
    - 載入時機（LIFE.md §3.1）用 `preloadLifePack('ships')` 之類自己決定；`low` tier 的 billboard 用 `lifeCardUrl(kind)`。
  - **MW-22**：
    - 零件掛法在 `PART_MOUNTS`／`mountPart()`（檢視頁實際在用，可直接用）。**零件節點自己的 position／scale 不要重設**（Meshopt 量化的還原變換在上面），縮放動畫請包一層 Group。零件是 Group 包 2–3 個 Mesh（每個材質一個）。
    - 零件的材質是 `iris-parts.glb` 自己的一份（跟 `iris.glb` 同名不同物件）：塗裝要對兩邊都照名字換 `Hull`／`Nacelle`／`Wing`／`Gunmetal`；發光色換名字以 `Glow` 開頭的。`Part_charm_pip` 另有 `PipSkin`（不跟塗裝）。
    - 推進器零件的發光材質：`GlowThruster_<id>_L`／`_R`；天線 `GlowAntenna_<id>`；掛件 `GlowCharm_flag`／`GlowCharm_pip`／`GlowCrown`。引擎每幀調的 `ThrusterL/R`、`Antenna` 要改指到這些。
    - 推進器的掛點在 boost 時沿 Y 拉長到約 3 倍，零件會跟著拉長（曲速線圈的三圈會被拉開）——可接受就留著，不要的話把零件掛在另一個不被縮放的節點。
    - `CharmMount` 在機背（glTF 座標 (0, 0.222, 0.3)，`Rig` 底下）。boost 時原廠天線往後倒會掃過掛件上方，高的掛件（小旗）會稍微穿過。
  - **全部**：`src/assets3d/dev/posters.html` 之前從 MW-9 起就開不起來（`vite.config.ts` 的 hero-static-html 對每個 HTML 都要 `<!--hero-static-->`）；我在那頁加了標記。`tools/blender/posters/render.mjs` 因此也恢復可用。
  - 改 catalog 的節點／clip 名稱 → `check.mjs` 與 `manifest.test.ts` 會紅；重產後 `check.mjs --manifest` 更新清單。
- 還沒做到的驗收條件：
  - 「在骨架裡實際載入看過」：居民與零件是在檢視頁（同一套載入器）看的，引擎裡只驗了重產的 `iris.glb`；真正的航行場景還沒有掛居民的地方（MW-21）。
  - 票上寫的「遠景簡化版／LOD」只做 LIFE.md 指定的 6 個；「轉向」的 clip 只有 `Scout.roll`、`Whale.turn`（其餘轉向由程式轉根節點）。
  - 視覺上還粗的：補給艦幾乎是一顆球、貨船駕駛艙的擋風玻璃像缺口、皮普身體偏灰、環帶管家的刮刀比例偏大。
