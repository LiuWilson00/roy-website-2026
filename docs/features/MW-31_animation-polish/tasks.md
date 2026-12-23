# Tasks

- [x] 0.1 改前基準：截圖、fps、Lighthouse、heap（`before/`）
- [x] 0.2 修驗收工具（/voyage.html）、加 `probe.mjs`、`memory.mjs`
- [x] 0.3 聯絡頁水母貼鏡頭、中景居民貼鏡頭淡出（lensFade）＋測試
- [x] 1 質感：抗鋸齒（改用 SMAA）→ 深空背景 → 星星 → 大氣 → 母星（A1–A5）
- [x] 1b 量 high／mid／low fps（還沒正式量；`node tools/perf/fps.mjs`，前後兩版連著量）
- [x] 2 九顆星球＋衛星表面套用（桌機 high 都看過；手機只看過 launch、CADASU Pro）
- [x] 3 曲速、航跡線、光束與環（B6–B8）
- [x] 4 整理（C9–C13）
- [x] 5 ENGINE.md／DESIGN.md 更新；星球長相變了要重產 low 用的 `public/models/posters`（tools/blender/posters/render.mjs）
- [x] 6 驗收：AC1–AC7、沒看過過程的 agent 挑毛病（最多兩輪）、qa-report-1.md（寫「判定:PASS」）
- [x] 7 報告 HTML（對照圖、影片、數字、研究結論、沒做的）→ hub_share
- [ ] 8 PR → redesign → hub_merge；本地 dev server 留著給使用者看
- [x] 額外：shader 背景編譯（Precompile.tsx），首訪頓點變少；手機鏡頭不再穿進母星

## 追加（人造物＋UI）
- [x] 9.1 人造物改前特寫（訊號站、平台、IRIS、貨船、偵察機、補給艦、航標）；查表面細雜點的原因
- [x] 9.2 hull.ts＋小環境貼圖＋打光，先做訊號站與 IRIS
- [x] 9.3 擴到船、平台、航標、居民機器；發光件
- [x] 10 UI 小特效（design E）；減少動態與鍵盤焦點（fd73c1d）
- [ ] 11 幀率三級（交錯三對）、沒快取首訪、Lighthouse；測試、checks；沒看過過程的 agent 挑毛病一輪
- [ ] 12 qa-report-2.md；更新報告（同一個 hub_share 連結）；併入方式照使用者的回答

## 第二次追加（行為、擺放、細緻度；AC10–AC14）
- [x] 13 船避開天體（`clear.ts`）、平台小車車道（`pad.ts`）、訊號站泊位（`berth.ts`）＋`clear.test.ts`
- [x] 14 技能／小行星帶／聯絡三站減量與重排；星鯨、水母不壓星圖；石頭改成有明暗的
- [x] 15 彩蛋：修航標的太空人（`eggs/walker.ts`）
- [x] 16 審查 10 項：降級後材質、430+、手機聯絡頁、框線編號、讀數底、鎖定環、首屏連結底色、尾光歸零、IRIS 不疊太空站
- [x] 17 模型細節：小車、IRIS、補給艦、偵察機、貨船、引導員（LIFE.md 的檔案上限一起更新）
