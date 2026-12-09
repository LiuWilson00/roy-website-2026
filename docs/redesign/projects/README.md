# 作品事實表索引（MW-2）

每個作品一份 `<slug>/facts.md`（格式見 DESIGN.md §7），素材清單在 `src/content/media/<slug>.ts`，檔案在 `public/media/projects/<slug>/`。**slug 已定，不再改**。
本機其餘專案的調查（收／不收的理由）在 [`_survey.md`](./_survey.md)。素材總覽（給人看的）：https://hub-share.roy-a7c.workers.dev/s/H7KvuYd7pMK7Qse6IEXt3g/

「素材」欄：數字＝截圖張數，▶＝錄影支數，✎＝標 `needsIllustration: true`（要 MW-6 畫）。每一份 facts 都另外寫了給 MW-6 的插圖說明。

## Featured 候選（DESIGN.md §4.4 的六顆）

| slug | 作品 | 素材 | 可公開 | facts 建議 | 文案一定要知道的 |
|---|---|---|---|---|---|
| `cadasu-pro` | CADASU Pro（桌面版） | 4 ▶1 | masked | featured | 使用者是 commit 最多的作者（三個身分 7,893／21,484，含 merge）。repo 是淺複製，起始日與總數查不到。「CADASU v3」這個叫法 repo 裡沒有。產品只有淺色主題 |
| `cadasu-saas` | CADASU v2（SaaS，代號 OSLO） | 6 ▶1 | masked | featured | 使用者**只在 2026-02～09 參與**（前端 302／2,380、後端 330／3,086）；2024-08 起的核心 AI 管線不是他做的。六張截圖只有 `access-control` 是他負責的模組 |
| `ghost` | Ghost Desktop／Agar | 6 ▶2 | masked | featured（可降 archive） | 使用者是**貢獻者**不是主要作者（Agar 59／6,399；ghost-desktop 86 個都在功能分支；shifu 0）。Ghost Desktop 與 Agar 是同一產品的兩代。產品文件規定不對外講架構、模型、供應商。`machining-toolpath` 與 `flow-toolpath` 拍的是 shifu（不是他寫的） |
| `ceg-community` | 全社區（住戶端 App） | 6 ▶1 | masked | featured | 使用者做的是**住戶端**（CEG-web 287／304、CEG-app 28／38）；管理後台是別人的 repo。全部是手機畫面，沒有橫式截圖 |
| `shangliu` | 上流物業 UpperClass | 6 ▶1 | masked | featured | git 幾乎全是使用者一人；主任務是前端＋自建開發用後端，**正式後端是對方團隊的**。停在 2026-08 驗收，是否上線待確認。截圖上有品牌名與 logo |
| `hypelink` | HypeLink | 6 ▶1 | public（待確認） | **archive** | 第一代（`ton2024`）使用者 18／93 commit，全在 2024-06-01～02，做 mini app 與 TON Connect；3D 引擎與品牌頁是別人寫的。現行平台（2025–2026）他做了金流與 DB migration，但這次沒截 |

| `window-seat` | Window Seat（AI 開發工作流 hub，MW-30 加） | 4 ✎ | public | featured | 個人專案；截圖全部是虛構示範資料；repo 私有、先不放連結；數字口徑見 facts「不可宣稱」 |

## 其他本機專案（調查後挑出的）

| slug | 作品 | 素材 | 可公開 | facts 建議 | 備註 |
|---|---|---|---|---|---|
| `moonhalf` | 月半烘焙線上訂購 | 6 ▶1 | masked | **featured 候選** | 一人完成的完整電商。要升 featured 得先加星球（`BodyId`＋`voyage.ts`，先在板上問）。店名能否公開待確認 |
| `educraft` | 數位教科書編輯平台 | 4 ▶1 | masked | archive | 156／158 commit 的多畫布編輯器。不要提出版社；「EduCraft」這個名字能否公開待確認 |
| `key-man` | key-man（AI 幫忙打 ERP 單） | 3 ▶1 | masked | archive | Rust＋Tauri＋MCP，888／889 commit。03、04 來源解析度不足，略軟。可併入 Ghost |
| `bocchi-rock` | 語音做歌 app | ✎ | masked | archive | 名稱借用動畫，對外是否改名待確認 |
| `lonely-island` | Lonely Island 活動網站 | 3 | public | archive | 主視覺插畫的授權待確認 |
| `maritime` | 海運專案 | ✎ | anonymous（暫定） | archive | **本機沒有任何資料，待使用者提供**。跟 `customs-forms` 是不是同一個客戶的延續也待確認 |

## 舊作品（`src/data/resume.json` 的 portfolio，16 個）

| slug | resume id | 作品 | 素材 | 可公開 | 備註 |
|---|---|---|---|---|---|
| `laushu` | laushu | 雲端記帳事務所 | 2 | public | 以 commit 量看是近一年最大的專案之一，放 archive 可能低估 |
| `virsody` | virsody | 線上策展平台 | 5 ▶1 | public | 11–14 是公開站上官方展間（有展覽名稱與海報），上線前請使用者確認可用。主產品上使用者的佔比很低，角色待確認 |
| `mangachat` | mangachat | 漫話日記 | 2 | public | 年份、角色待確認；repo 是 `studio-web`（18／25 commit，2024-11～2025-06） |
| `hanaline` | hanaline | 實境解謎設計系統 | 5 | public | 編輯器畫面，mock 資料 |
| `better2025` | better2025 | Gummy B 線上試聽會 | 2 ✎ | public | 線上站已下線；兩張截圖偏弱，當備用 |
| `tianwei` | tianwei | 田尾公路花園 | ✎ | public | 網站與 API 都回 404 |
| `authme` | authme | 身份驗證 SDK | 2 | public | 截的是公司官網（不是使用者的作品），當封面是否合適待確認 |
| `customs-forms` | wanrui | 海關表單產製系統 | ✎ | masked | 原 id 是客戶名，slug 改中性。現站縮圖 `public/images/portfolio/wanrui.png` 帶客戶名 |
| `icybox` | icybox | Icybox 官網與後台 | ✎ | masked | |
| `hr` | hr | 政府機關差勤系統 | ✎ | masked | 可否寫出機關名待確認 |
| `game-platform-a` | ytg-game | 線上遊戲平台 A | ✎ | anonymous | 博弈類 |
| `game-center` | games | 即時互動遊戲站 | ✎ | anonymous | 博弈類 |
| `crypto-exchange` | crypto | 虛擬貨幣交易所 | ✎ | anonymous | 所屬公司、年份、角色都是推斷 |
| `sports-data-platform` | reflex | 運動數據平台 | ✎ | anonymous | 判定為博弈相關所以匿名；不是的話改回 masked |
| `realtime-chat` | chatroom | 即時聊天系統 | ✎ | anonymous | 推斷是博弈公司的內部產品 |
| `admin-console` | backstage | 數據管理後台 | ✎ | anonymous | 同上 |

## 要使用者回答的（彙整；各 facts.md 的「待確認」有完整清單）

1. **Featured 名單**：照事實，hypelink 與 Ghost 的個人比重偏低，moonhalf／laushu 的比重很高。維持原六顆，還是換？
2. **海運專案**：資料在 Windows 機器，需要使用者提供畫面與事實；它是不是 `customs-forms`（約 2023）同一個客戶的延續？
3. **列名與授權**：上流物業、全社區、月半、EduCraft 能否寫出品牌名；與「熊熊幹大事」的關係對外怎麼寫；Virsody 官方展間截圖與 Lonely Island 插畫能否使用。
4. **Ghost**：能對外講到多細（產品文件禁止談架構與模型供應商）。
5. **營運數字**：每個作品的使用者數、客戶數、上線狀態 repo 裡都查不到，facts 一律標「待確認」。
6. CADASU Pro 截圖裡虛構的客戶名（北辰自動化、澄宇精機、曜石光電、嵐山機械、禾沐科技）有沒有撞到真實往來的公司。
