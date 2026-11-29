# MW-24 生態與彩蛋收尾 — 交接

驗收報告（影片、彩蛋清單與玩法、截圖、數字）：https://hub-share.roy-a7c.workers.dev/s/TI5KFT177qQXwi42qHlCig/ （原始檔 `docs/redesign/screens/life-final-report.html`）。完整數字與已知問題：`docs/redesign/REPORT.md` §8。

## 2026-11-30 MW-24 任務鏈（最後一張）
- 做了：（`feat/MW-24`，`9255f22..HEAD`）
  - **小行星帶的綠色楔形**：是訊號站的綠色訊號光束（`src/sectors/signal/Scene.tsx`）在小行星帶掃過相機旁邊，不是船也不是大型相遇。加了「離鏡頭太近淡掉」（`uNear`：在訊號站那一區 14–46 單位、還在小行星帶時 30–70）＋還沒進那一區時亮度與掃幅減半。
  - **被選中的石頭**：`bridge.state.avoid`（`residents/Dom.tsx` 每 300ms 量 `.belt-rock.is-on`）→ `scene/index.tsx` 讓中景／近景居民在它周圍淡出。
  - **MW-23 後續的彩蛋回饋**全補：dizzy 三顆星、pip-friend 愛心（DOM `.egg-iris`，跟著 `useBodyAnchor('guide')`）；captain-name 立正、lullaby 伸展（`guide.state.hangar.saluteAt／stretchAt`，`Guide.tsx`）；lullaby 睡著時螢游群往 IRIS 聚、皮普靠過來（`creatures.ts`、`near.ts`）；all-creatures 四張圖卡翻開、all-locals 星圖節點（`html.egg-starmap`）、full-voyage 讀數（`html.egg-voyage`，純 CSS、沒動 `Hud.tsx`）；night-sky 流星、planet-knock 星球本體抖動（`scene/eggs/index.tsx`）＋在地居民轉頭（`interaction.ts`）；hidden-lane 點遠方恆星（`eggFx.star`＋`.egg-star`）。
  - **彩蛋 3 實際敲不到**（MW-23 用事件餵沒發現）：目前這一站的作品星球被 `.works-lock` 蓋住、手機被卡片蓋住。改成母星也算（`detectors.ts` 的 `isKnockTarget`）、連敲途中優先算敲門（螢游群會追游標過來把點擊接走）、文案與 `touch` 提示更新、驗收改成真點擊。
  - 通知小卡避開 IRIS 與對話泡泡（`--egg-lift`）、避開進場到一半的面板；手機開機庫時通知縮成一行；窄螢幕收集冊一欄；「打招呼」鈕的無障礙名稱（Lighthouse `label-content-name-mismatch`）。
  - 驗收工具：新的 `tools/perf/life-final.mjs`（小行星帶＋LIFE §6.4 預算）、`tools/perf/life-tour.mjs`（展示影片）；`eggs.mjs` 加 FX 檢查與真點擊；`xbrowser.mjs` 每組加 3 項 life 檢查；`life-residents.mjs` 加打招呼鈕名稱。
  - 文件：`LIFE.md`（§2.2.1 大型相遇、§3.1／§3.2 上限、§5.1 回饋備註、§6.1／§6.4 實測）、`REPORT.md` §8、報告頁。
- 怎麼跑／怎麼測：
  - `npm run lint && npm run build && npm test`（190）
  - `node tools/perf/checks.mjs`（15）、`a11y.mjs`（32）、`eggs.mjs`（56）、`life-residents.mjs`、`life-final.mjs`（小行星帶 5 項 pass；預算 4 項 warn＝已知超標）、`xbrowser.mjs`（40）、`fps.mjs`、`lighthouse.mjs`、`life-tour.mjs`
  - debug（`?debug=1`）新增：`__lifeCpu()`（居民那個 useFrame 的每幀毫秒）、`__lifeOff(true|false)`（藏起居民層，量 draw call 差值）、`__eggFx`、`__guide`、`__anchors`
- 替使用者做的假設：
  - 居民 draw call 增加量超出 LIFE §6.4（星座站 high +29／mid +23、low +7）**沒有修**：幀率達標、high 全站 119 ≤ 150；要合併模型分段，開了 MW-26。`life-final.mjs` 把這幾項記成 warn 而不是 fail。
  - 彩蛋 3 改成母星也算，而不是讓「點目前這顆星球」不開案例（LIFE §5.1 的硬規則：彩蛋不可以改變正常操作）。
  - 「點遠方恆星」只在飛進訊號站那一段出現（到站後被聯絡面板蓋住）；命中體 `aria-hidden`、不進 Tab 順序（鍵盤走「到底後按 3 次 ↓」）。
  - 訊號站光束在小行星帶看過去變淡是刻意的（原本 MW-7 的設計是「還在遠處時左右掃」）；進到訊號站那一區後恢復原本的亮度，只有貼近鏡頭 14 單位內的那段淡掉。
  - 皮普沒有真的坐到 IRIS 背上（改成愛心＋自動裝掛件）；伸展沒有翼板張開（機身拉長再彈回）。
  - Lighthouse 手機有一次 72（機器負載 24–26 時 TBT 1.37 秒），當成離群值，取其餘幾次的中位數。
  - 展示影片裡的大型相遇用 `__lifeSetpiece` 直接觸發（平常要等時機）。
- 後面的人要知道：
  - `src/life/scene` chunk 21.80 KB gz（上限 22）：再加東西前先拆（例如把 `setpieces.ts` 拆成 lazy）。
  - `eggs/Dom.tsx` 的 debug hook 與 `scene/index.tsx` 的 `__lifeOff` 只在 `?debug=1` 掛。
  - 同一個 worktree 跑驗收腳本時不要同時 build（會蓋掉 `dist`）；量測（fps、Lighthouse）一次只跑一個。半夜跑腳本要帶 `life-hour=12`。
  - `xbrowser.mjs` 的彩蛋檢查在巡迴 14 站之後，計數不是 1/14（全程航行已經先拿到）。
- 還沒做到的：
  - 實體手機、真的 Safari、VoiceOver 都沒測（自動測只有模擬）。
  - MW-26：居民 draw call 壓回預算。
  - MW-22 後續（塗裝掃描線、舊零件淡出、關閉的退場動畫、轉盤慣性、重新整理後外觀晚 1–4 秒才套上、自由選色）與 MW-25 後續（量測線的尺寸數字、中景 LOD、燈籠船停靠、單據翻面）沒有做：都是外觀細節，不影響驗收，留在各自單子的「後續」。
