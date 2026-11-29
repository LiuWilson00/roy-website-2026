# MW-18 手機經歷區航跡線穿過抽屜文字、作品卡被鄰近星球壓到

## 根因
1. **航跡線**：`src/sectors/trail/Scene.tsx` 的航跡管子頭段（`lead = first + (3, -0.6, 16)`）往相機方向延伸，手機直式的俯視相機下，靠近相機那段投影很粗、從第一顆航標一路往下斜穿底部抽屜（`--trail-drawer-top: 42svh`，`trail.css`）。兩條管子是 AdditiveBlending、不管 DOM，抽屜底只有 `--c-panel` 0.55（`tokens.css:53`），沒有 backdrop blur 的環境就是一條亮線壓在字上。
2. **作品卡**：卡片底 `.glass__bg` 用 `--c-panel`（0.55，`engine.css:208`），鄰近星球落在卡片右緣，透過半透明底直接看得到；Chromium 有 blur 才糊掉，WebKit／Firefox headless（沒有模糊）就清楚壓在副標／ROLE 上。

## 改法
- `src/sectors/trail/drawerFade.ts`（新）：抽屜上緣（DOM rect）→ shader 用的 `gl_FragCoord.y`；抽屜不在畫面上回 0（不淡出）。有單元測試 `drawerFade.test.ts`。
- `src/sectors/trail/Scene.tsx`：兩條航跡線的 `meshBasicMaterial` 用 `onBeforeCompile` 加一個 uniform，手機直式時每幀量 `.trail__panel` 的位置，線在抽屜上緣以下完全透明、上緣以上 48px 內淡出。桌機／橫式 uniform 是 0，不影響。選這個而不是調 `TRAIL_PORTRAIT`：調相機會連帶改航標位置與 `galaxy.test.ts` 的構圖約束，淡出只動這兩條線。
- `src/sectors/works/works.css`：`.works-card .glass__bg` 改用 `--c-panel-solid`（0.85，low tier 本來就用這個），星球在卡片後面只剩很淡的影子。

## 驗證
見 `smoke-test-1.md`。npm test 93/93、lint、build 綠；shots iphone+desktop、xbrowser（WebKit／Firefox 桌機＋手機）全過。
