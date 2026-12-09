#!/usr/bin/env node
/**
 * 產生素材總覽（給人驗收用的單頁 HTML）：每個專案的事實表摘要＋全部素材。
 *
 *   node tools/capture/gallery.mjs <輸出資料夾>
 *
 * 輸出資料夾會有 index.html 與 media/<slug>/…（從 public/media/projects 複製），可直接 hub_share。
 */
import { readdirSync, readFileSync, mkdirSync, cpSync, writeFileSync, existsSync, statSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { MEDIA_ROOT, REPO } from './lib.mjs'

const out = process.argv[2]
if (!out) { console.error('用法：node tools/capture/gallery.mjs <輸出資料夾>'); process.exit(1) }
rmSync(out, { recursive: true, force: true })
mkdirSync(join(out, 'media'), { recursive: true })

const FACTS = join(REPO, 'docs/redesign/projects')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const field = (md, name) => {
  const m = md.match(new RegExp(`^- \\*{0,2}${name}\\*{0,2}[：:]\\s*(.*)$`, 'm'))
  return m ? m[1].replace(/\*\*/g, '').trim() : ''
}
const FEATURED_ORDER = ['cadasu-pro', 'cadasu-saas', 'ghost', 'ceg-community', 'shangliu', 'laushu', 'virsody', 'hypelink', 'window-seat']

const slugs = readdirSync(FACTS).filter((d) => !d.startsWith('_') && existsSync(join(FACTS, d, 'facts.md')))
slugs.sort((a, b) => {
  const ia = FEATURED_ORDER.indexOf(a), ib = FEATURED_ORDER.indexOf(b)
  if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
  return a.localeCompare(b)
})

let withMedia = 0, needIllu = 0, files = 0
const cards = slugs.map((slug) => {
  const md = readFileSync(join(FACTS, slug, 'facts.md'), 'utf8')
  const title = (md.match(/^# (.*)$/m) || [, slug])[1].replace(/（slug.*$/, '').trim()
  const manifestPath = join(REPO, 'src/content/media', `${slug}.ts`)
  const manifest = existsSync(manifestPath) ? readFileSync(manifestPath, 'utf8') : ''
  const needs = /needsIllustration:\s*true/.test(manifest)
  const dir = join(MEDIA_ROOT, slug)
  let media = ''
  if (existsSync(dir)) {
    cpSync(dir, join(out, 'media', slug), { recursive: true })
    const list = readdirSync(dir).filter((f) => /\.(webp|mp4)$/.test(f) && !f.includes('.poster.')).sort()
    files += list.length
    media = list.map((f) => {
      const kb = Math.round(statSync(join(dir, f)).size / 1024)
      const cap = `<figcaption>${f} · ${kb} KB</figcaption>`
      if (f.endsWith('.mp4')) return `<figure class="wide"><video src="media/${slug}/${f}" poster="media/${slug}/${f.replace('.mp4', '.poster.webp')}" muted loop playsinline controls preload="none"></video>${cap}</figure>`
      const phone = manifest.includes(`${f}',\n      width: 780`) || /mobile|phone/.test(f) || new RegExp(`${f.replace('.', '\\.')}'[\\s\\S]{0,120}?height: 1688`).test(manifest)
      return `<figure class="${phone ? 'phone' : 'wide'}"><img loading="lazy" src="media/${slug}/${f}" alt="">${cap}</figure>`
    }).join('')
    if (list.length) withMedia++
  }
  if (needs) needIllu++
  const rows = ['一句話', '我的角色與負責範圍', '時間', '技術棧', '可公開程度', '建議 tier', '需要插圖']
    .map((k) => [k, field(md, k)]).filter(([, v]) => v)
    .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')
  const todo = (md.match(/待確認/g) || []).length
  return `<section id="${slug}">
  <header><h2>${esc(title)}</h2><code>${slug}</code>
    ${needs ? '<span class="tag warn">需要插圖</span>' : ''}${media ? '' : '<span class="tag">沒有截圖</span>'}${todo ? `<span class="tag dim">待確認 ×${todo}</span>` : ''}</header>
  <dl>${rows}</dl>
  ${media ? `<div class="grid">${media}</div>` : ''}
</section>`
}).join('\n')

const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MW-2 作品素材總覽</title>
<style>
:root{--void:#04050A;--deep:#0A0F1E;--line:rgba(140,200,255,.18);--text:#E8EEF7;--dim:#9AA6BC;--cyan:#3DE8FF;--amber:#FFB547}
*{box-sizing:border-box}body{margin:0;background:var(--void);color:var(--text);font:15px/1.7 Inter,'Noto Sans TC',system-ui,sans-serif}
main{max-width:1280px;margin:0 auto;padding:48px 24px 96px}
h1{font-size:32px;margin:0 0 8px}p.lead{color:var(--dim);margin:0 0 24px;max-width:60em}
nav{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:40px}nav a{color:var(--cyan);text-decoration:none;border:1px solid var(--line);padding:2px 10px;font:12px/2 ui-monospace,monospace}
section{border-top:1px solid var(--line);padding:32px 0}
header{display:flex;flex-wrap:wrap;align-items:baseline;gap:12px;margin-bottom:12px}h2{margin:0;font-size:22px}
code{color:var(--cyan);font:13px ui-monospace,monospace}
.tag{font:12px ui-monospace,monospace;border:1px solid var(--line);padding:1px 8px;color:var(--dim)}.tag.warn{color:var(--amber);border-color:var(--amber)}
dl{display:grid;grid-template-columns:11em 1fr;gap:4px 16px;margin:0 0 20px;color:var(--dim)}dt{color:var(--text)}dd{margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px;align-items:start}
figure{margin:0}figure.wide{grid-column:span 2}img,video{width:100%;display:block;border:1px solid var(--line);background:var(--deep)}
figcaption{font:11px ui-monospace,monospace;color:var(--dim);margin-top:4px}
@media(max-width:640px){dl{grid-template-columns:1fr}figure.wide{grid-column:span 1}}
</style></head><body><main>
<h1>MW-2 作品素材總覽</h1>
<p class="lead">${slugs.length} 個專案的事實表摘要與全部素材（${files} 個檔；${withMedia} 個專案有截圖或錄影，${needIllu} 個標需要插圖）。畫面都是 demo／假資料或未登入的公開頁。完整事實在 repo 的 docs/redesign/projects/&lt;slug&gt;/facts.md。</p>
<nav>${slugs.map((s) => `<a href="#${s}">${s}</a>`).join('')}</nav>
${cards}
</main></body></html>`
writeFileSync(join(out, 'index.html'), html)
console.log(`${out}/index.html：${slugs.length} 專案、${files} 檔`)
