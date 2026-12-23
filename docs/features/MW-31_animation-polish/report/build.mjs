/** 組報告頁：把 before／after 的截圖複製到 media/、讀 perf.json，產生 index.html。node build.mjs */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
const here = new URL('./', import.meta.url).pathname
const spec = here + '../'
const N = JSON.parse(readFileSync(here + 'perf.json', 'utf8'))
const STOPS = [
  ['launch', '00 啟航', '平台與母星當主角；地勤車、IRIS、飛船重做；小車只在平台車道上走。'],
  ['origin', '01 關於我', '母星有海面反光、雲影、地形起伏和晨昏線。'],
  ['trail', '02 經歷', '實心管子改成有流光的能量線；脈衝環變柔邊；面板不再長到頂列底下，標籤不壓字。'],
  ['constellation', '03 技能', '星雲看得出結構；水母退到外側、星鯨走上緣，不再壓到技能星圖。'],
  ['planet-cadasu-pro', '04-1 CADASU Pro', '遠處只露出下一顆星球；正中央那團白光收掉。'],
  ['planet-cadasu-saas', '04-2 CADASU 雲端版', '原本被 Pro 擋到只剩一角，現在有自己的一站。'],
  ['planet-ghost', '04-3 Ghost', '霧有明暗層次，核心不再過曝。'],
  ['planet-ceg-community', '04-4 全社區', '夜面的燈火與大氣邊緣更清楚。'],
  ['planet-shangliu', '04-5 上流物業', '環在星球上投影，表面有起伏。'],
  ['planet-laushu', '04-6 Laushu', '背景乾淨，主角更突出。'],
  ['planet-virsody', '04-7 Virsody', '背景乾淨，主角更突出。'],
  ['planet-hypelink', '04-8 HypeLink', '球心改成玻璃感，亮點變小。'],
  ['planet-window-seat', '04-9 Window Seat', '面板線條有受光，窗燈更清楚。'],
  ['belt', '05 小行星帶', '背景碎石少很多、壓暗退後；一顆一個專案的石頭改成有明暗與坑洞；水母群、補給艦、多餘的機器拿掉。'],
  ['signal', '06 聯絡', '重新編排：補給艦進港、靠泊、離港，一位引導員在旁邊打燈；水母與螢光群拿掉。'],
]
for (const [id] of STOPS) for (const d of ['desktop', 'iphone', 'android']) for (const v of ['before', 'after']) copyFileSync(`${spec}${v}/${d}-${id}.jpg`, `${here}media/${v}-${d}-${id}.jpg`)
copyFileSync(`${spec}closeups/models.jpg`, `${here}media/models.jpg`)
const pair = (d, id, name) => `<div class="cmp ${d}" style="--p:50%"><img loading="lazy" src="media/after-${d}-${id}.jpg" alt="${name} 改後"><img loading="lazy" class="b" src="media/before-${d}-${id}.jpg" alt="${name} 改前"><i></i><span class="l">改前</span><span class="r">改後</span><input type="range" min="0" max="100" value="50" aria-label="${name} 改前改後對照"></div>`
const video = (id, name) => existsSync(`${here}media/${id}-after.mp4`) ? `<figure><figcaption>${name}</figcaption><div class="two"><div><small>改前</small><video src="media/${id}-before.mp4" controls muted loop playsinline preload="metadata"></video></div><div><small>改後</small><video src="media/${id}-after.mp4" controls muted loop playsinline preload="metadata"></video></div></div></figure>` : ''
const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`
const li = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`
writeFileSync(here + 'index.html', `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>個人網站動畫優化：改前改後</title>
<style>
:root{--bg:#070a12;--fg:#e8edf6;--dim:#9aa6ba;--line:#232c3f;--a:#3de8ff}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.7 system-ui,"PingFang TC","Noto Sans TC",sans-serif}
main{max-width:1080px;margin:auto;padding:48px 20px 96px}h1{font-size:clamp(28px,5vw,42px);line-height:1.2;margin:0 0 12px;text-wrap:balance}h2{font-size:24px;margin:64px 0 12px}h3{font-size:17px;margin:36px 0 4px}p{max-width:46em;margin:8px 0}.dim,small,figcaption{color:var(--dim)}a{color:var(--a)}
code{font:14px ui-monospace,monospace;background:#101728;padding:2px 6px;border-radius:4px;overflow-wrap:anywhere}pre{background:#101728;padding:14px 16px;border-radius:8px;overflow:auto}pre code{padding:0}
.cmp{position:relative;overflow:hidden;border-radius:8px;border:1px solid var(--line);background:#000}.cmp img{display:block;width:100%}.cmp .b{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--p)) 0 0)}.cmp i{position:absolute;top:0;bottom:0;left:var(--p);width:2px;margin-left:-1px;background:#fff;pointer-events:none}.cmp input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}.cmp:focus-within{outline:2px solid var(--a)}.cmp span{position:absolute;bottom:8px;padding:0 8px;background:#000a;border-radius:4px;font-size:13px}.l{left:8px}.r{right:8px}
.phones{display:grid;grid-template-columns:repeat(2,minmax(0,280px));gap:16px;margin-top:12px}.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}video{width:100%;display:block;border-radius:8px;border:1px solid var(--line)}figure{margin:20px 0}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:8px 12px 8px 0;border-bottom:1px solid var(--line);white-space:nowrap}thead th{color:var(--dim);font-weight:500}tbody th{font-weight:500}details{margin-top:8px}summary{cursor:pointer;color:var(--dim)}li{margin:4px 0;max-width:46em}
</style><main>
<h1>個人網站動畫優化：改前改後</h1>
<p>風格、文字、數字和履歷都沒動。2026-12-23 已上線。</p>
<h2>這一輪照你的回饋改的</h2>
${li(['<b>小車像玩具、船跟星球不搭</b>：小車、IRIS、補給艦、偵察機、貨船、引導員的模型都加了結構細節（下圖上排是改前、下排是改後）。','<b>小車跑出平台</b>：現在沿平台上的環形車道開，會停下來作業再走，不會離開平台。','<b>船穿過地球</b>：會飛近星球的船都改成繞過去，有自動測試量距離。','<b>IRIS 插進星球（你截圖那個）</b>：前面有星球時，IRIS 會往鏡頭這邊讓開，畫面上的大小不變。九顆作品星球都檢查過。','<b>技能區水母擋住內容</b>：退到星圖外側。','<b>隕石圈太亂</b>：背景碎石減到約四分之一並壓暗；代表專案的石頭看得清楚了。','<b>最後一幕沒有邏輯</b>：只留一件事在發生——補給艦進港，引導員打燈。往外飛的船隊照舊。','<b>彩蛋</b>：經歷第 5 顆航標旁有個很小的太空人在維修，飛近時揮一次手就離開，每次開網頁只出現一次。','<b>UI 小特效</b>：面板框線到站時跑一道光、按鈕邊緣掃光、數字底下的細線、星圖尾光、複製成功打勾、分頁底線滑動。開「減少動態」時全部關掉。','<b>順便修好的錯</b>：停在各站時，水母不會躲游標、居民和星球點不到。這是前一版改壞的。'])}
<div class="scroll"><img src="media/models.jpg" alt="小車、IRIS、補給艦、偵察機、貨船、引導員的改前（上）與改後（下）" style="width:100%;min-width:900px;border-radius:8px;border:1px solid var(--line)"></div>
${existsSync(here + 'media/dock.mp4') ? '<div class="two"><figure><figcaption>聯絡站：補給艦進港</figcaption><video src="media/dock.mp4" controls muted loop playsinline preload="metadata"></video></figure><figure><figcaption>經歷：修航標的太空人</figcaption><video src="media/walker.mp4" controls muted loop playsinline preload="metadata"></video></figure></div>' : ''}
<h2>打開來看</h2>
<p>開 <a href="https://www.roy-dev.com/voyage.html">https://www.roy-dev.com/voyage.html</a>。網址後面加 <code>?tier=static</code> 可以看「減少動態效果」的版本。</p>
<h2>動態對照（第一輪錄的，之後沒重錄）</h2><p class="dim">影片是無頭瀏覽器錄的，流暢度以實際打開為準。</p>
${video('warp', '進作品區的曲速')}${video('trail', '經歷：航跡線與航標')}${video('cloud', '從 CADASU Pro 飛到雲端版')}
<h2>每一段的截圖</h2><p class="dim">拖曳圖片左右比較。桌機 1440×900；手機是 iPhone（中階）與 Android（低階）兩種畫質。</p>
${STOPS.map(([id, name, what]) => `<h3>${name}</h3><p>${what}</p>${pair('desktop', id, name)}<details><summary>手機</summary><div class="phones">${pair('iphone', id, name + ' iPhone')}${pair('android', id, name + ' Android')}</div></details>`).join('\n')}
<h2>幀率與載入</h2>${N.tables.map((t) => `<h3>${t.title}</h3>${table(t.head, t.rows)}<p class="dim">${t.note}</p>`).join('')}
<h2>別人用 Claude 做這類動畫的方法</h2>
<p>效果好的關鍵不是某句神奇的 prompt，而是讓 Claude 反覆看畫面、修最差的地方。工具跟這個網站現有的一樣，是 three.js 加 GSAP，不用換。</p>
${li(['<a href="https://claude.dev/blog/getting-the-most-out-of-opus-5-6/">Getting the most out of Opus 5.6</a>：講好「好的結果」長什麼樣，給它自己檢查的方法；做完換沒看過的 agent 挑毛病，最多兩輪。', '<a href="https://dariusmirza88.substack.com/p/the-no-slop-website-prompt-how-i">The No Slop Website Prompt</a>（有完整 prompt）：一個捲動進度驅動所有動畫，每一段和兩段之間都截圖檢查。', '<a href="https://github.com/TripoGrowthLab/awesome-opus-5-5-prompts">awesome-opus-5-5-prompts</a>（約 63 則完整 prompt）：先單獨把最難的 shader 做好，再組場景。', '<a href="https://github.com/jiangyurong609/motion-pages">motion-pages</a>、<a href="https://github.com/iart-ai/webgl-animation-skills">webgl-animation-skills</a>（MIT，有原始碼）：光暈預先烤成貼圖、動作曲線跟幀率無關。', '只有展示、沒有讀到做法的：<a href="https://github.com/BeatAPI/awesome-opus-5-6-videos">awesome-opus-5-6-videos</a>（約 201 個作品的索引）。'])}
<p>這次照著用了：連拍看動態、背景烤一次成貼圖、所有動畫只跟捲動進度走、請沒看過過程的 agent 挑毛病。沒有複製任何人的程式碼或素材。</p>
<h2>這次沒做的</h2>${li(N.todo)}
<h2>沒驗到的</h2>${li(N.unverified)}
</main><script>document.querySelectorAll('.cmp input').forEach(i=>i.addEventListener('input',()=>i.parentElement.style.setProperty('--p',i.value+'%')))</script></html>`)
