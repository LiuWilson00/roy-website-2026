# 改版驗收報告：ROY.DEV 2026「深空航行」

> MW-8 產出、MW-16 更新（2026-11-29）。改版鏈 MW-1 … MW-8 與優化回合 MW-9、MW-10、MW-12 … MW-17 都已併進 `redesign` 分支並推上 GitHub；`master`（正式站）沒有動。
> 圖文版（截圖、影片）：https://hub-share.roy-a7c.workers.dev/s/DDALJfhMcpwtzC-JMhWClw/ （原始檔 `docs/redesign/report/index.html`，MW-16 改成優化回合的版本）。

## 1. 現在的狀態

- **可以看了**：七個區域從頭滑到尾都能動，桌機、手機（模擬）、減少動態三種版本都完整，中英文都有。
- **還不能直接上線的原因只有內容**：`content-todo.md` 有 9 個要你拍板的決定（公司名稱、能不能列名、HypeLink 要不要換掉…），見 §5。不回答也能上線，現在的寫法都是保守的。
- **效能預算**：MW-9＋MW-17 之後手機 Lighthouse 效能 91–96（目標 80）、手機 LCP 1.66 秒（預算 2.5 秒）、TBT 180–324 毫秒。桌機 100。見 §4。
- **優化回合（MW-16 收尾）**：作品從 6 顆星球擴到 8 顆（Laushu、Virsody）；WebKit（Safari 引擎）與 Firefox 的自動巡迴全過；三個 tier 的幀率在 CPU 降速下都達標。見 §4.1、§4.2。剩實體手機與 VoiceOver 要你看（§6.1）。

## 2. Preview 與展示

| 項目 | 位置 |
|---|---|
| Vercel preview（`redesign` 分支，commit `5ef204b`） | https://roy-website-2026-git-redesign-roys-projects-72c2825d.vercel.app/ （這次部署的固定網址：https://roy-website-2026-aebifefpv-roys-projects-72c2825d.vercel.app/ ） |
| 展示影片（桌機 1280×720，英文，64 秒，中途打開 CADASU Pro 案例） | `docs/redesign/report/tour-desktop.mp4` |
| 展示影片（手機 390×844，中文） | `docs/redesign/report/tour-mobile.mp4` |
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
| Lighthouse 手機 Performance | ≥ 80 | 91–96（MW-17 後；MW-16 重跑 91。MW-9 後 81–84、之前 73–78） | ✓ |
| Lighthouse 手機 Accessibility／Best Practices／SEO | ≥ 95／—／≥ 95 | 100／100／100（MW-10 後） | ✓ |
| Lighthouse 桌機 Performance／Accessibility／BP／SEO | — | 100／100／100／100 | ✓ |
| LCP 桌機 | ≤ 1.8s | 0.37–0.41s | ✓ |
| LCP 手機 | ≤ 2.5s | 1.66s（之前 2.9–3.1s） | ✓ |
| CLS | ≤ 0.05 | 手機 0、桌機 0.004 | ✓ |
| TBT（代替 INP，實驗室量不到 INP） | — | 手機 0.18–0.32s（MW-17 前 0.92s）、桌機 0.003s | — |
| 首屏 JS（入口 chunk，gz） | ≤ 160 KB | 137.8 KB（MW-17 拿掉 ScrollTrigger 前 155.5） | ✓ |
| 　緊接著非同步載的：其餘六區 DOM＋作品摘要 | — | 15.2＋11.9 KB | — |
| 3D chunk（gz） | ≤ 280 KB | 249 KB（＋glb 載入器 21 KB） | ✓ |
| 後製（只有 high） | ≤ 40 KB | 41.3 KB | ✗（超 1.3 KB） |
| 首屏 CSS（gz） | ≤ 20 KB | 13.7 KB（其餘六區另 5 KB） | ✓ |
| 首屏字體 | ≤ 150 KB | 109 KB（三支拉丁可變字體）；中文切片延後載 | ✓ |
| 3D 資產 | ≤ 2.5 MB | 1.1 MB | ✓ |
| case study 內容（打開才載，gz） | — | 66.5 KB（全部案例的全文與素材清單） | — |
| 幀率（high 60／mid ≥ 50／low ≥ 30） | | Chromium 模擬 CPU 降速：60／56.3／45.8，見 §4.2；實體裝置還沒量 | ✓（模擬） |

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
| mid tier draw calls 91（預算 75） | 模擬幀率達標 | 實機掉幀再處理 |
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
