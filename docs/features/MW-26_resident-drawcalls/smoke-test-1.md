# MW-26 smoke test 1（2026-11-30）

判定：PASS

| 項目 | 指令 | 結果 |
|---|---|---|
| 資產規格 | `node tools/blender/check.mjs --manifest` | ✓ 3D 資產符合；creatures.glb 178.3 → 161.8 KB；clip 名稱不變（Whale.swim/sing/turn、Pip.hover/peek/dash） |
| 網格數 | Blender 輸出 | Whale 17 → **10**、Pip 5 → **2**；三角面不變（6116／1264） |
| lint／型別／測試／build | `npm run lint`、`npm test`、`npm run build` | 0 錯；190/190；build 過；居民 scene chunk 21.80 → 21.65 KB gz（上限 22） |
| 居民 draw call 預算 | `node tools/perf/life-final.mjs` | high add **29 → 17**（≤18 ✓）；mid 23 → 16（≤10 ✗，航跡站 +15 不是星鯨）；low 7 → 7（圖卡拆成 MW-27）；三角面不變（high +63.5k ✗，範圍外）；其餘 9 項 PASS |
| 幀率 | `node tools/perf/fps.mjs` | high 60／59.4、mid 59.9／55.8、low 60／46.6，全部達標（機器 load ≈ 20） |
| 居民驗收 | `node tools/perf/life-residents.mjs desktop iphone android static` | 全部通過 |
| 彩蛋（含鯨歌） | `node tools/perf/eggs.mjs` | 56/56 pass（D-whale-song PASS） |
| 外觀前後 | posters.html?life=Whale／Pip，base 37ddf48 vs 本分支 | 頂點數／發光頂點數相同（5512／3984、1016／510），截圖一致；皮普 peek 時觸角不再擺（併網格的代價） |
| 鯨歌斑點依序亮 | posters.html?life=Whale&clip=sing&sing=0.15／0.4／0.7 | 0.15 頭部斑點最亮、0.7 換到尾端：由頭到尾依序 ✓ |

截圖：`shots/`（before-*／after-*）。報告頁：`report.html`。
