# 產生 mobile-fix.html（MW-31 手機破版與流暢度報告）
import os
pairs=[('origin-move','母星：滑進來的途中'),('trail-move','經歷：滑進來的途中'),('constellation-move','技能：滑進來的途中'),('belt-leave','小行星帶：往上離開時'),('signal-move','聯絡：滑進來的途中'),('values','核心價值：左側亮線不再貼框')]
P=''.join(f'<section class="p"><h3>{t}</h3><div><figure><img loading=lazy src="mobile-fix/{k}-before.jpg" alt="改前"><figcaption>改前（線上版）</figcaption></figure><figure><img loading=lazy src="mobile-fix/{k}-after.jpg" alt="改後"><figcaption>改後</figcaption></figure></div></section>' for k,t in pairs)
order=['launch','origin','origin-2','origin-3']; allf=[f[:-4] for f in os.listdir('mobile-fix/stops')]
rest=[x for k in ('trail','constellation','planet','belt','signal') for x in sorted(allf) if x.startswith(k)]
G=''.join(f'<img loading=lazy src="mobile-fix/stops/{x}.jpg" alt="{x}">' for x in order+rest if x in allf)
html=f'''<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MW-31 手機破版與流暢度</title><style>
body{{margin:0;background:#fafaf8;color:#1d2330;font:16px/1.7 -apple-system,"PingFang TC","Noto Sans TC",sans-serif}}main{{max-width:980px;margin:auto;padding:32px 18px 80px}}h1{{font-size:26px;line-height:1.3}}h2{{margin-top:44px;font-size:20px}}h3{{font-size:16px;margin:0 0 8px}}
.c{{background:#fff;border:1px solid #dfe2e8;border-radius:10px;padding:14px 20px}}table{{border-collapse:collapse;width:100%;background:#fff}}td,th{{border:1px solid #dfe2e8;padding:8px 10px;text-align:left;vertical-align:top}}.t{{overflow-x:auto}}
.ps{{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:28px 24px}}.p div{{display:grid;grid-template-columns:1fr 1fr;gap:8px}}figure{{margin:0}}img{{width:100%;display:block;border-radius:6px}}figcaption{{font-size:13px;color:#5a6272}}.g{{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}}code{{background:#eef0f4;padding:1px 5px;border-radius:4px}}</style><main>
<h1>手機滑動時不再破版，換站時的卡頓少了約九成</h1>
<div class="c"><ul><li>滑動時，底部的航程、「打招呼」、通知會先淡出，面板停定再出現。內容經過頂列時，頂列後面有底色。</li><li>模擬較慢的手機滑完整趟：超過 50 ms 的卡頓工作從 24 次（約 1.7 秒）降到 4 次（約 0.2 秒）。</li><li>履歷文字沒有改。<strong>還沒上線</strong>，等你在 iPhone 看過。</li><li>還沒用真的 iPhone 驗過。</li></ul></div>
<p>本地版的網址在 session 的回報裡（這頁是公開連結，不放內部網址）。</p>
<h2>改前改後</h2><p>393×852（iPhone 16 尺寸），Chrome 模擬，停在同一個捲動位置拍的。</p><div class="ps">{P}</div>
<h2>流暢度</h2><p>393×852、CPU 降 4 倍，等速滑完整趟，前後兩版交錯各三次取平均。</p><div class="t"><table><tr><th>項目</th><th>改前</th><th>改後</th></tr>
<tr><td>滑動時的長任務（超過 50 ms）</td><td>24 次、約 1,690 ms</td><td>4 次、約 230 ms</td></tr><tr><td>最長的一次</td><td>99–116 ms</td><td>66–73 ms</td></tr><tr><td>超過 50 ms 的幀</td><td>16–20</td><td>4–5</td></tr><tr><td>平均幀率</td><td>53.8 fps</td><td>56.8 fps</td></tr><tr><td>作品區／聯絡</td><td>50.7／45.0 fps</td><td>56.4／51.7 fps</td></tr><tr><td>首頁</td><td>60 fps</td><td>56.3 fps</td></tr><tr><td>主要內容出現</td><td>0.22 秒</td><td>0.21 秒</td></tr><tr><td>載入時的長任務</td><td>約 730 ms</td><td>約 750 ms</td></tr><tr><td>傳輸量（走完）</td><td>1.9 MB</td><td>1.9 MB</td></tr><tr><td>記憶體</td><td>28 MB</td><td>28 MB</td></tr></table></div>
<p>不降速時兩版都是 60 fps。首頁低了約 4 fps，原因沒查，可能是進場動畫改成提早準備。這組測試量不到手機 GPU 的負擔。</p>
<h3>拖慢的原因，依影響排序</h3><ol><li><strong>每次換站，整頁一千七百多個元素都重算樣式。</strong>原因是主題色寫在最外層。已改，這是最大的改善。</li><li><strong>作品區每一幀都在量版面。</strong>已改成尺寸變了才量。</li><li><strong>進場動畫到站才準備。</strong>已改成閒置時先做。單獨做這項沒有變快，要跟第 1 項一起才有效；上一份分析把它排第一是錯的。</li><li><strong>網址列收合時 3D 畫面一直重設大小。</strong>已改成固定大小。</li><li><strong>開場載入模型與 3D 函式庫。</strong>沒有改，見下面的建議。</li></ol>
<h2>另外修好的</h2><ul><li>「3/14」移進頂列同一排；很窄的手機會省略前面的菱形。</li><li>面板在裡面捲時，底色和框線不再跟著跑掉；下面還有內容時底部會淡出。</li><li>在面板上滑到底，可以直接接著滑頁面。</li><li>通知縮成一行；IRIS 說話時「打招呼」先讓開。</li><li>375 寬以下：分頁標題、email 不再折行，首頁文字不再頂到頂列。</li><li>桌機小行星帶：左下的航程文字不再壓到卡片。</li><li>核心價值右側露出的下一張卡是刻意的，提示可以左右滑，保留。</li></ul>
<h2>每一段停定後的畫面</h2><div class="g">{G}</div>
<h2>還沒改，給你選</h2><ol><li>低階手機少載或晚載船與生物模型：開場較省流量，但畫面會比較空。</li><li>手機減少逐字進場效果：更順，但少一點質感。</li><li>很矮的螢幕（高約 550）：技能面板幾乎佔滿，星座圖會縮到看不見。要露出來就得把面板內容改成分頁。</li><li>桌機：通知偶爾會短暫蓋到星座圖上一顆星的名字，舊版就有。</li></ol>
<h2>怎麼驗的</h2><ul><li>新增 <code>tools/perf/mobile-overlap.mjs</code>：慢滑、快滑、來回滑時每一幀都檢查重疊。線上版不通過，新版通過。</li><li>尺寸 393×852、393×660、375×553、360×740、1440×900，中英文都跑。</li><li>iOS 模擬器 Safari（iPhone 17e，390 寬）：六段滑入途中與停定的位置都正確，沒有錯誤。模擬器沒有 iPhone 16。</li><li>測試 215、行為檢查 15、彩蛋 56、無障礙 32 項全過。</li></ul><p><strong>沒驗</strong>：真的 iPhone、手指滑動造成的網址列收合（只在模擬器確認畫布高度固定）、Firefox。</p></main></html>'''
open('mobile-fix.html','w').write(html)
