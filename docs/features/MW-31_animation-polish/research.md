# 階段二：別人用 Claude 做 3D／SVG 動畫的做法（2026-12-23 查）

「讀到」＝真的打開讀了內容；沒讀到的標明。

## 有實際 prompt 或可用做法
| 來源 | 讀到什麼 | 授權 |
|---|---|---|
| [Getting the most out of Opus 5.6](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/) | 全文。重點：給完整的工作＋讓 Claude 自己檢查結果的方法；描述「好的結果」與評分方式，不寫死步驟；render → 放大看 → 修最差的地方 → 換沒看過的 agent 挑毛病，最多兩輪；即時 60fps 與離線算圖要先講清楚；動畫好不好看最後還是人判斷 | — |
| [The No Slop Website Prompt](https://dariusmirza88.substack.com/p/the-no-slop-website-prompt-how-i) | 完整 prompt（10 節，沒有原始碼）。一個捲動進度驅動相機／旋轉／顏色；不劫持滾輪、用 sticky 舞台；每幀朝目標平滑；每一拍**和兩拍之間**都截圖，390 與 1440 兩種寬度 | 未標示 |
| [awesome-opus-5-5-prompts](https://github.com/TripoGrowthLab/awesome-opus-5-5-prompts) | 約 63 則完整 prompt。結構是 CONCEPT／PHYSICS／INTERACTION／QUALITY BAR＋測試清單；先單獨做出最難的 shader 再組場景 | 工具 MIT，各例歸作者 |
| [motion-pages](https://github.com/jiangyurong609/motion-pages) | README 與大部分 SKILL.md（做法配方；docs/prompts 是 404）。假 bloom 用預烤光暈貼圖；霧色＝背景色；進場 ease-out、退場 ease-in、一個招牌過衝；可釘住時間點的截圖模式 | MIT |
| [webgl-animation-skills](https://github.com/iart-ai/webgl-animation-skills) | 三份 SKILL.md。與幀率無關的阻尼 `1-exp(-λdt)`、fbm ≤ 5 層、fwidth 抗鋸齒、固定時間點的測試模式 | MIT |
| [threejsresources](https://threejsresources.com/blog/three-js-with-claude) | 短 prompt 與 CLAUDE.md 範例：只有一個 render loop；先列問題再逐檔修 | 未標示 |

## 只有索引或宣傳（沒讀到 prompt／原始碼）
- [awesome-opus-5-6-videos](https://github.com/BeatAPI/awesome-opus-5-6-videos)：約 201 個 5.6 作品的索引，自稱 23 則逐字 prompt（在 prompts/ 底下，沒讀）。跟我們最近的：tiny planet（x-242）、space station tour（x-638）、brass orrery（x-250）。授權沒讀到。
- [brief2motion](https://github.com/qualixar/brief2motion)（MIT）：只讀到流程與預算（桌機 p95 ≤ 20ms、手機 4× 降速 ≤ 40ms）。
- [reanimate](https://github.com/niazmorshed2007/reanimate)（MIT）：只讀到逐幀比對的流程說明。
- [awesome-claude-opus-5.5-video-prompts](https://github.com/tong0619453646-dev/awesome-claude-opus-5.5-video-prompts)（CC-BY-4.0）：內文沒載出來。

## 結論：這個網站要用的
別人效果好，主要不是某句神奇 prompt，而是**看畫面反覆修**的迴圈，加上基本功（光、材質、曲線）。工具跟我們一樣是 three.js＋GSAP，不用換。

1. **連拍看動態**：`tools/perf/probe.mjs` 同一站拍多個時間點、也拍轉場中途（--s）。這次聯絡頁的水母就是單張截圖說不清、連拍才看出原因。
2. **先做精一兩段再擴**：先星空背景＋大氣＋母星，再套到九顆星球。
3. **便宜的光**：背景星雲開場烤一次成貼圖，之後每幀只取樣；光暈用 shader 殼，不加後製。
4. **一個進度驅動**：維持現有的 voyage.s，不另外加時間軸。
5. **換一雙眼睛**：做完交給沒看過過程的 agent 挑毛病，最多兩輪。

沒有複製任何別人的程式碼或素材。
