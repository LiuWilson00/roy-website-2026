# 改版驗收報告：ROY.DEV 2026「深空航行」

> MW-8 產出、MW-16 更新（2026-11-29）、**MW-24 更新（2026-11-30）：生態與彩蛋鏈 MW-19 … MW-25 的驗收在 §8**。改版鏈 MW-1 … MW-8 與優化回合 MW-9、MW-10、MW-12 … MW-17 都已併進 `redesign` 分支並推上 GitHub；`master`（正式站）沒有動。
> 圖文版（截圖、影片）：https://hub-share.roy-a7c.workers.dev/s/DDALJfhMcpwtzC-JMhWClw/ （原始檔 `docs/redesign/report/index.html`，MW-16 改成優化回合的版本）。

## 1. 現在的狀態

- **可以看了**：七個區域從頭滑到尾都能動，桌機、手機（模擬）、減少動態三種版本都完整，中英文都有。
- **還不能直接上線的原因只有內容**：`content-todo.md` 有 9 個要你拍板的決定（公司名稱、能不能列名、HypeLink 要不要換掉…），見 §5。不回答也能上線，現在的寫法都是保守的。
- **效能預算**：MW-9＋MW-17 之後手機 Lighthouse 效能 91–96（目標 80）、手機 LCP 1.66 秒（預算 2.5 秒）、TBT 180–324 毫秒。桌機 100。見 §4。
- **生態與彩蛋（MW-19 … MW-25，MW-24 收尾）**：宇宙裡多了 19 種居民（船、外星生物、每顆作品星球的在地居民）與七區各一場大型相遇；點 IRIS 進機庫可以換塗裝／零件／光色／名字；14 個彩蛋與收集冊。首屏 JS 沒有變大（138.5 KB）、三個 tier 幀率達標、Lighthouse 手機 93–96、WebKit／Firefox 巡迴 40／40。彩蛋清單與玩法、展示影片見 §8。
- **優化回合（MW-16 收尾）**：作品從 6 顆星球擴到 8 顆（Laushu、Virsody）；WebKit（Safari 引擎）與 Firefox 的自動巡迴全過；三個 tier 的幀率在 CPU 降速下都達標。見 §4.1、§4.2。剩實體手機與 VoiceOver 要你看（§6.1）。

## 2. Preview 與展示

| 項目 | 位置 |
|---|---|
| Vercel preview（`redesign` 分支，commit `5ef204b`） | https://roy-website-2026-git-redesign-roys-projects-72c2825d.vercel.app/ （這次部署的固定網址：https://roy-website-2026-aebifefpv-roys-projects-72c2825d.vercel.app/ ） |
| 展示影片（桌機 1280×720，英文，64 秒，中途打開 CADASU Pro 案例） | `docs/redesign/report/tour-desktop.mp4` |
| 展示影片（手機 390×844，中文） | `docs/redesign/report/tour-mobile.mp4` |
| **生態與彩蛋的展示影片**（桌機 1280×720，中文，97 秒：大型相遇 → 機庫改造 IRIS → 彩蛋 → 收集冊） | `docs/redesign/screens/life-tour.mp4`（`node tools/perf/life-tour.mjs` 重錄） |
| **生態與彩蛋的驗收頁**（影片、彩蛋清單與觸發方式、截圖、數字） | 連結見 §8 開頭（原始檔 `docs/redesign/screens/life-final-report.html`） |
| 每一站截圖（14 站 × 桌機／iPhone／Android／static，Chromium） | `docs/redesign/report/shots/<組>-<站>.jpg` |
| WebKit／Firefox 每一站截圖（14 站＋案例 × 桌機／手機寬度） | `docs/redesign/report/xbrowser/<瀏覽器>-<組>-<站>.jpg` |
| 分享卡片（OG 圖，1200×630） | `public/meta-preview.webp` |
| Lighthouse 完整報告 | `docs/redesign/report/lighthouse/{mobile,desktop}.report.html` |

**Preview 有 Vercel 的登入保護**：沒登入會被導去 vercel.com 登入（我這邊量不到線上版，也沒辦法替你確認畫面）。Vercel 回報這次部署成功（build 有過）。你用自己的 Vercel 帳號開就看得到；要給別人看，到 Vercel 專案的 Settings → Deployment Protection 關掉 preview 的保護或產生分享連結。

本機看：`npm ci && npm run dev` → http://localhost:5173 （`?debug=1` 開 debug 面板，`?tier=static` 看減少動態版，`#works/cadasu-pro` 直接開案例）。

## 3. MW-8 做了什麼

**效能**
- 首屏 JS 從 212 KB 降到 **155 KB gz**（預算 160）：case study 長文與完整素材清單拆出去（只在打開案例時載）；Hero 以外六個區域的 DOM 改成一個延後載入的 chunk；引擎排站只帶一張 6 筆的星球對照表。
- 3D 天體改成「飛到看得見的距離才掛」：一開場只編譯前兩區的 shader、只抓前兩區的模型。手機 Lighthouse 的主執行緒阻塞從 3.7 秒降到 0.6–0.75 秒，效能分數 44 → 73–78；桌機 82 → 99–100。
- 觸控裝置的 3D 晚 0.9 秒才開始載（先讓 Hero 的字出來）；`index.html` 有一行開機字樣，JS 跑完前畫面不是全黑。

**一致性**
- 各區自己定義的時長／easing／大標字級變數（`--mw7-*`、`--ui-*`）收成 `tokens.css` 的 `--dur-*`、`--ease-*`、`--t-sector`；七區的大標現在同一個字級（小行星帶原本小一號）。
- 清掉佔位時期留下的樣式；low tier 的星球海報照各自的取景半徑放大（有環的星球不再偏小）。
- Hero 的文字欄收窄，不再壓在母星上。

**手機**
- 修掉一個版面 bug：作品區最後一顆星球（HypeLink）的卡片在手機會被推出畫面上緣、蓋到頂列。
- IRIS 的對話泡泡在手機改成固定在底部（原本跟著 IRIS 跑，會蓋到頂列與面板標題）。
- 面板不會長到頂列底下（放不下就在面板裡捲）；按鈕、篩選標籤、清單連結的可點區域補到 44px。

**無障礙／SEO**
- 最淡的那級文字色（刻度、編號）從 `#5E6A80` 調亮到 `#7886A0`，對比 3.7 → 5.5（設計聖經 §6.1 的值跟著改了）。
- `<title>`、description 跟著語言切換；加了 canonical、OG／Twitter 卡片、JSON-LD（Person）、`robots.txt`、沒有 JS 時的履歷與聯絡連結；OG 圖換成新的 Hero 畫面。
- case study「上一個／下一個」不再疊瀏覽紀錄，Esc 或上一頁一次就回到航程。

**其他**
- 履歷 PDF：`npm run resume:pdf` 正常（中英各 2 頁）。修了一個小標題圓點在 macOS 預覽程式會變成方塊、蓋住第一個字的問題。
- 舊站的設計筆記搬到 `docs/legacy/`；`README.md` 改寫；下架舊縮圖 `public/images/portfolio/wanrui.png`（上面有客戶公司名）。
- 驗收工具 `tools/perf/`：巡迴截圖、行為檢查、Lighthouse、展示影片、OG 圖、入口 chunk 分析。

## 4. 效能數字

量測環境：本機 production build（`vite preview`），Lighthouse 12.8，Chromium headless＋本機 GPU。手機是 Lighthouse 預設的慢 4G＋CPU 4 倍降速。**不是線上版的數字**（preview 有登入保護）。

| 項目 | 預算 | 實測 | |
|---|---|---|---|
| Lighthouse 手機 Performance | ≥ 80（MW-24 的門檻 ≥ 90） | MW-24：93–96（見 §8.2）。MW-17 後 91–96；MW-9 後 81–84、之前 73–78 | ✓ |
| Lighthouse 手機 Accessibility／Best Practices／SEO | ≥ 95／—／≥ 95 | 100／100／100（MW-10 後） | ✓ |
| Lighthouse 桌機 Performance／Accessibility／BP／SEO | — | 100／100／100／100 | ✓ |
| LCP 桌機 | ≤ 1.8s | 0.37–0.41s | ✓ |
| LCP 手機 | ≤ 2.5s | 1.66s（之前 2.9–3.1s） | ✓ |
| CLS | ≤ 0.05 | 手機 0、桌機 0.004 | ✓ |
| TBT（代替 INP，實驗室量不到 INP） | — | 手機 0.18–0.32s（MW-17 前 0.92s）、桌機 0.003s | — |
| 首屏 JS（入口 chunk，gz） | ≤ 160 KB | 138.5 KB（MW-24；生態鏈之前 137.8，MW-17 拿掉 ScrollTrigger 前 155.5） | ✓ |
| 　緊接著非同步載的：其餘六區 DOM＋作品摘要 | — | 15.2＋11.9 KB | — |
| 3D chunk（gz） | ≤ 280 KB | 249 KB（＋glb 載入器 21 KB） | ✓ |
| 後製（只有 high） | ≤ 40 KB | 41.3 KB | ✗（超 1.3 KB） |
| 首屏 CSS（gz） | ≤ 20 KB | 13.7 KB（其餘六區另 5 KB） | ✓ |
| 首屏字體 | ≤ 150 KB | 109 KB（三支拉丁可變字體）；中文切片延後載 | ✓ |
| 3D 資產 | ≤ 2.5 MB | 1.87 MB（生態鏈之前 1.3；居民與零件 602 KB） | ✓ |
| case study 內容（打開才載，gz） | — | 66.5 KB（全部案例的全文與素材清單） | — |
| 幀率（high 60／mid ≥ 50／low ≥ 30） | | MW-24（有居民之後）CPU 降速：59.4／55.2／48.7，見 §8.2；之前 60／56.3／45.8（§4.2）；實體裝置還沒量 | ✓（模擬） |

手機 LCP 原本 85% 的時間在等 JS 跑完才畫第一個字（純前端渲染的結構問題）。MW-9 把 Hero 的字在 build 時寫進 index.html（`src/sectors/launch/staticHtml.ts`＋`vite.config.ts`），入口 JS 等靜態 Hero 被瀏覽器記成 LCP 之後才下載、執行，React 接手時不重播文字進場。MW-9 的量測是在機器負載很高（load 16–32）的時候跑的，數字偏保守。

行為檢查（`node tools/perf/checks.mjs`，結果在 `docs/redesign/report/checks.json`）15 項全過：英文版沒有殘留中文、切語言會換 `<html lang>`／title／description、Tab 順序與 focus 外框、數字鍵跳區、Enter 開案例／Esc 關、reduced-motion 不載 three、27 個案例在手機寬度都開得起來且圖片都有 alt 與寬高、SEO 靜態檔齊全。四組巡迴截圖 console 都沒有錯。無障礙檢查（`node tools/perf/a11y.mjs`）14 項全過。

### 4.1 跨瀏覽器（MW-16）

`npm run build && node tools/perf/xbrowser.mjs`（結果 `docs/redesign/report/xbrowser/xbrowser.json`）。Playwright 的 WebKit 27.2 與 Firefox 159，各跑桌機 1440×900 與手機寬度 390×844，每組 7 項：WebGL2 與 3D 畫布、載得起來、捲動推進航程、14 站第一次到站的標題進場（含 SplitText 拆字）、沒有橫向捲動、case study 覆蓋層的捲動鎖、console 沒有錯。**28／28 過**（加跑 Chromium 是 42／42）。

- 修了一個三個瀏覽器都有的 bug（`src/engine/hashRoute.ts`）：關掉 case study（Esc、關閉鈕、上一頁）後畫面會跳回作品區開頭。原因是 `history.back()` 的 hashchange 被當成深連結；Chromium 另外會自己捲到 `<section id="works">`。現在關案例留在原本的星球。
- 兩個瀏覽器都有 WebGL2；桌機自動判 high、手機寬度判 mid。Firefox 有一則「WebGL context was lost」警告，是 tier 探測用完丟掉的 context（`tier.ts`），不是錯。
- **量不到的**：headless 的 WebKit／Firefox 不畫 `backdrop-filter`（最小測試頁也一樣），截圖裡的面板沒有模糊；手機組是「手機寬度＋觸控」的桌機引擎，不是 iOS Safari。這些留給實機（§6.1）。

### 4.2 幀率（MW-16）

`npm run build && node tools/perf/fps.mjs`（結果 `docs/redesign/report/fps.json`）。Chromium headless＋本機 GPU，從頭等速滑到尾量每幀間隔；用 CDP 的 CPU 降速模擬較慢的裝置。

| tier | CPU | 預算 | 整趟平均 | 最慢的一區 | > 33ms 的幀 | draw calls／三角面 | |
|---|---|---|---|---|---|---|---|
| high（1440×900） | 1× | 60 | 60 | works 59.9 | 0% | 101／187k | ✓ |
| high | 2× | 60 | 59.2 | works 58.7 | 0.4% | | ✓ |
| mid（iPhone 14 尺寸） | 1× | ≥ 50 | 59.9 | works 59.8 | 0.1% | 91／83k | ✓ |
| mid | 4× | ≥ 50 | 56.3 | works 53.8 | 2.2% | | ✓ |
| low（Pixel 7 尺寸） | 1× | ≥ 30 | 60 | launch 60 | 0% | 59／42k | ✓ |
| low | 6× | ≥ 30 | 45.8 | works 39.4 | 6.6% | | ✓ |

限制：CPU 降速不會讓 GPU 變慢、headless 的 rAF 上限 60；量的時候機器負載 8–14，另一輪（負載 9–12）mid 4× 是 53.8、low 6× 是 40.2。mid 的 draw calls 91 超過 DESIGN.md §9.4 的預算（high 150 的一半＝75），幀率達標所以沒動。

## 5. 還要你補的（`docs/redesign/content-todo.md`）

不回答也能上線；下面是會影響「對外怎麼講」的幾題，其餘（各案的營運數字、年份確認）看原檔。

1. **HypeLink 要不要留在八顆星球裡？** 你的部分是兩天的 mini app＋付款串接；建議換成月半烘焙或 key-man（要改星球 id，是一張新票的量）。
2. **2026 這段經歷的公司名稱與職稱**：現在寫「CADASU／全端工程師」。
3. **能不能列名**：上流物業、全社區、月半烘焙、EduCraft、key-man、Ghost 目前都寫了名字（不放連結、截圖是 demo 資料）。
4. **Ghost 能講到多細**：現在不寫模型、供應商、內部模組名。
5. **營運數字**：八顆星球都缺（導入公司數、使用者數…）。現在畫面只顯示 repo 查得到的數字（commit、頁面數、測試檔數）。
6. **海運專案**：資料在 Windows 機器，目前沒有這個作品。
7. **網域**：canonical 與分享卡片的網址我寫的是 `https://roy-dev.com/`（照履歷 PDF 上的網址）。不是這個的話改 `index.html`。

## 6. 已知問題

| 問題 | 影響 | 後續 |
|---|---|---|
| ~~螢幕閱讀器在一般模式只讀得到目前這一站~~ | MW-10 已改：不在場的區域留在無障礙樹，焦點進去時航程跟著跳；Lighthouse a11y 100 | 完成（VoiceOver 實機還沒走） |
| 沒在實體手機、真的 Safari 上看過（WebKit／Firefox 的自動巡迴與模擬幀率 MW-16 做了） | 不確定 iOS Safari 的 blur、網址列伸縮、低階機降級是否正常 | MW-11（要你拿手機操作），重點見 §6.1 |
| 手機直式的經歷區：一條粗的航跡線斜穿過底部面板的文字（Chromium 有模糊所以淡一點，仍看得到） | 文字可讀性 | MW-18 |
| 作品卡旁邊的鄰近小星球會壓到卡片右緣的字（桌機，三個瀏覽器都一樣） | 小瑕疵 | MW-18 |
| mid tier draw calls 91（預算 75）；有居民之後到站時最多 101、整趟捲動時最多 112 | 模擬幀率達標（4× 降速 55.2） | 實機掉幀再處理；居民的部分見 §8.3 與 MW-26 |
| 居民多出來的 draw calls 超過 LIFE.md §6.4 的預算（星座站 high +29／mid +23，預算 18／10；low 最多 +7，預算 4） | 幀率達標、high 全站合計 119 ≤ 150 | 星鯨 17 個分段網格、皮普 5 個、low 的圖卡每張一個 sprite——要合併模型，開了 MW-26 |
| 「敲星球 7 下」的彩蛋敲不到目前這一站的作品星球（整顆被「開案例」的鎖定環蓋住；手機到站後星球在卡片後面） | 彩蛋 3 的觸發位置比設計窄 | MW-24 改成母星也算（桌機到站後直接敲）；作品星球要敲遠處的或飛近途中的（§8.4） |
| ~~手機的經歷區：航標被面板蓋住~~ | MW-13 已改：底部抽屜＋俯視往前飛的航跡，航標旁有年份標籤（`screens/trail-*-{before,after}.png`） | 完成 |
| ~~手機刻度尺的年份按鈕 30×44px~~ | MW-13 已改：按鈕本身 ≥ 44×44（寬度不到 360px 的手機刻度尺改橫向捲） | 完成 |
| ~~IRIS 沒有尾跡、掃描光錐、看游標；HUD 框線沒有連到星球的引線；舊專案共用七種抽象線框~~ | MW-14（IRIS 尾跡／光錐／看游標、HUD 引線、MorphSVG 轉場）與 MW-15（每個舊專案一張專屬插圖）已做 | 完成 |
| 後製 chunk 超預算 1.3 KB | 只有桌機高階才載 | — |
| ~~`public/images/portfolio/` 其餘舊縮圖還在~~ | — | MW-15 已刪（2.5 MB）；`resume.json` 的 thumbnail 改指 `public/media/projects/`，沒有公開素材的拿掉欄位 |

### 6.1 要你拿實體裝置看的（MW-11）

1. **iPhone Safari**：面板的毛玻璃模糊有沒有出來（自動測看不到）；網址列伸縮時版面不跳；開案例後背景不跟著捲、關掉後留在原本的星球。
2. **經歷區（手機直式）**：航跡線穿過面板文字的地方，字還讀不讀得清楚。
3. **Android Chrome（中低階機）**：`?debug=1` 看有沒有自動降到 low、幀率有沒有 30 以上（作品區最容易掉）。
4. **桌機 Safari／Firefox**：各區第一次滑到時的標題動畫、準星游標、面板模糊。
5. **VoiceOver**：從頭讀到尾，沒輪到的區域也讀得到；焦點移到別區時畫面跟著飛過去。

## 7. 上線步驟

1. 看 preview（或本機 `npm run dev`），回答 §5 你在意的題目；要改的文案改在 `src/content/`、`src/data/resume.json`，改完 `npm run content:check && npm run build`。
2. 確認網域：`index.html` 裡的 `https://roy-dev.com/`（canonical、`og:url`、`og:image`、JSON-LD）。
3. 合併（`master` 一推就是正式站）：
   ```bash
   git checkout master && git pull
   git merge --no-ff redesign      # 舊站的 src/components、src/particles 會被刪掉，是預期的
   npm ci && npm run lint && npm test && npm run build
   git push origin master
   ```
4. 上線後用正式網址跑一次 `node tools/perf/lighthouse.mjs https://<網域>/`，並用 LINE／Slack 貼一次網址確認分享卡片有圖。
5. 要退回：在 Vercel 把上一個 production 部署 Promote 回來（不用動 git）。

## 8. 生態與彩蛋驗收（MW-19 … MW-25，MW-24 收尾，2026-11-30）

> 圖文版（展示影片、彩蛋清單與玩法、截圖）：https://hub-share.roy-a7c.workers.dev/s/TI5KFT177qQXwi42qHlCig/ （原始檔 `docs/redesign/screens/life-final-report.html`）。
> 設計：`docs/redesign/LIFE.md`（MW-24 把跟程式不一致的地方更新了：大型相遇、pack 上限、實測預算）。各票的交接在 `docs/features/MW-<n>_*/handoff.md`。

### 8.1 多了什麼

- **宇宙居民**（MW-20／21／25）：19 種——船 4（貨船、偵察機、補給艦、殖民船）、外星生物 4（星鯨、光水母、螢游群、皮普）、在地居民 11（8 顆作品星球各一種＋發射平台、小行星帶、訊號站）。遠景有船隊走航道，中景看得清楚的可以點（hover 出鎖定框、點一下有反應與台詞、`G` 鍵或「打招呼」鈕），七個區域各有一場大型相遇。面板那一側是禁區；曲速、跳站、開案例／機庫時全部淡出。
- **IRIS 機庫**（MW-22）：點 IRIS（或 `H`）→ 塗裝 8 種、零件 4 槽、光色、尾跡、命名；主畫面即時預覽、存 `localStorage`、整趟航程套用。
- **彩蛋**（MW-23）：14 個（清單與觸發方式在圖文版與 §8.4）；找到第一個之後才出現 `◈ n/14` 計數，按 `L` 開收集冊（彩蛋 14 格＋居民圖鑑 19 格）。每個彩蛋解鎖一個機庫的零件／塗裝／尾跡。
- **MW-24 補的**：彩蛋回饋的細節（暈眩的三顆星、皮普的愛心、立正、睡醒伸展、四張圖卡翻開、星圖八顆節點依序亮、VOYAGE COMPLETE 讀數、極光裡的流星、星球本體抖動與居民轉頭、點遠方恆星開深空信箱）；小行星帶的綠色楔形（§8.3）；通知會避開 IRIS 與它的對話泡泡；窄螢幕收集冊改一欄；「打招呼」鈕的無障礙名稱。

### 8.2 驗收結果

全部對 production build（`npm run build` → `vite preview`）跑。機器負載 18–26（別的程式在吃 CPU），量測一次只跑一個。

| 項目 | 結果 | 怎麼跑 |
|---|---|---|
| lint／build／單元測試 | 全過；vitest 190／190 | `npm run lint && npm run build && npm test` |
| 行為檢查（i18n、鍵盤、reduced-motion、27 個案例、SEO） | 15／15 | `node tools/perf/checks.mjs` |
| 無障礙（含機庫、收集冊、深空信箱的對話框與焦點） | 32／32 | `node tools/perf/a11y.mjs` |
| 彩蛋：14 個逐一觸發、解鎖對的東西、通知、計數、收集冊；桌機＋手機＋static；回饋細節 12 項 | 56／56 | `node tools/perf/eggs.mjs` |
| 居民：14 站都看得到、面板上沒有居民壓字、8 顆星球的在地居民點得到與台詞、`G`、第一次打招呼；桌機＋iPhone＋Android＋static | 149／149（50＋49＋48＋2） | `node tools/perf/life-residents.mjs` |
| 小行星帶：綠色光束、大型相遇時不壓面板與被選中的石頭 | 5／5 | `node tools/perf/life-final.mjs` |
| 跨瀏覽器：WebKit 27.2＋Firefox 159 × 桌機／手機寬度，每組 10 項（原本 7 項＋居民看得到、機庫開關與存檔、彩蛋觸發） | 40／40 | `node tools/perf/xbrowser.mjs` |
| 首屏 JS（入口 chunk） | 138.47 KB gz（預算 160；生態鏈之前 137.8） | build 輸出 |
| Lighthouse 桌機 | 100／100／100／100，LCP 0.41 秒 | `node tools/perf/lighthouse.mjs` |
| Lighthouse 手機（慢 4G＋CPU 4×） | Performance 93–96（門檻 90）；a11y／BP／SEO 100／100／100；LCP 1.66 秒、CLS 0.005 | 同上；見下方說明 |
| 幀率（整趟等速滑，CPU 1×／降速） | high 60／59.4（2×）、mid 59.9／55.2（4×）、low 60／48.7（6×），都達標 | `node tools/perf/fps.mjs` |
| 居民更新的每幀 CPU（中位數） | high 0.31 ms／mid 0.18／low 0.08（預算 1.0／0.8／0.3） | `life-final.mjs`（`?debug=1` 的 `__lifeCpu`） |
| 居民多出來的 draw calls | MW-26 合併星鯨／皮普的網格後：high 最多 +17 ✓、mid +16、low +7（預算 18／10／4；MW-24 時 +29／+23／+7），見 §8.3 | 同上（把居民層藏起來取差值） |
| 3D 資產 | `public/models/` 1.87 MB（上限 2.5）；居民與零件 602 KB（上限 690） | `node tools/blender/check.mjs` |

**Lighthouse 手機的數字**：這輪跑了 六次：72、96、96、95、93、93（中位數 94；扣掉 72 那一次是 93–96）。72 那一次 TBT 1.37 秒，是量的當下機器負載 24–26 造成的（同一個 build 緊接著重跑就回到 95–96，TBT 0.13–0.19 秒）；取中位數。居民、機庫、彩蛋的程式都在頁面閒下來之後才載，不在首屏。

**幀率的限制**（跟 §4.2 一樣）：headless Chromium＋本機 GPU，CPU 降速不會讓 GPU 變慢，rAF 上限 60。mid 在 4× 降速下訊號站那一段平均 46.1（整趟 55.2）；low 在 6× 降速下最慢的一區（訊號站）40.4。實體手機還沒量。

### 8.3 修掉的與沒修的

- **小行星帶左下角的綠色楔形**（總管在 `screens/life-refine-after-setpiece-belt.jpg` 看到的）：不是船也不是大型相遇，是**訊號站那道綠色訊號光束**（`src/sectors/signal/Scene.tsx`，長 150 單位、朝來船的方向左右掃）。在小行星帶時它的遠端剛好掃過相機旁邊，就變成一大片壓到面板的楔形。現在離鏡頭太近的那一段會淡掉、還沒進訊號站那一區時亮度減半且掃的幅度收小。綠色像素佔畫面從約 8% 降到 0.1%（`life-final.mjs` 取 9 張、涵蓋一整輪掃動）。
- **大型相遇時的水母群**：面板與石頭是 DOM、本來就畫在 3D 上面，所以蓋不到；另外加了一條——被選中的那顆石頭周圍，中景／近景的居民會淡出，不會貼在它後面。
- **彩蛋 3「有人在家嗎」實際上敲不到**：MW-23 的驗收是用事件餵的，沒發現目前這一站的作品星球整顆被「開案例」的鎖定環蓋住（點第一下就開案例），手機到站後星球又在卡片後面。現在母星也算（桌機到母星站直接連點 7 下），而且連敲途中螢游群追著游標聚過來也不會把點擊接走；驗收改成真的用滑鼠／觸控點。作品星球仍然可以敲：遠處看得到的鄰近星球，或飛近途中的那一顆（手機走這條）。
- **居民的 draw call 超出「增加量」的預算**（沒修）：星鯨是 17 個分段網格、皮普 5 個，low 的圖卡每張一個 sprite。幀率達標、high 的全站合計 119 也在 150 以內，所以這張票沒有動模型；要壓回去得在 Blender 腳本合併靜態分段、重產 `creatures.glb`，另開了 MW-26。
- **手機直式**：到站後卡片幾乎蓋滿畫面，居民與大型相遇主要在兩站之間（飛近）那一段看得到，是 MW-21 起就定的取捨（內容優先）。

### 8.4 彩蛋清單（給你自己玩）

想重玩：機庫 → 收集冊分頁最底下有「重新開始」；或 console 輸入 `localStorage.removeItem('life-v1')` 再重新整理。

| # | 彩蛋 | 桌機怎麼觸發 | 手機 | 解鎖 |
|---|---|---|---|---|
| 1 | 作弊碼 | 鍵盤 `↑↑↓↓←→←→ B A` | 2 秒內連點左上角 ROY.DEV 字標 7 下 | 尾跡「彩虹」 |
| 2 | 頭好暈 | 機庫裡一次拖曳把 IRIS 轉滿 3 圈 | 同 | 掛件「小旗」 |
| 3 | 有人在家嗎 | 到母星站，連點母星 7 下（每下間隔 1.5 秒內） | 飛向任一顆作品星球的途中（卡片還沒出現）連點它 7 下 | 塗裝「藍圖線框」 |
| 4 | 鯨歌 | 星座站：游標停在星鯨身上 3 秒 | 長按星鯨 3 秒 | 天線「光環」 |
| 5 | 生物學家 | 星鯨、光水母、螢游群、皮普都點過 | 同 | 翼板「鯨鰭」 |
| 6 | 在地通 | 八顆作品星球旁的在地居民都點過（或按 `G`） | 「打招呼」鈕 | 推進器「衝壓引擎」 |
| 7 | 禮尚往來 | 有船飛到旁邊對你閃燈時 2 秒內點它或按 `G`（第一次離開母星一定會遇到一次） | 點船或「打招呼」鈕 | 天線「雙鞭天線」 |
| 8 | 小跟班 | 航跡區之後皮普會跟在 IRIS 後面；讓牠連跟 3 站，不要點牠、游標不要快速掃過牠 | 同 | 掛件「搭便車的皮普」 |
| 9 | 夜貓航班 | 當地時間 00:00–04:59 來訪停 10 秒（白天想看：網址加 `?life-hour=2`） | 同 | 塗裝「極光」 |
| 10 | 同行 | F12 console 輸入 `iris.hello()` | 機庫把 IRIS 命名為 `SUDO` | 塗裝「終端機綠」 |
| 11 | 未登記航線 | 滑到最底後 4 秒內再滾 3 格或按 3 次 `↓`；或飛進訊號站途中點那顆一閃一閃的遠方恆星 | 到底後再往上滑 3 次 | 推進器「曲速線圈」 |
| 12 | 全程航行 | 同一次造訪 14 站都到過、停在訊號站 | 同 | 塗裝「遠航金」 |
| 13 | 船長的名字 | 機庫把 IRIS 命名為 `ROY` | 同 | （成就） |
| 14 | 充電中 | 不動 20 秒讓 IRIS 睡著，再等 40 秒，捲動一下叫醒它（只動滑鼠不算） | 同 | 翼板「太陽能板」 |

14 個都找到：掛件「船長冠」、收集冊封面蓋 `ALL FOUND`。減少動態（static）版能觸發的是 1、9、10、11、12、13。

### 8.5 還要你看的

1. **實體手機**（§6.1 的清單再加）：居民在手機上的密度與幀率、機庫的觸控拖曳、彩蛋的觸控版（連點字標、長按星鯨、到底後上滑）。自動測只有模擬。
2. **真的 Safari**：自動巡迴用的是 Playwright 的 WebKit（headless 不畫 `backdrop-filter`）。
3. 機庫裡目測的數值（暗幕 0.68、IRIS 的大小與角度）、預設尾跡「青＝跟著區域強調色」，看了要改再說（MW-22 的假設）。
