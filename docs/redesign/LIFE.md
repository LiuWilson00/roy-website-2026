# 生態與彩蛋設計：讓宇宙活起來

> MW-19 產出。本鏈（MW-20 … MW-24）**只照這份做**，不各自發明。
> 上位文件：[DESIGN.md](./DESIGN.md)（視覺語言、token、動態語言、IRIS 設定——這份全部沿用，不另起風格）、[ENGINE.md](./ENGINE.md)（引擎 API）、[OWNERSHIP.md](./OWNERSHIP.md) §5（本鏈誰能改哪些檔）。
> 分鏡／概念圖：https://hub-share.roy-a7c.workers.dev/s/IufRQ0U7OBeoaOv2X4Cp0A/（原始檔 `docs/redesign/life/index.html`）
> **程式來源**：清單（居民、零件、塗裝、彩蛋、台詞）在 `src/life/catalog.ts`，型別在 `src/life/types.ts`。這份文件跟程式不一致時**以程式為準**，並在板上說一聲。
> 寫「必須」的是硬規則；寫「建議」的，實作的票可以調，調了寫進自己的交接。
> **MW-24 收尾時更新（2026-11-30）**：§2.2.1 大型相遇（MW-25 加的）、§3.1 pack 上限與實際大小、§3.2 三角面、§5.1 回饋的實作備註、§6.1 chunk 實測、§6.4 預算實測。標「實測」的數字出自 `docs/redesign/REPORT.md` §8。

---

## 1. 概念

**使用者原話**：「這個宇宙有點太死寂，只有我一艘太空船。多一些其他太空船／外星生物，再多一些小彩蛋，像是點擊太空船的效果（改造太空船？），讓整個網站更豐富一點。」

**一句話**：這條航線本來就有人在走——貨船在遠處排隊、星鯨住在星雲裡、每顆作品星球旁邊都有人在忙；IRIS 是你的船，可以進機庫改成你的樣子；多看一眼、多點一下的人會找到東西。

**四個原則**（衝突時照順序取捨）：

1. **內容還是第一**。居民永遠不擋面板文字、不搶到站那 2.5 秒的進場。訪客是來看作品的發案者與面試官：什麼都不點，也只會覺得「背景有在動」，不會被打斷。
2. **安靜的活**。背景一直有東西在動，但一個畫面同時只有**一個**會吸引注意的事件（一句台詞、一次打招呼、一個鎖定框）。
3. **發現，不是通知**。彩蛋不主動提示、不跳教學、不擋操作。第一次找到東西之後，收集冊的入口才出現。
4. **同一套語言**。顏色只用 DESIGN §6.1 的 token 與各星球的強調色；時長與 easing 只用 §5 的 token；框是切角、字是 JetBrains Mono 的 HUD 字；居民的造型跟 IRIS 同一家工廠出來的（圓角機身、白灰＋一個發光色、低面數）。

**現況**（2026-11-29，`redesign` @ ee1e32c）：7 個區域、14 站、8 顆作品星球；IRIS 有 idle／cruise／boost／scan／dock／sleep、尾跡、掃描光錐、看游標（MW-14）。除了 IRIS、星空與天體，場景裡沒有任何會動的東西；IRIS 不能點；`public/models/` 1.3MB／上限 2.5MB；入口 chunk 137.8KB gz／上限 160。

**跟 DESIGN.md 不同的地方**（這份優先）：§4.6 寫「點 IRIS＝打開星圖導覽」（一直沒做）→ 改成**點 IRIS＝打開機庫**。星圖照舊從右側導覽與頂列按鈕開。

---

## 2. 宇宙居民

20 種居民，分三群：背景交通 4 種、外星生物 4 種、在地居民 12 種（9 顆作品星球各一種＋發射平台、小行星帶、訊號站各一種；MW-30 加了 Window Seat 的座艙燈 `seat-lantern`）。完整欄位（名稱、介紹、台詞、數量、行為、模型節點）在 `RESIDENTS`（`src/life/catalog.ts`）。

### 2.1 三層景深

| 層 | 離航線 | 畫法 | 亮度 | 可點 | 用途 |
|---|---|---|---|---|---|
| `far` 遠景 | 橫向 40–90 單位、上下 ±25 | `<node>_LOD1`（≤ 1/5 面數）instancing；`low` 用 billboard | ≤ 0.5（不過 Bloom 門檻） | 否 | 航道感：遠處有船在排隊。可以從面板後面經過（面板有玻璃底） |
| `mid` 中景 | 橫向 10–25 單位，**只在天體那一側或畫面上緣** | 低面數 glb instancing；群體用 GPU points | 1.0，發光件吃區域強調色 | 是 | 看得清楚的居民：在地居民、水母、星鯨 |
| `near` 近景 | 相機 local 空間，IRIS 周圍 2–6 單位 | 單一模型 | 1.0 | 是 | **事件**：打招呼、超車、編隊、皮普跟飛。一次最多一個 |

航道（世界座標，航線沿 −Z；MW-21 寫成設定檔 `src/life/scene/lanes.ts`，數值可調）：

| 航道 | 位置 | 方向 | 誰走 |
|---|---|---|---|
| A 北航道（far） | x +55…+80、y +12…+25 | 往 −Z（跟訪客同向） | 貨船、殖民船 |
| B 南航道（far） | x −60…−85、y −18…−8 | 往 +Z（逆向） | 貨船、偵察機 |
| C 內航道（mid） | 離航線 14–22，**每一段選在該站天體的同一側**（`BODY_ANCHORS[body].side`） | 雙向 | 偵察機、補給艦 |

速度（單位／秒）：殖民船 1.2、貨船 2.5–3.5、補給艦 2、偵察機 7–9。位置是 `(時間, 種子)` 的純函式（跟捲動無關——訪客停下來，船還是在走），在相機前後的視窗 `[camZ − 170, camZ + 40]` 內循環；出視窗就從另一頭帶著新種子回來。

### 2.2 每個區域有誰

| 區域 | 遠景 | 中景 | 近景事件 | 在地居民 | 這一區的「一個畫面」 |
|---|---|---|---|---|---|
| 00 launch | — | 補給艦 1（停在平台旁加油） | — | **地勤拖車** ×2（平台上來回） | 開機序列跑完後拖車才開始動（不搶 LCP 那 1.6 秒） |
| 01 origin | 貨船 3、殖民船 1（從母星背後慢慢出來） | 光水母 3–4（母星晨昏線附近） | — | — | 殖民船的窗一格一格亮著，從母星邊緣升起 |
| 02 trail | 貨船 5（北航道排成一列）、偵察機 2 | 螢游群 1–2 群（沿航跡線） | **第一次打招呼**（保證發生，§2.4）、皮普第一次出現 | — | 遠處一列貨船跟你同方向走；螢游群被游標帶著跑 |
| 03 constellation | 殖民船 1（剪影） | **星鯨** 1、光水母 2–3 | 皮普 | — | 星鯨從星座後面游過，經過的星亮一下 |
| 曲速 | 全部淡出（船跟不上曲速） | — | — | — | 只有 IRIS 與星線 |
| 04 works | 貨船 2–3、偵察機 2 | 每顆星球的在地居民（下表） | 超車、編隊（星球之間的軌道跳躍時） | 8 種 | 每顆星球旁邊有人在做跟這個產品有關的事 |
| 05 belt | 貨船 2 | 螢游群 1 群、光水母 2、補給艦 1 | 偵察機超車、皮普 | **採礦機** ×2–4（趴在石頭上鑽） | 石頭上偶爾噴一小撮火花 |
| 06 signal | 殖民船 1（停泊）、貨船 2（排隊進港） | 補給艦 1、螢游群 1 群 | — | **泊位引導員** ×1–2（揮發光棒） | 你不是唯一靠港的船 |

作品星球的在地居民（**每顆剛好一種**，`body` 欄對到 `BodyId`）：

| 星球 | 居民 `kind` | 做什麼（行為） | 被點到 | 數量 high／mid／low |
|---|---|---|---|---|
| CADASU Pro（藍圖行星） | `survey-drone` 測繪無人機 | 繞行星飛（`orbit`，半徑 1.9–2.3），不時射一條琥珀色的量測線到地表、線上跳一個尺寸數字 | 停下、對你掃一下、說一句 | 3／2／1 |
| CADASU SaaS（雲層伴星） | `sync-shuttle` 同步梭 | 在主星與伴星之間來回（`shuttle`），拖一條虛線資料流 | 加速衝一趟、到站閃一下 | 2／1／1 |
| Ghost（霧行星） | `wisp` 幽靈光點 | 霧殼外忽明忽暗（`flicker`）；**游標靠近就淡出，離開 1 秒後回來** | 點到的那顆炸成一圈小光點再重新聚起來 | 9／5／2（一個 instanced points） |
| 全社區（聚落行星） | `lantern-ferry` 燈籠接駁艇 | 掛暖燈繞夜面低軌（`orbit`），經過燈火簇時停 1 秒 | 燈閃兩下、船身晃一下 | 4／2／1 |
| 上流物業（環帶行星） | `ring-butler` 環帶管家 | 貼著金色行星環滑行（`orbit`，半徑 2.15），身後留一小段擦亮的亮帶 | 原地轉一圈鞠躬 | 2／1／1 |
| Laushu（帳本行星） | `ledger-freighter` 帳本運輸艦 | 慢速繞行，後面拖一條單據帶（8–12 張小方片，逐張跟隨） | 單據帶抖一下、最後一張翻面 | 1／1／1 |
| Virsody（展間行星） | `exhibit-buoy` 展覽浮標 | 停在畫框圈外側不動（`moor`），頂燈慢閃，鏡頭會跟著游標轉 | 轉過來對你、投出一小塊發光的畫框 | 5／3／1 |
| hypelink（節點行星） | `link-courier` 節點信使 | 沿二十面體的邊在節點間跳（`hop`，每 0.6–1.4 秒一跳），被游標吸引 | 立刻連跳三個節點，路徑亮一下 | 6／3／1（points） |

居民的動作都很小、很慢（除了被點到的那 `dur.base` 0.8 秒），顏色吃該星球的強調色（`bodyAccent`）。

#### 2.2.1 大型相遇（MW-25 加的；`src/life/scene/stage.ts`＋`residents/setpieces.ts`）

每個區域一場「會讓人抬頭看一下」的經過，演員是原本就有的居民：

| 區域 | 內容 | 長度 | 演員 |
|---|---|---|---|
| launch | 偵察機三機編隊低空掠過發射平台 | 7 秒 | 偵察機 ×3 |
| origin | 殖民船從母星邊緣升起 | 22 秒 | 殖民船（far 層） |
| trail | 貨船船隊從頭頂編隊超過 | 16 秒 | 貨船 ×5＋護航偵察機 ×2 |
| constellation | 星鯨從畫面前方緩慢橫越 | 18 秒 | 原本那隻星鯨 |
| works | 偵察機五機 V 字編隊從星球之間穿過 | 6 秒 | 偵察機 ×5 |
| belt | 水母群從下方升起、包圍 IRIS | 14 秒 | 光水母 ×12 |
| signal | 進港的船隊排隊靠站 | 18 秒 | 貨船 ×5＋偵察機 ×1 |

規則（`STAGE_RULES`，焦點預算照 §2.5）：進到那一區 1.6 秒後、到站 3 秒後才開始；一次只有一場，跟近景事件（打招呼、超車）互相讓；同一區 120 秒內不重演、兩場之間至少隔 8 秒；曲速、跳站、case study／機庫開著不開始，進行中的直接收掉。演員待在世界座標（開始時記下相機位置），訪客繼續捲就自然飛離；中景的演員照樣過禁區。`low` 沒有大型相遇（不載 glb）；手機直式整場往畫面上半部收。不發 `encounter:*` 事件，演員可以點（發原本的 `resident:poke`）。`?debug=1` 時 `window.__lifeSetpiece('<區域 id>')` 直接演那一場。

遠景的貨船排成船隊（每隊 4 艘梯形縱隊＋兩側護航機，`lanes.ts` 的 `CONVOY`）；中景多了內航道的貨船與跟著相機的水母（12 隻、7 個出沒點）。同時在場的上限 `TOTAL_CAP`：遠景 22／11／5、中景 16／9／3（high／mid／low）。

**小行星帶的兩個保險（MW-24）**：被選中的那顆石頭（DOM）周圍，中景／近景的居民會淡出（`bridge.state.avoid`，`residents/Dom.tsx` 每 300ms 量）；訊號站的綠色光束在小行星帶看過去時只是遠方一道淡光（亮度減半、離鏡頭 30–70 單位淡掉），不會掃成一大片壓到面板。

### 2.3 外星生物

| 生物 | 長相 | 平常 | 對游標 | 被點／長按 | 數量 |
|---|---|---|---|---|---|
| `whale` 星鯨 | 身長 9–11 單位（全站最大的活物），深色半透明身體、腹部一排發光斑點（紫 `#9B7BFF`）、長胸鰭 | 在星雲裡慢速 8 字漂游（`drift`，一圈約 70 秒），尾巴慢擺；游過星座時，3 單位內的星亮度 +40% | `curious`：游標停在牠 2 單位內 → 轉頭看、放慢 | 點：噴一道發光的「水氣」（粒子）。**停 3 秒**：唱歌（`Whale.sing`，腹部斑點由頭到尾依序亮、三個星座的連線脈動一次）→ 彩蛋 `whale-song` | 1 |
| `jelly` 光水母 | 半透明傘蓋＋4–6 條觸手（頂點色漸層，傘緣發光） | 一張一縮往上漂（`Jelly.pulse`，週期 2.4–3.6 秒），到頂淡出、從底下回來 | `flee`：游標 1.5 單位內 → `Jelly.startle` 縮起來、往反方向彈開 2 單位 | 點：整隻亮一下、吐一圈光環 | 7／4／2 |
| `plankton` 螢游群 | GPU points（不是模型），每群 high 220／mid 120／low 60 顆，青→強調色 | 一團鬆散地飄（curl noise） | `attract`：朝游標（投影到那一群的深度）聚過去，游標停住就繞著轉；觸控：朝手指點的位置聚 2 秒 | 點：整群炸開成一個球殼再慢慢聚回來 | 3／2／1 群 |
| `pip` 皮普 | 拳頭大的小球型生物（比 IRIS 小一半），一顆大眼睛、兩根小觸角、尾巴一點光 | **跟在 IRIS 後面**（`tag-along`，相機 local，落後 1.2 單位、上下偷看）。IRIS 轉頭（scan）時牠躲到 IRIS 另一側 | `curious`：游標慢慢靠近會探頭看；游標移動太快（> 1200px/s 經過牠）會嚇跑 | 點＝嚇到牠：`Pip.dash` 逃出畫面，這一區不再出現。**不點牠、讓牠連跟 3 站** → 彩蛋 `pip-friend` | 1 |

皮普的出現規則：trail 第 3 個航標之後第一次出現；之後每進一個可出現的區域（trail／constellation／works／belt）有 60% 機率在；被嚇跑後下一區才可能回來；裝上零件「搭便車的皮普」之後不再以野生的樣子出現。

### 2.4 近景事件（其他太空船跟 IRIS 打招呼）

| 事件 | 誰 | 過程（共約 4–6 秒） | 訪客可以做 |
|---|---|---|---|
| `flash` 閃燈 | 偵察機、貨船 | 一艘船從後方進到 IRIS 旁邊（相機 local，另一側、不擋面板）→ 並飛 1.5 秒 → 閃兩下燈 → IRIS 轉頭看它、虹膜環加速（`guide.focus`）→ 船加速離開 | 2 秒內點它／按 `G` → 它再閃「兩短一長」→ 彩蛋 `wave-back` |
| `overtake` 超車 | 偵察機 | 從畫面後方快速掠過 IRIS、做一個桶滾（`Scout.roll`）、消失在前方 | 只是看 |
| `formation` 編隊 | 偵察機 ×2 | 兩艘一左一右貼到 IRIS 斜後方，陪飛到下一站抵達前 0.5 秒散開 | 只是看 |

時機（**必須**）：
- 只在**換場**（`voyage.state.station === null`、不在曲速）或**到站後閒置 ≥ 6 秒**時開始；到站後 2.5 秒內（IRIS 在掃描、面板在進場）不開始，進行中的事件在到站時提前收尾。
- 兩次事件間隔 ≥ 25 秒；每進一個區域最多一次；case study 或機庫開著時不發生。
- **第一次保證**：訪客第一次離開 origin 往 trail（重力彈弓那段）時，一定發生一次 `flash`——讓人在前 30 秒就知道「這裡不只我一艘船」。之後的事件照機率（換場時 35%）。
- 事件的船走在面板的**另一側**（跟 IRIS 同側）；直式手機走畫面上半部。

### 2.5 不擋內容：禁區與焦點預算（必須）

**螢幕禁區**（`mid`／`near` 層；`far` 層不受限但亮度 ≤ 0.5）：

| 版面 | 禁區 |
|---|---|
| 橫式、有站在場 | 面板那一側：螢幕寬的 0–48%（面板在左）或 52–100%（面板在右），全高 |
| 直式（寬高比 < 0.8）、有站在場 | 螢幕下方 58%（面板與抽屜） |
| 換場中（沒有站在場） | 沒有禁區 |
| case study／機庫開著 | 全螢幕都是禁區（居民全部淡出、暫停更新） |

做法：每幀把居民位置投影到螢幕，進到禁區邊緣 6% 內開始淡出（alpha 與 emissive 一起降）、完全在禁區內 alpha＝0 且不可點。寫成純函式 `keepOut(ndcX, ndcY, side, portrait, hasStation) → 0…1`（MW-21，要有單元測試）。行為函式本身也應該讓居民待在天體那一側，禁區是保險。

**焦點預算**：

| 項目 | 上限 |
|---|---|
| 同時顯示的居民台詞 | 1 句（IRIS 的 `guide.say` 優先：IRIS 在講話時居民不講，排隊最多 1 句、等超過 2 秒就丟掉） |
| 台詞顯示時間／間隔 | 2.4 秒；兩句之間 ≥ 6 秒 |
| 同時有鎖定框（hover）的居民 | 1 個 |
| 近景事件 | 1 個；§2.4 的時機 |
| 到站後 2.5 秒內 | 不出台詞、不開始事件、居民不做「被點到」以外的大動作 |
| DESIGN §5.4「一個畫面同時在動的小模組最多 2 種」 | 居民的台詞泡泡算 1 種 |

### 2.6 跟捲動與相機的關係

- 居民在**世界座標**（near 層例外，在相機 local）。相機飛過去就自然進出畫面，不做「跟著捲動進度出現」的 scrub 動畫。
- 只更新相機附近的：`far`／`mid` 用視窗 `[camZ − 170, camZ + 40]`；在地居民跟著它的天體（天體元件掛上了才掛、同一套 `CULL` 距離）。
- **曲速**（`voyage.state.warp > 0.15`）：所有居民 alpha → 0（0.3 秒），曲速結束淡回。
- **跳站**（星圖、鍵盤 1–7、深連結）：飛行途中居民不更新位置只淡出；抵達後在新位置重新佈置、0.8 秒淡入。皮普的「連續跟 3 站」在跳站時歸零（要一站一站飛）。
- 捲動速度不影響居民的速度（它們有自己的事要忙）；唯一的例外是近景事件的船會配合 IRIS 的速度。
- 分頁不可見、`frameloop='never'` 時時間不前進（回來不會看到船瞬移——用累積的 delta，不用 `performance.now()`）。

### 2.7 互動

| 輸入 | 行為 |
|---|---|
| 滑鼠 hover 可點的居民 | 準星游標收成鎖定框（沿用 `Reticle` 的 hover 狀態：居民的命中體要讓 `Reticle` 認得，做法 MW-21 定，例如在 `<html>` 上切 `data-life-hover`）；IRIS 轉頭看它（`guide.focus([x,y,z])`）；居民的 `cursor` 反應 |
| 點／輕觸 | 居民做「被點到」的動作（`dur.base`、`ease.spring` 只給這個動作）＋`ClickSpark`＋有台詞的隨機說一句；發 `resident:poke` |
| 鍵盤 `G`、或畫面上的「打招呼」按鈕 | 對**離畫面中心最近的可點居民**做同一件事。按鈕是真的 `<button>`（右下角 HUD 區、IRIS 上方），只在有可點居民在畫面內時出現，`aria-label`＝「跟〈居民名稱〉打招呼」；這是鍵盤、讀屏、手指太粗時的等價操作 |
| 游標停留／長按 ≥ 3 秒 | 發 `resident:hold`（星鯨唱歌用） |

- 命中體：比模型大，螢幕上至少 44×44px（觸控）。canvas 的事件是從 `#root` 收的（ENGINE §3）：**指標在面板、按鈕、連結上時居民不可以反應**——處理事件前先看 `event.nativeEvent.target` 是不是 `closest('a, button, input, [data-panel], .glass-panel, .case-overlay')`。
- 台詞泡泡：DOM（`src/life/residents/Dom.tsx`），HUD 風（切角 8px、`--c-panel`、JetBrains Mono、ScrambleText 進場），錨在居民的螢幕座標上方 16px、超出螢幕就夾回來、落在禁區就不顯示。前面有居民名稱的小標（`// SURVEY DRONE`）。`aria-live="off"`（裝飾性的對白不念；等價資訊在收集冊）。
- 可在設定關閉：沿用 IRIS 的台詞開關（`guide.state.muted`）——靜音時居民也不講話。

### 2.8 數量與降級

| tier | 遠景 | 中景 | 近景事件 | 群體顆數 | 模型 | 互動 |
|---|---|---|---|---|---|---|
| `high` | 全部（同時 ≤ 14） | 全部（同時 ≤ 10） | 全部 | 220／群 | glb＋clip | 全部 |
| `mid`（含所有手機與平板） | 一半（≤ 7） | 一半（≤ 6） | `flash`、`overtake`（沒有編隊） | 120／群 | glb，clip 只播 idle 類＋被點到的 | 全部（觸控沒有 hover） |
| `low` | billboard ≤ 4 | billboard ≤ 3（收集冊圖 `cards/<kind>.webp` 貼在面向相機的面片上，慢速平移） | 無 | 60／群 | **不載 glb** | 可以點（算進收集冊），沒有動作、只有 `ClickSpark` 與台詞 |
| `static`／reduced-motion | **沒有居民**（不載任何 life 的 3D） | — | — | — | — | 機庫與收集冊照常；需要居民的彩蛋在收集冊標「需要開啟動態」 |

`RESIDENTS[].count` 是每一種的上限；上表是加總後再套的總上限（超過就照「離相機遠的先不出」）。觸控裝置（最高 `mid`）再 ×0.6、取整、至少 1。執行中掉幀降級（`tierStore.degrade()`）時，居民照新 tier 減量，不重載。

---

## 3. 3D 資產規格（MW-20）

沿用 DESIGN §8.5 與 `tools/blender/README.md` 的全部規則（glb＋Meshopt、+Y 上、−Z 朝前、不用貼圖、metallic ≤ 0.3、`Glow*` 材質是發光件、腳本即原始檔、不 join／dedup）。以下是新增的。

### 3.1 檔案與預算

| 檔 | 內容 | 上限 | 什麼時候載 |
|---|---|---|---|
| `public/models/life/ships.glb` | `Hauler`、`Scout`、`Tender`、`Ark` ＋各自的 `_LOD1`；另外放 `PadTug`（發射平台的拖車，開場就要用） | 260 KB（MW-31 前 190；實際 259） | 3D 場景好了之後、瀏覽器閒下來 |
| `public/models/life/creatures.glb` | `Whale`、`Jelly`、`Pip` ＋ `Whale_LOD1`、`Jelly_LOD1` | 200 KB（MW-25 前 150；實際 178） | 離開 launch 之後（origin 就有水母，比原訂的 trail 早） |
| `public/models/life/locals.glb` | `SurveyDrone`、`SyncShuttle`、`LanternFerry`、`RingButler`、`LedgerFreighter`、`ExhibitBuoy`、`RockMiner`、`DockHand` | 130 KB（MW-31 前 110；實際 103） | 進到星雲（constellation）之後（或直接跳到後面的區域時） |
| `public/models/life/iris-parts.glb` | 12 個可換零件（§3.3） | 110 KB（實際 66） | 機庫第一次打開，或存檔的外觀用了非標準零件（那就跟 IRIS 一起載） |
| `public/models/life/cards/<kind>.webp` ×19 | 收集冊圖：256×256、透明底、三分之二側面、該居民的代表色 | 每張 ≤ 10 KB（19 張合計約 100） | 收集冊打開；`low` tier 當 billboard |
| **合計** | | **≤ 790 KB**（實際 706）→ `public/models/` 實際 2.07 MB／上限 2.5 MB | |

`wisp`、`link-courier`、`plankton` 是程式畫的（points／sprite），沒有模型，只有收集冊圖。`tools/blender/check.mjs` 要加上 `life/` 的規則（上限、節點、clip、Meshopt、19 張圖齊不齊）。DESIGN §9.4「到作品區之前只載 IRIS＋前兩區的天體 ≤ 600 KB」：加上 ships＋creatures 之後約 430 KB，仍在預算內。

### 3.2 居民模型

> MW-25 精修後三角面上限調高（約 1.6–2.7 倍），**以 `catalog.ts` 的 `maxTris` 為準**：Hauler 3600、Scout 2400、Tender 3000、Ark 6400、Whale 7000、Jelly 1600、Pip 1400、SurveyDrone 1400、SyncShuttle 1200、LanternFerry 1400、RingButler 1200、LedgerFreighter 1600、ExhibitBuoy 1000、PadTug 900、RockMiner 1400、DockHand 1200（實際面數在 `src/assets3d/life/manifest.ts`）。下表的數字是 MW-19 原訂的，留著對照；造型要點 MW-25 補了細節（面板箍、舷窗、航行燈、水母的荷葉邊與觸鬚、星鯨的側線與星點…），材質只有 `Life`／`LifeGlass` 兩個、顏色在頂點色（MW-20 的交接）。

| 節點 | 尺寸（單位） | 三角面上限（LOD1） | clip | 造型要點 |
|---|---|---|---|---|
| `Hauler` | 長 3.2 | 1800（360） | `Hauler.cruise`（貨櫃輕晃、尾燈呼吸）、`Hauler.flash`（頭燈兩閃，1 秒） | 小駕駛艙＋一串 4 個貨櫃＋後方單一大噴口；貨櫃用頂點色分 3 種顏色（暗色調） |
| `Scout` | 長 1.1 | 1200（240） | `Scout.cruise`、`Scout.flash`、`Scout.roll`（桶滾一圈，0.8 秒） | 箭頭形、雙噴口、機鼻一顆小鏡頭（IRIS 的遠親） |
| `Tender` | 長 1.8 | 1400（280） | `Tender.cruise`（加油臂伸縮）、`Tender.flash` | 球形油罐＋一根加油臂＋四個小噴口 |
| `Ark` | 長 14（只在遠景） | 2400（480） | `Ark.cruise`（環慢轉） | 長圓柱＋一個旋轉居住環；窗是 emissive 的頂點色格子（暖金） |
| `Whale` | 長 10 | 4200（840） | `Whale.swim`（尾與胸鰭慢擺，循環 6 秒）、`Whale.sing`（張嘴、身體拱起，4 秒，不循環）、`Whale.turn`（轉頭 30°，1.2 秒） | **剛體分段**（頭／身 ×3／尾 ×2／胸鰭 ×2，每段一個樞紐空節點），不用骨架蒙皮；腹部斑點併在各分段裡（MW-26：頂點色 a 帶編號 0…5，唱歌時 `lifeMaterial({ sing: true })` 由頭到尾依序亮），共 10 個網格 |
| `Jelly` | 傘徑 0.8 | 900（180） | `Jelly.pulse`（傘蓋縮放＋觸手相位差擺動，循環）、`Jelly.startle`（0.5 秒縮成 60%） | 傘蓋半透明（`alphaMode: BLEND`）、傘緣 `GlowRim` |
| `Pip` | 直徑 0.45 | 700（—） | `Pip.hover`（上下浮＋眨眼；MW-26 觸角、尾巴併進身體後不再各自晃）、`Pip.peek`（探頭）、`Pip.dash`（壓扁→彈出去，0.4 秒） | 圓球＋大眼睛（`GlowEye`）＋兩根觸角＋尾光 |
| `SurveyDrone` | 0.5 | 600 | `SurveyDrone.scan`（雲台下擺、鏡頭閃） | 四旋翼（環形涵道）＋下掛雲台 |
| `SyncShuttle` | 0.6 | 500 | — | 膠囊形、兩端各一個發光環 |
| `LanternFerry` | 0.6 | 500 | — | 平底小艇＋船尾一盞燈籠（`GlowLantern`，暖色） |
| `RingButler` | 0.5 | 500 | — | 直立的小機器人＋底部一片滑板＋手上一支刮刀 |
| `LedgerFreighter` | 1.4 | 900 | — | 方正的貨艙＋尾端一個「出單口」。單據帶由程式 instancing 小方片，不在模型裡 |
| `ExhibitBuoy` | 高 0.7 | 400 | `ExhibitBuoy.turn`（上半部轉 360°） | 浮筒＋頂燈＋一顆會轉的鏡頭 |
| `PadTug` | 0.5 | 400 | — | 扁平拖車＋警示燈（`GlowBeacon`，琥珀） |
| `RockMiner` | 0.6 | 500 | `RockMiner.drill`（鑽頭轉＋機身震） | 三腳爪＋中央鑽頭 |
| `DockHand` | 高 0.6 | 500 | `DockHand.wave`（兩支發光棒交叉揮） | 小機器人＋兩支 `GlowWand` |

- 命名（**必須**）：根節點 PascalCase＝`RESIDENTS[].model.node`；LOD＝`<Node>_LOD1`；clip＝`<Node>.<clip>`（跟 `model.clips` 一字不差）；發光材質以 `Glow` 開頭（程式會換成區域強調色）；機身材質 `Hull`／`Nacelle`／`Gunmetal`（跟 IRIS 同名同色系）。
- 每個根節點以**自己的原點為中心**（pack 裡全部疊在原點沒關係，程式用 `getObjectByName` 取出來 instancing）。會 instancing 的（船、水母、多數在地居民）**幾何要合併成一個 mesh**（每種 1 個 draw call），顏色用頂點色；有 clip 的才分節點。
- `src/assets3d/life/index.ts` 匯出清單：每個 pack 的 URL 與 `{ node, clips, tris, sizeKB }`，以及載入用的 hook（比照 `kit.tsx` 的 `useBodyModel`）。在 `src/assets3d/dev/posters.html` 加 `?life=<Node>&clip=<clip>` 可以單看。

### 3.3 IRIS 改造零件

IRIS 現有的結構（`tools/blender/iris.py`）：`Rig` → `Body`、`LensMount`→`LensRing`、`LensSlide`→`Lens`、`ThrusterLMount`→`ThrusterL`、`ThrusterRMount`→`ThrusterR`、`AntennaPivot`→`Antenna`、`WingLPivot`→`WingL`、`WingRPivot`→`WingR`。材質：`Hull`、`Nacelle`、`Wing`、`Gunmetal`（塗裝改這四個的 base color）；`LensRing`、`Lens`、`Stripe`、`ThrusterL`、`ThrusterR`、`Antenna`（發光色改這些的 emissive）。

**換裝方式（必須）**：零件模型以**掛點的 local 原點**建模；執行期把原本的網格 `visible = false`，把零件掛到同一個樞紐下面——clip 動的是樞紐，所以換了零件動畫照常。

| 槽 | 掛點 | 零件（`PARTS[].node`） | 造型 |
|---|---|---|---|
| `thruster`（成對） | `ThrusterLMount`／`ThrusterRMount` | `Part_thruster_ion-twin_L/_R` | 每側上下兩個細長噴口 |
| | | `Part_thruster_ramjet_L/_R` | 進氣口外擴的粗短引擎 |
| | | `Part_thruster_warp-coil_L/_R` | 噴口外套三圈發光線圈 |
| `antenna` | `AntennaPivot` | `Part_antenna_dish` | 小碟型天線（呼應訊號站） |
| | | `Part_antenna_twin-whip` | 兩根外張的鞭型天線 |
| | | `Part_antenna_halo` | 一圈浮在機背上方的光環（不接觸機身） |
| `wing`（成對） | `WingLPivot`／`WingRPivot` | `Part_wing_delta_L/_R` | 後掠三角翼 |
| | | `Part_wing_solar_L/_R` | 兩折的太陽能板（格線） |
| | | `Part_wing_fin_L/_R` | 星鯨胸鰭的形狀 |
| `charm` 掛件 | **新增** `CharmMount`（機背、天線後方；MW-20 在 `iris.py` 加這個空節點並重產 `iris.glb`） | `Part_charm_flag` | 一根短桿＋三角小旗 |
| | | `Part_charm_pip` | 坐在機背上的皮普（靜態姿勢） |
| | | `Part_charm_crown` | 一頂小皇冠（`GlowCrown`） |

- 每個零件 ≤ 900 三角面；**不帶動畫**；左右成對的各出一個網格（不要靠負縮放鏡像）。
- 材質（必須）：機身色的面用名為 `Hull`／`Nacelle`／`Wing`／`Gunmetal` 的材質（塗裝會一起換）；發光的面用 `Glow*`。每個推進器零件**必須**有一個名為 `Glow` 開頭、獨立的發光材質（引擎要照捲動速度調它的亮度），天線零件同理。
- 重產 `iris.glb` 後 `node tools/blender/check.mjs` 要過（原本的節點、clip、獨立材質規則不變，另外檢查 `CharmMount` 存在）。
- 塗裝**不是多份模型**：只改材質參數（§4.3）。

---

## 4. IRIS 機庫（MW-22）

### 4.1 怎麼開

| 入口 | 做法 |
|---|---|
| 點／輕觸 IRIS | 一顆跟著 IRIS 螢幕位置的透明 `<button>`（`useBodyAnchor('guide')`，命中區 ≥ 44×44px、不小於 IRIS 的螢幕半徑），`aria-label`＝「打開 IRIS 機庫」。不做 3D raycast。hover 時 IRIS 看向游標、虹膜環加速，按鈕外圈顯示一個 HUD 小標 `// HANGAR`（`dur.micro`） |
| 鍵盤 | 那顆按鈕在 tab 順序裡（放在 HUD 的最後）；另外快捷鍵 `H`。焦點在輸入框、有組合鍵、case study 開著時不作用 |
| 手機 | 同一顆按鈕（IRIS 在右上角，DESIGN §4.6） |
| `static` tier（沒有 3D 的 IRIS） | 右下角固定一顆 44px 的 IRIS 圖示按鈕（`/models/posters/iris.webp`） |
| console／驗收 | `iris.hangar()`（§5.3 的 console 介面） |

第一次到 origin 站、閒置 4 秒時，IRIS 說一句提示（只說一次，記在 `sessionStorage`）：「想幫我換個塗裝嗎？點我。」／“Fancy a new paint job? Click me.”——這是全鏈**唯一**一句主動提示。

### 4.2 版面

- **桌機**：主捲動鎖住（`scrollLock(true)`），場景變暗 35%（一層 `--c-void` 的遮罩在 canvas 與機庫之間，IRIS 不被蓋住的做法 MW-22 定——建議遮罩用 3D 場景裡的 fog／一片面向相機的暗色面片，放在 IRIS 後面）；IRIS 從原位飛到畫面左側中央、放大到螢幕高的 38%（`dur.slow`、`ease.move`），站在一個 HUD 線框轉盤上（一圈刻度環＋角度讀數）。右側是 420px 的玻璃面板（切角、`HudFrame`）。
- **手機**：IRIS 在上方 38svh，下方是 62svh 的抽屜（比照 trail 的抽屜）。
- **`static`**：一般的置中對話框；預覽改成一張**藍圖線稿的 IRIS 側視 SVG**（`src/life/hangar/Schematic.tsx`，DESIGN §8.4 的線稿語言）：機身／翼板／發光件的顏色跟著選擇變，零件用簡化的線稿輪廓切換。沒有轉盤。
- 是 `role="dialog"`、`aria-modal="true"`、有標題（「IRIS 機庫」；改過名字就是「〈名字〉的機庫」）；打開時焦點進第一個分頁、Tab 困在裡面、`Esc`／關閉鈕／點面板外關閉、關閉後焦點回到 IRIS 按鈕。跟 case study 互斥（一個開著另一個打不開）。
- 轉盤：拖曳（滑鼠／手指）水平轉 IRIS，放手後慣性減速並回到 3/4 正面（`ease.spring`）；鍵盤 `←`／`→` 每次 30°（焦點在預覽區時）。不拖的時候慢速自轉（8 秒一圈的 1/6 擺幅來回，不是整圈）。

面板由上到下：小標 `// HANGAR · IRIS-01` → 名字（大字，就是輸入框）→ 四個分頁 → 分頁內容 → 底列（「還原預設」「完成」）。

| 分頁 | 內容 | 控制項 |
|---|---|---|
| 塗裝 PAINT | 8 個塗裝（`PAINTS`） | 色票格（`role="radiogroup"`），每格是機身／次色／翼板三色的切角色塊＋名稱 |
| 零件 PARTS | 四個槽，每槽一列（`PARTS`） | 每槽一個 `radiogroup`；選項是線稿小圖示＋名稱。選了哪個槽，IRIS 自動轉到看得見那個零件的角度 |
| 光色 GLOW | 發光件顏色（6 色）、尾跡顏色（6 色＋彩虹） | 兩列圓形色點（全站少數可以用圓的地方：指示點） |
| 收集冊 LOGBOOK | §5.2（MW-23 加這一頁；MW-22 先留分頁的位置，還沒有內容時不顯示這個分頁） | — |

- **即時套用**：選了就生效、就存檔，沒有「套用」鈕。「還原預設」只還原外觀（不動彩蛋進度），按了要再按一次確認（按鈕文字變「再按一次確認」3 秒）。
- **鎖住的選項**：照樣顯示，暗 60%、右上角一個鎖的小圖示、`aria-disabled="true"`（仍可聚焦，才讀得到提示）；聚焦或 hover 時底下顯示它的解鎖提示＝對應彩蛋的 `hint`（「星雲裡最大的那位，喜歡被靜靜看著。」）。點了不會換，IRIS 搖頭（虹膜環左右各轉一下）。**剛解鎖、還沒看過的**選項有一個青色小點。
- **名字**：1–12 個字（`sanitizeName`：去控制字元與角括號），即時顯示在 IRIS 的對話泡泡標籤與機庫標題；清空就回 `IRIS`。輸入框有可見的 `<label>`。
- **換裝動畫**（`dur.fast`）：舊零件縮到 0.6 淡出 → 新零件從 0.6 以 `back.out(1.6)` 彈到 1、發光件閃一下、`ClickSpark` 在掛點的螢幕位置。換塗裝：一道掃描線由機鼻掃到機尾（0.4 秒），掃過的地方變新顏色（做不到就直接 0.4 秒顏色內插）。`static`：直接換。
- 開／關動畫照 DESIGN §5.5：框 → 字 → 主視覺；關閉 `dur.fast`、`ease.exit`，IRIS 飛回原位。

### 4.3 外觀怎麼套到 IRIS（整趟航程都生效）

狀態在 `lifeStore`（§6.3），`IrisAppearance`：`name`、`paint`、`glow`、`trail`、`parts{thruster, antenna, wing, charm}`。

| 欄位 | 套用到 |
|---|---|
| `paint` | `iris.glb` 與零件裡名為 `Hull`／`Nacelle`／`Wing`／`Gunmetal` 的材質的 `color` ← `PaintDef.hull／nacelle／wing／dark`。`finish`：`solid` 不變；`blueprint` 機身加一層同色系的邊線（`EdgesGeometry` 線段，顏色＝發光色）；`ghost` 機身 `transparent`、`opacity 0.55`、加一點同色 emissive；`metal` `roughness 0.25`＋機身色的 emissive 0.12（場景沒有環境貼圖，**不要**拉 metalness，會變黑） |
| `glow` | `LensRing`、`Lens`、`Stripe`、`ThrusterL/R`、`Antenna` 與零件的 `Glow*` 材質的 `emissive`。引擎原本寫死的青色（`Guide.tsx` 的 `CYAN`）改成讀這個；**靠港（dock）時鏡頭仍然變訊號綠**（那是狀態，不是塗裝） |
| `trail` | `GuideFx.tsx` 尾跡粒子的顏色；`rainbow`＝色相隨粒子年齡轉一圈 |
| `parts` | §3.3 的換裝。換完之後，引擎每幀操作的節點（推進器亮度跟捲動速度、天線）要對到**現在裝著的**那個零件的 `Glow*` 材質 |
| `name` | HUD 對話泡泡的說話者標籤、機庫標題、`<button aria-label>`（「打開 〈名字〉 的機庫」） |

- placeholder 版的 IRIS（glb 載不到時的基本幾何體）：只套顏色與發光色，零件不換。
- `low` tier：套顏色、發光色與零件（零件 glb 照載，它小）；沒有尾跡所以 `trail` 不作用。
- `static`：導覽／右下角的 IRIS 圖示套一個發光色的外光暈（`--glow-1` 換色），名字照用。
- 存檔裡用了還沒解鎖或不存在的選項：那一欄回預設（`sanitize` 已經處理，別的票不用再擋）。

### 4.4 地雷

- 主捲動鎖住時 `Scene` 的 `frameloop` 會變 `'demand'`（`src/engine/scene/index.tsx`，為 case study 做的）。機庫開著要一直畫：在機庫模式的 `useFrame` 裡每幀 `invalidate()`，或讓 `Scene` 分辨「鎖住的原因」。這個檔在 MW-21／MW-22 並行期間歸 MW-21，**MW-22 用 `invalidate()` 的做法，不改那個檔**。
- IRIS 的位置是相機 local 的偏移（`Guide.tsx` 的 `offset`）：機庫姿勢＝換一組偏移與縮放＋轉盤的 yaw，**不要動相機**。
- 換零件用到的 three 程式放 `src/life/scene/iris/`（ESLint 只允許 `src/life/scene/**` import three）。機庫的 DOM（`src/life/hangar/`）不可以 import three。
- `GuideGlb.tsx` 用 drei 的 `useGLTF`，同一個 URL 的 scene 是快取共用的——改材質是改到共用的那份，沒問題（全站只有一隻 IRIS），但零件 glb 的節點要 `clone()` 再掛（左右各一份）。

---

## 5. 彩蛋與成就（MW-23）

### 5.1 彩蛋清單（14 個）

程式來源：`EGGS`（名稱、模糊提示、找到後的說明、IRIS 的台詞、解鎖什麼、觸控版觸發方式、`static` 能不能觸發）。找到時一律：`lifeStore.findEgg(id)`（只算第一次，會自動解鎖並發 `egg:found`）→ 回饋動畫 → IRIS 說 `line` → 通知（§5.2）。

| # | id | 怎麼觸發 | 回饋 | 解鎖 | 手機 | static |
|---|---|---|---|---|---|---|
| 1 | `konami` | 鍵盤 ↑↑↓↓←→←→ B A（這段期間方向鍵**照常**跳站，不攔） | 曲速星線以彩虹色閃 1.5 秒（不動相機、不動 FOV）；`static`：HUD 框線彩虹掃一圈 | 尾跡「彩虹」 | 連點頂列 `ROY.DEV` 字標 7 下（2 秒內；第 1 下照常回起點） | ✓ |
| 2 | `dizzy` | 機庫裡一次拖曳把 IRIS 轉滿 3 圈（聽 `hangar:spin`） | 虹膜環亂轉、頭上繞三顆小星星 2 秒 | 掛件「小旗」 | 同 | — |
| 3 | `planet-knock` | 連點同一顆作品星球 7 下（每下間隔 < 1.5 秒；聽 `body:knock`） | 第 3、5 下星球抖一下；第 7 下整顆彈一下（`ease.spring`）、鎖定環變八角框、那顆星球的在地居民全部轉過來看你 | 塗裝「藍圖線框」 | 同（點星球本體，不是卡片） | — |
| 4 | `whale-song` | 游標停在星鯨身上 3 秒（`resident:hold`） | §2.3 的唱歌 | 天線「光環」 | 長按 3 秒 | — |
| 5 | `all-creatures` | 四種外星生物都點過（`met`） | 四張收集冊圖依序翻開的小動畫（在通知裡） | 翼板「鯨鰭」 | 同 | — |
| 6 | `all-locals` | 九顆作品星球的在地居民都點過（`PLANET_LOCAL_KINDS`） | 星圖上九顆星球的節點依序亮一次 | 推進器「衝壓引擎」 | 同 | — |
| 7 | `wave-back` | `flash` 事件中 2 秒內點那艘船或按 `G`（`encounter:end` 的 `answered`） | 船回「兩短一長」、陪飛 3 秒 | 天線「雙鞭天線」 | 點船或「打招呼」鈕 | — |
| 8 | `pip-friend` | 皮普連續跟 3 站沒被嚇跑（`pip:follow` 的 `stations ≥ 3`） | 皮普飛到 IRIS 背上坐下、冒一顆愛心形的光點 | 掛件「搭便車的皮普」（並自動裝上） | 同 | — |
| 9 | `night-sky` | 當地時間 00:00–04:59 來訪，停留滿 10 秒 | 特別天空：星雲與訊號站上空多兩條極光帶（青→紫的 additive 面片）、流星頻率 ×4；`static`：CSS 星空底多一層極光漸層 | 塗裝「極光」 | 同 | ✓ |
| 10 | `console` | 開 console 看到招呼（§5.3），輸入 `iris.hello()` | console 回一段 ASCII 的 IRIS＋一句話；畫面上 IRIS 的鏡頭變綠閃一下 | 塗裝「終端機綠」 | 在機庫把 IRIS 命名為 `SUDO`（不分大小寫） | ✓ |
| 11 | `hidden-lane` | 在訊號站（航程盡頭）繼續往下：4 秒內再滾 3 格／按 3 次 `↓` | IRIS 往訊號站後面那顆遠方恆星（`FAR_STAR`）的方向看 → 開一張小覆蓋層「深空信箱 DEEP FIELD」：一段給看到最後的人的感謝、這個網站用了什麼做的（技術一行）、彩蛋進度、回訊號站的按鈕 | 推進器「曲速線圈」 | 在訊號站到底後再往上滑 3 次（overscroll），或點那顆遠方恆星 | ✓（頁面到底後再按 3 次 `↓`） |
| 12 | `full-voyage` | 同一次造訪（不重新整理）14 站都到過，並抵達訊號站。跳站也算（重點是都看過） | 航段讀數變 `VOYAGE COMPLETE · 100%`、訊號站天線連發三道脈衝 | 塗裝「遠航金」 | 同 | ✓ |
| 13 | `captain-name` | 把 IRIS 命名為 `ROY`（不分大小寫） | IRIS 立正（機身回正、虹膜環停 0.5 秒） | —（只有成就） | 同 | ✓ |
| 14 | `lullaby` | 讓 IRIS 睡著（閒置 20 秒）後再睡滿 40 秒，然後動一下叫醒它（`iris:wake` 的 `sleptMs ≥ 40000`） | 睡著期間螢游群／皮普慢慢聚到它旁邊；醒來時伸展（翼板張開）、周圍的生物散開 | 翼板「太陽能板」 | 同 | — |

全部 14 個都找到：額外解鎖掛件「船長冠」（`ALL_EGGS_REWARD`），收集冊封面蓋一個 `ALL FOUND` 的章。

**回饋的實作備註（MW-23 做主體、MW-24 補完細節）**：
- `dizzy` 的三顆小星星、`pip-friend` 的愛心是 DOM（`.egg-iris`，跟著 3D 的 IRIS 的螢幕位置），不在 3D 裡。皮普不會真的坐到背上：改成 IRIS 頭上冒三顆愛心，掛件「搭便車的皮普」自動裝上。
- `planet-knock`：**母星也算**（`isKnockTarget`）。原因：目前這一站的作品星球整顆被「開案例」的鎖定環蓋住（點第一下就開案例，敲不到第二下），手機到站後星球在卡片後面；實際敲得到的是母星（桌機到站後）、遠處的鄰近星球、與飛近途中的星球（手機走這條）。星球本體在第 3、5、7 下抖一下（`scene/eggs` 照錨點位置找到引擎的天體 group，抖完放回原位）；從第 3 下起那顆星球附近的在地居民轉過來（用被點到的反應，不算打招呼）。
- `all-creatures`：通知小卡裡四張圖卡依序翻開；`all-locals`：`html.egg-starmap` 2.4 秒，星圖的作品子節點展開、九顆依序亮（手機的星圖是收起來的，看不到）。
- `night-sky`：極光之外有四顆輪流劃過畫面上緣的流星（一個 `LineSegments`）。
- `hidden-lane` 的「點遠方恆星」：只有在**飛進訊號站的那一段**點得到（到站後面板會蓋住那顆星，桌機與手機都一樣）；命中體 44px，`aria-hidden`（鍵盤使用者走「到底後再按 3 次 ↓」）。
- `full-voyage`：左下角讀數的最後一行用 CSS 蓋成 `VOYAGE COMPLETE · 100%` 6 秒（`html.egg-voyage`，不動 `Hud.tsx`）；手機沒有那一行座標，但航程那行還在。
- `captain-name`：IRIS 轉向訪客、挺直 1.4 秒（`guide.state.hangar.saluteAt`）；`lullaby`：睡著時螢游群往 IRIS 聚、皮普靠過來，醒來伸展 1.2 秒（`stretchAt`，機身拉長再彈回；沒有做翼板張開）。
- `low` tier 沒有 `GuideFx`／零件，但立正、伸展、星星、愛心照樣有；`static` 沒有 3D，這些都不出現（通知與 IRIS 的台詞還在）。

規則（**必須**）：
- 彩蛋不可以改變正常操作的結果：方向鍵照樣跳站、點星球照樣可以開案例、命名照樣存檔。觸發判定是「旁聽」。
- 回饋動畫 ≤ 2 秒、不鎖捲動、不擋面板（`hidden-lane` 的覆蓋層例外：它是訪客主動要的，可 `Esc` 關）。
- 不用音效（全站沒有聲音）。
- 不編數字：深空信箱裡的統計只放程式算得出來的（彩蛋進度、這次航程的站數），不寫「N 位訪客」這種沒有來源的數字。
- 測試用的覆寫：`?life-hour=<0–23>` 假裝現在幾點（MW-23 做）；`?debug=1` 時 `window.__life = { bus, store }`（MW-21 在 `residents/Dom.tsx` 掛，MW-22 並行期間需要就自己在 `hangar/Dom.tsx` 補同一行——重複賦值無害）。

### 5.2 通知與收集冊

**通知**（找到彩蛋時）：左下角航段讀數上方滑出一張 HUD 小卡（切角 8px、寬 ≤ 320px）：`// LOG +1` ＋彩蛋名稱＋「解鎖：〈零件名〉」；4 秒後自己收掉，可以點（開收集冊到那一格）。`role="status"`（`aria-live="polite"`）——這是全鏈唯一會被讀屏念出來的動態訊息。同時來兩個就排隊。`static`：一樣，只是沒有滑入動畫。

**入口**：
- 第一次找到任何彩蛋**之後**，航段讀數旁邊才出現一個小計數 `◈ 3/14`（`<button>`，`aria-label`＝「航行日誌：找到 3 個，共 14 個」）。還沒找到任何東西的訪客看不到它——不打擾。
- 機庫的「收集冊」分頁（一直都在，機庫本來就是主動打開的）。
- 快捷鍵 `L`；console `iris.logbook()`。

**收集冊「航行日誌 LOGBOOK」**（機庫面板的一個分頁，內容三段）：

| 段 | 內容 |
|---|---|
| 彩蛋 14 格 | 找到的：名稱、怎麼找到的（`found`）、日期、解鎖了什麼（點了跳到機庫那個選項）。沒找到的：`???`＋模糊提示（`hint`）；`static` tier 觸發不了的標「需要開啟動態」；觸控裝置顯示 `touch` 版的提示 |
| 居民圖鑑 19 格 | 遇過的：收集冊圖＋名稱＋一句介紹（`blurb`）。沒遇過的：圖的剪影（CSS `brightness(0)`＋強調色外框）＋「在〈區域名〉附近」 |
| 底部 | 進度條（`CountUp`）、「重新開始」（清進度與解鎖，要二次確認；`lifeStore.resetProgress()`） |

鍵盤可以走完每一格（格子是 `<button>` 或 `<li tabindex>`，有 `aria-label`）；這也是讀屏使用者知道「這個宇宙住了誰」的地方。

### 5.3 給工程師的 console 訊息

life 的彩蛋 chunk 載入時（閒置後，不在首屏）印一次：

```
   ◉ IRIS online.
   看原始碼的人你好。這個網站是 React 19 + three.js + GSAP 做的。
   試試 iris.help()
```

`window.iris`（不可列舉以外沒有特別保護）：`help()` 列出指令、`hello()` → 彩蛋 `console`、`hangar()` 開機庫、`logbook()` 開收集冊、`status()` 印目前的外觀與進度。字串用 `%c` 上青色。不印任何個資、金鑰、內部網址。

---

## 6. 技術與預算

### 6.1 資料夾與載入

```
src/life/
  types.ts  catalog.ts  bus.ts  store.ts  index.ts   ← MW-19（凍結）：共用介面
  LifeRoot.tsx                                        ← MW-19：DOM 的縫，已掛在 App.tsx
  residents/   Dom.tsx（預設匯出）、台詞泡泡、打招呼鈕、strings.ts、residents.css     ← MW-21
  scene/       index.tsx（預設匯出 <LifeScene tier>）、lanes.ts、behaviors/、residents/ ← MW-21（three 只能在 scene/ 裡）
  scene/iris/  外觀套用、零件換裝、機庫姿勢                                          ← MW-22
  scene/eggs/  極光、彩虹星線等彩蛋的 3D                                             ← MW-23
  hangar/      Dom.tsx（預設匯出：IRIS 按鈕＋lazy 的面板）、Panel.tsx、Schematic.tsx、hangar.css ← MW-22
  eggs/        Dom.tsx（預設匯出：偵測器＋通知＋計數）、Logbook.tsx、console.ts、detectors/ ← MW-23
src/assets3d/life/   index.ts（清單與載入 hook）                                      ← MW-20
public/models/life/  ships.glb creatures.glb locals.glb iris-parts.glb cards/*.webp   ← MW-20
tools/blender/life/  產生腳本                                                         ← MW-20
```

載入順序（**全部 lazy**，首屏不變）：

1. 入口 chunk 只多 `LifeRoot.tsx`（約 0.2 KB gz，已量：137.8 → 138.0 KB）。它等 `requestIdleCallback`（最晚 4 秒）才用 `import.meta.glob` 去載 `./{residents,hangar,eggs}/Dom.tsx`——**檔不存在就不載**，所以三張票誰先 merge 都不會壞、也都不用改 `App.tsx`。
2. 3D：`src/engine/scene/index.tsx` 裡加一行 `lazy(() => import('../../life/scene'))`，放在 `<Guide>` 後面、包 `Suspense`，`tier !== 'low'` 才不受限、`low` 掛簡化版（MW-21 加這一行；這是 MW-21 唯一可以動的引擎檔）。`src/life/scene/index.tsx` 再用 `import.meta.glob('./{iris,eggs}/index.tsx')` 掛 MW-22／MW-23 的 3D（檔不存在就不掛）。
3. 模型 pack 照 §3.1 的時機載；面板類（機庫 `Panel`、收集冊）第一次打開才載。

| chunk（gz） | 上限 | 誰 |
|---|---|---|
| 入口 chunk 增加 | ≤ 0.5 KB（總量仍 ≤ 160，目前 138.0） | MW-19（已完成） |
| `life/residents/Dom`（含共用的 catalog／bus／store） | ≤ 9 KB | MW-21 |
| `life/scene`（居民 3D，不含 three） | ≤ 22 KB | MW-21 |
| `life/hangar/Dom`（按鈕） | ≤ 2 KB | MW-22 |
| `life/hangar/Panel`＋`scene/iris`（打開才載） | ≤ 18 KB | MW-22 |
| `life/eggs/Dom`（偵測器＋通知） | ≤ 7 KB | MW-23 |
| `life/eggs/Logbook`（打開才載） | ≤ 8 KB | MW-23 |
| CSS | 各自的 chunk，合計 ≤ 6 KB | 各自 |

**實測（MW-24，2026-11-30，`npm run build` 的 gz）**：入口 138.47 KB（鏈開始前 137.8，+0.66）｜共用的 catalog＋bus＋store 9.73｜`residents/Dom` 1.74（含共用 11.5，超過 9 的上限，是文案量）｜`life/scene` 21.80（上限 22，**再加東西要先拆**）｜`hangar/Dom` 3.09（上限 2，多的是外觀解析與睡／醒事件）｜`hangar/Panel` 5.97＋`IrisLook` 2.28｜`eggs/Dom` 5.24｜`Logbook` 1.56、`DeepField` 1.05｜`scene/eggs` 2.4｜CSS 2.63＋2.05＋0.61＝5.3。

`catalog.ts` 原估 4 KB gz，**共用 chunk 實測 9.73 KB gz**（catalog＋bus＋store；19 種居民＋14 個彩蛋＋零件／塗裝的中英文案。MW-21 交接寫的 11.7 是把作品摘要的 `catalog` chunk 看成這一個；MW-24 接受這個數字：它不在首屏、閒置後才載），會被三個 Dom chunk 共用成一個共享 chunk——可以，但**不可以**被入口 import（`LifeRoot.tsx` 只 import `types`，那是型別，build 後消失）。

### 6.2 事件 bus（`src/life/bus.ts`）

```ts
import { life } from '../life'           // 路徑依所在位置
life.emit({ type: 'resident:poke', kind: 'whale', count: 1 })
const off = life.on('egg:found', (e) => …)   // 回傳取消函式
```

| 事件 | 誰發 | 什麼時候 |
|---|---|---|
| `resident:seen` `{kind}` | MW-21 | 某種居民第一次進到看得清楚的距離（每種每個 session 一次） |
| `resident:poke` `{kind, count}` | MW-21 | 點／輕觸／`G`。`count`＝對同一種連續點的次數 |
| `resident:hold` `{kind, ms}` | MW-21 | 游標停留／長按滿 3 秒（之後每秒再發一次，`ms` 累加） |
| `encounter:start`／`encounter:end` `{encounter, kind, answered}` | MW-21 | 近景事件開始／結束 |
| `pip:follow` `{stations}` | MW-21 | 皮普跟著到了一站 |
| `body:knock` `{body, count}` | MW-21（在 `life/scene` 裡聽天體的點擊；不改 `Bodies.tsx`——用 `BODY_ANCHORS` 的位置放一顆隱形的命中球） | 連點同一顆天體 |
| `hangar:open`／`hangar:close`／`hangar:spin` `{turns}` | MW-22 | 機庫 |
| `iris:change` `{appearance}` | `lifeStore`（自動） | 外觀變了 |
| `iris:sleep`／`iris:wake` `{sleptMs}` | MW-22（在 `Guide.tsx` 的狀態機切換處發） | IRIS 睡／醒 |
| `egg:found` `{egg, unlocks}` | `lifeStore.findEgg`（自動） | 第一次找到 |
| `logbook:open` | MW-23 | 收集冊打開 |

規則：發的人不管有沒有人聽；聽的人（MW-23）不 import 發的人的檔。每幀都發生的事不走 bus。要加事件：在 `LifeEvent` 加一個成員（先在板上問）。**記錄「遇過誰」是 MW-23 的事**（聽 `resident:poke` → `lifeStore.meet(kind)`）；MW-21 只發事件。

### 6.3 狀態 store（`src/life/store.ts`）

`localStorage` key `life-v1`，內容 `LifeState { v: 1, appearance, progress: { eggs, met, unlocked } }`。

| API | 用途 | 誰用 |
|---|---|---|
| `lifeStore.get()`／`subscribe(cb)` | 讀（React：`useSyncExternalStore(lifeStore.subscribe, lifeStore.get)`；3D：`subscribe` 後直接改材質，不進 state） | 全部 |
| `setAppearance(patch)`／`resetAppearance()` | 改外觀；鎖住或不存在的選項被忽略；自動存檔、發 `iris:change` | MW-22 |
| `isUnlocked(id)` | `'paint:gold'`、`'thruster:ramjet'`、`'trail:rainbow'` … | MW-22 |
| `meet(kind)`／`findEgg(id)`／`hasEgg(id)`／`resetProgress()` | 進度；`findEgg` 自動解鎖獎勵 | MW-23 |
| `sanitize(raw)`／`sanitizeName(raw)` | 清洗（純函式） | 測試 |

存檔壞掉、版本不合、無痕模式存不了：一律靜靜用預設值，不丟錯。跟既有的 `guide-muted`、`reduce-motion`、語言三個 key 互不相干。

### 6.4 效能預算（居民＋機庫＋彩蛋**加上去**的量；MW-24 量）

| 項目 | `high` | `mid` | `low` |
|---|---|---|---|
| draw calls 增加 | ≤ 18 | ≤ 10 | ≤ 4 |
| 三角面增加 | ≤ 45k | ≤ 20k | ≤ 1k |
| 每幀 CPU（居民更新） | ≤ 1.0 ms | ≤ 0.8 ms | ≤ 0.3 ms |
| 幀率（DESIGN §9.4 不變） | 60 | ≥ 50 | ≥ 30 |
| 全站合計仍須 | draw calls ≤ 150、三角面 ≤ 350k | 減半 | — |

**實測（MW-24，`node tools/perf/life-final.mjs`：14 站各停 3.5 秒，把居民層藏起來再讀一次取差值；結果 `docs/features/MW-24_life-final/report/budget.json`）**：

| 項目 | `high` | `mid` | `low` | |
|---|---|---|---|---|
| draw calls 增加（各站最大） | **+29**（星座站；其餘站 +6…+15） | **+23**（星座站；航跡 +15，其餘 +3…+8） | **+7**（訊號站；其餘 0…+5） | ✗ 超出 |
| 三角面增加（各站最大） | **+63.5k**（星座站） | +15.7k | 0 | high ✗ |
| 每幀 CPU（居民那一個 useFrame，中位數／最大） | 0.31／0.37 ms | 0.18／0.57 ms | 0.08／0.11 ms | ✓ |
| 幀率（整趟平均，CPU 1×／降速） | 60／59.4 | 59.9／55.2 | 60／48.7 | ✓ |
| 全站合計（到站時最大；整趟捲動時最大） | 108／119 calls、216k／239k | 101／112 calls、88k／101k | 62／68 calls、38k／44k | high ✓；mid 的 calls 在這條鏈之前就是 91（預算 75） |

**MW-26 之後（2026-11-30 重量）**：星鯨 17 → 10 個網格、皮普 5 → 2 個。high 的 draw calls 增加各站最大 **+17**（星座站 29→17、hypelink 21→15、小行星帶 18→15）✓；mid 最大 **+16**（星座站 23→16；航跡站 +15 不是星鯨）✗；low 不變 +7（圖卡另開票）✗；三角面不變（high +63.5k ✗）。幀率 60／59.4、59.9／55.8、60／46.6，CPU 中位數 0.30／0.16／0.09 ms，都達標。

MW-24 時的原因與處理：星鯨是 17 個分段網格（剛體分段＋6 片斑點各自一個 draw call）、皮普 5 個；`low` 的圖卡每張一個 sprite。要壓回預算得合併模型的靜態分段（重產 `creatures.glb`）與把圖卡改成一個 instanced quad，**MW-24 沒有做**（幀率與 high 的總量都在預算內），開了 MW-26。MW-25 把面數調高後 high 在星座站多 63.5k 三角面（原訂 45k）。

做法（**必須**）：
- 同一種居民一個 `InstancedMesh`（遠景 LOD 另一個）；群體一個 `Points`；所有居民的位置在**一個** `useFrame` 裡更新，不配置新物件（預先配置的 `Vector3`／`Matrix4`）。
- 有 clip 的（星鯨、皮普、近景的船）才是獨立物件＋`AnimationMixer`；instancing 的那些，「動作」用程式算（縮放、旋轉、頂點 shader 的時間 uniform），不用 clip。水母的脈動建議放 vertex shader（`onBeforeCompile` 加一個 `uTime`＋per-instance 相位）。
- LOD：遠景層固定用 `_LOD1`；中景居民離相機 > 45 單位切 `_LOD1`、> 120 不畫。
- 每幀的值不進 React state；hover 的居民變了才 setState（台詞泡泡、打招呼鈕）。
- 不加新的 npm 套件。不加後製。不用貼圖。
- 分頁不可見時 `frameloop='never'` 已經會停；case study 開著（`'demand'`）居民暫停。

### 6.5 無障礙（必須）

- canvas 仍是 `aria-hidden`：居民是裝飾。等價資訊在收集冊的居民圖鑑（名稱＋介紹）。
- 滑鼠能做的鍵盤都能做：點居民＝`G`／打招呼鈕；點 IRIS＝`H`／IRIS 按鈕；開收集冊＝`L`／計數鈕。新快捷鍵 `G`、`H`、`L`（跟既有的 ↑↓／PageUp／PageDown／Space／1–7／Home／End／Enter／Esc 不衝突）：焦點在 `input`／`textarea`／`contenteditable`、按著 Ctrl／Meta／Alt 時不作用。
- 新增的可聚焦元素：IRIS 按鈕、打招呼鈕（有居民才出現）、收集冊計數（找到過才出現）——都放在 HUD 的 tab 順序最後，不插進內容的閱讀順序；都有 `aria-label`、可見的焦點樣式（2px 青框，DESIGN §6.4）、命中區 ≥ 44×44px。
- 機庫與深空信箱是 `dialog`：焦點困住、`Esc` 關、關了焦點回原處。色票與零件是 `radiogroup`（方向鍵切換）。顏色不是唯一的資訊（每個色票有名稱文字）。
- 動態訊息只有彩蛋通知用 `role="status"`；居民台詞不念。
- `prefers-reduced-motion`（＝`static`）：沒有居民、沒有回饋動畫；機庫、收集冊、不需要 3D 的 6 個彩蛋（表中 ✓）照常。
- `tools/perf/a11y.mjs` 與 `checks.mjs` 要維持全過；MW-22／MW-23 各自把新的對話框加進 a11y 檢查。

### 6.6 測試

| 票 | 單元測試（vitest） | 腳本 |
|---|---|---|
| MW-19 | `src/life/life.test.ts`：清單一致性（每顆星球一種居民、每個鎖住的東西都有彩蛋解、字數上限）、bus、store（清洗、鎖住的選項、解鎖） | — |
| MW-20 | — | `node tools/blender/check.mjs`（加 life 規則） |
| MW-21 | `keepOut()`、航道與行為的純函式（位置連續、留在天體那一側）、tier 數量 | 截圖＋15 秒短片、`fps.mjs` |
| MW-22 | 外觀 → 材質參數的對照（純函式）、機庫的 reducer | `a11y.mjs`、截圖 |
| MW-23 | 每個彩蛋的偵測器（純函式／假事件） | `tools/perf/eggs.mjs`：Playwright 逐一觸發 14 個（用 `window.__life.bus.emit` 餵事件＋真的操作各至少一半） |

---

## 7. 檔案歸屬（摘要；完整表在 OWNERSHIP.md §5）

| 票 | 擁有 |
|---|---|
| MW-19 | `docs/redesign/LIFE.md`、`docs/redesign/life/**`、`src/life/{types,catalog,bus,store,index}.ts`、`src/life/LifeRoot.tsx`、`src/life/life.test.ts`、`src/App.tsx` 裡 `<LifeRoot />` 那一行、`eslint.config.js` 裡 `src/life/scene/**` 那一行 |
| MW-20 | `public/models/life/**`、`src/assets3d/life/**`、`tools/blender/life/**`；可改 `tools/blender/{iris.py,build.sh,check.mjs,README.md}`、重產 `public/models/guide/iris.glb`（只加 `CharmMount`）、`src/assets3d/dev/**`、`docs/redesign/assets-credits.md` |
| MW-21 | `src/life/residents/**`、`src/life/scene/**`（`scene/iris/`、`scene/eggs/` 除外）；`src/engine/scene/index.tsx`（只加掛 `LifeScene` 那幾行）；`docs/redesign/screens/life-residents-*` |
| MW-22 | `src/life/hangar/**`、`src/life/scene/iris/**`；`src/engine/scene/{Guide,GuideGlb,GuideFx}.tsx`、`src/engine/guide.ts`、`src/ui/Hud.tsx`（只改 IRIS 泡泡的名字顯示）；`docs/redesign/screens/life-hangar-*` |
| MW-23 | `src/life/eggs/**`、`src/life/scene/eggs/**`、`tools/perf/eggs.mjs`；MW-22 merge 之後可改 `src/life/hangar/` 加收集冊分頁；`docs/redesign/screens/life-eggs-*` |
| MW-24 | 前面都 merge 之後全部路徑；`docs/redesign/REPORT.md`、`docs/redesign/report/**` |

共用介面由誰定義：居民清單／零件清單／彩蛋清單／事件 bus／外觀與進度 store／DOM 的縫——**MW-19（已寫進 repo）**。資產清單（pack、節點、clip 的實際數字）——MW-20（`src/assets3d/life/index.ts`）。居民的 3D 掛載點——MW-21。IRIS 外觀怎麼套到模型——MW-22。

---

## 8. 各票的驗收重點

| 票 | 做到這些才算完 |
|---|---|
| MW-20 | §3 的四個 glb＋19 張圖都在、大小在上限內、`check.mjs` 過；每個節點／clip 的名字跟 `catalog.ts` 一字不差；IRIS 的 12 個零件在檢視頁掛上去截過圖（每槽一張）；`iris.glb` 多了 `CharmMount` 且原本的 clip 正常 |
| MW-21 | 從頭滑到尾每一區都看得到會動的居民（§2.2 的表）；8 顆星球的在地居民都點得到、有反應與台詞（中英）；第一次離開 origin 一定有船打招呼；面板上從來沒有居民壓著字（桌機＋手機各截 14 站）；`G` 與打招呼鈕可用；三個 tier 幀率達標；`static` 不載任何 life 的 3D（network 檢查） |
| MW-22 | 滑鼠／觸控／鍵盤（Tab＋Enter、`H`）都開得了機庫；四類都改得了、即時看到、重新整理還在、整趟航程（含尾跡）都套用；鎖住的選項看得到提示、選不了；還原預設；`Esc` 與焦點管理；`static` 版可用；首屏 JS 不增加 |
| MW-23 | 14 個彩蛋逐一觸發得到（`eggs.mjs`）、各自解鎖對的東西；通知不擋面板；收集冊看得到進度與模糊提示；計數入口在找到第一個之前不出現；方向鍵、點星球、命名的正常行為沒變；手機版觸發方式可用 |
| MW-24 | 整趟滑完不嫌吵（§2.5 的焦點預算實測）；§6.4 的預算實測；首屏 ≤ 160 KB；Lighthouse 手機 ≥ 90；WebKit／Firefox；報告頁列出 14 個彩蛋與觸發方式給使用者自己玩 |

---

## 9. 替使用者做的決定（可推翻）

| 決定 | 為什麼 | 想改的話 |
|---|---|---|
| 點 IRIS＝開機庫（不是 DESIGN §4.6 寫的開星圖） | 使用者原話就是「點擊太空船 → 改造」；星圖已經有兩個入口 | 改 MW-22 的按鈕行為 |
| 居民**不擋內容**優先於「熱鬧」：中近景只出現在天體那一側，到站 2.5 秒內不搶戲 | 讀者是發案者與面試官，內容讀不到就本末倒置 | 調 §2.5 的禁區比例與 §2.8 的數量 |
| 19 種居民（4 船＋4 生物＋11 在地），不是更多 | 資產預算剩 1.2 MB、每種都要有自己的行為才不像雜訊 | 加一種＝`catalog.ts` 一筆＋MW-20 一個模型 |
| 外星生物用**剛體分段**與程式動畫，不做骨架蒙皮 | 跟 IRIS 同一條 Blender 程式建模的路，做得好看的機率最高；instancing 也不能用骨架 | 星鯨想更柔軟可以之後單獨做蒙皮 |
| 機庫用**主畫面的 IRIS** 當預覽（鎖捲動、IRIS 飛到中央），不開第二個 canvas | 少一個 WebGL context、少一份模型；改完看到的就是航程中的那一隻 | — |
| 塗裝是 8 組預設配色，不給自由選色 | 每一組都保證好看、跟星球不打架；自由選色很容易選出看不見的 IRIS | 加一個色相滑桿是 MW-22 的延伸 |
| 14 個彩蛋，其中 13 個解鎖零件／塗裝／尾跡、6 個在 `static` 也能觸發 | 每個鎖住的東西都對到一個彩蛋，沒有找不到的鎖 | 增減改 `EGGS` |
| 不主動提示彩蛋；唯一的主動提示是 IRIS 在 origin 說一次「點我換塗裝」 | 機庫是使用者點名要的功能，要讓人知道它存在；其他的留給好奇的人 | 拿掉那句或多加提示 |
| 收集冊的入口在找到第一個彩蛋之前不顯示 | 「不打擾的成就面板」 | 改成一直顯示 |
| 深夜彩蛋用訪客的當地時間 00:00–04:59 | 不需要後端 | 改 `night-sky` 的時段 |
| 沒有音效 | 全站目前沒有聲音；自動播放的聲音對求職網站是扣分 | 另開票 |
| 進度只存 `localStorage`（不跨裝置、清快取就沒了） | 沒有後端；這是彩蛋不是帳號 | — |
| MW-19 除了型別還多寫了 bus、store、清單資料與 `LifeRoot` 這個縫（都有測試） | MW-21／MW-22 並行，MW-23 在它們之後：事件 bus 與 store 不先存在，兩邊會各寫一份或互相等；縫先開好，三張票都不必改 `App.tsx` | — |
