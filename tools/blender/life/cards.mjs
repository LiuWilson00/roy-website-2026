#!/usr/bin/env node
/**
 * MW-20：收集冊圖 public/models/life/cards/<kind>.webp ×19（256×256、透明底、三分之二側面、≤10KB），
 * low tier 也拿它當 billboard。居民清單直接讀 src/life/catalog.ts。
 *   cd tools/capture && npm install               # 借用 MW-2 的 playwright
 *   node tools/blender/life/cards.mjs [kind …]    # 不帶參數＝全部
 *   node tools/blender/life/cards.mjs --shots <資料夾>   # 不產圖卡，改截驗收用的圖：每個節點、每個 clip、LOD、instancing、IRIS 掛零件
 * 自己起一個 vite dev server（port 5198），開 src/assets3d/dev/posters.html?life=…，截完關掉。需要 cwebp。
 */
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../../../', import.meta.url).pathname
const require = createRequire(join(ROOT, 'tools/capture/'))
const { chromium } = require('playwright')
const PORT = 5198
const args = process.argv.slice(2)
const shotsDir = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null

// kind → 節點（沒有模型的三種用 kind 本身：檢視頁有示意畫法）
const catalog = readFileSync(join(ROOT, 'src/life/catalog.ts'), 'utf8')
const residents = []
let kind = null
for (const line of catalog.split('\n')) {
  const k = line.match(/^\s+kind: '([\w-]+)',/)
  if (k) kind = k[1]
  const m = line.match(/^\s+model: (null|\{ pack: '[\w-]+', node: '(\w+)', clips: \[([^\]]*)\])/)
  if (m && kind) {
    residents.push({ kind, node: m[2] ?? null, clips: [...(m[3] ?? '').matchAll(/'([^']+)'/g)].map((c) => c[1]) })
    kind = null
  }
}
/** 圖卡的取景方向（預設三分之二側面）與要停在哪個 clip 的第幾秒 */
const CARD = {
  whale: { clip: 'Whale.swim', t: 1.2, dir: '-1,0.3,-0.75' },
  jelly: { clip: 'Jelly.pulse', t: 2.2 },
  pip: { clip: 'Pip.hover', t: 0.4, dir: '-0.6,0.25,-1' },
  ark: { dir: '-1,0.3,-0.6' },
  hauler: { dir: '-1,0.35,-0.75' },
  'dock-hand': { clip: 'DockHand.wave', t: 0.4, dir: '-0.5,0.2,-1' },
  'ring-butler': { dir: '0.6,0.2,-1' },
  'exhibit-buoy': { dir: '-0.6,0.25,-1' },
  'survey-drone': { dir: '-0.7,0.55,-1' },
  'rock-miner': { dir: '-0.7,0.3,-1' },
}

const tmp = mkdtempSync(join(tmpdir(), 'mw20-cards-'))
const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
const stop = () => {
  server.kill('SIGTERM')
  rmSync(tmp, { recursive: true, force: true })
}
process.on('exit', stop)
const base = `http://localhost:${PORT}/src/assets3d/dev/posters.html`
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 500))
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 })
const problems = []
page.on('console', (m) => {
  if (m.type() === 'error' || /THREE\.WebGL|shader/i.test(m.text())) problems.push(m.text().slice(0, 400))
})
page.on('pageerror', (e) => problems.push(String(e).slice(0, 400)))
let failed = false

async function shoot(query, png, { transparent = false } = {}) {
  problems.length = 0
  await page.goto(`${base}?${query}${transparent ? '' : '&bg=1'}`)
  await page.waitForFunction(() => window.__posterReady === true, null, { timeout: 30000 })
  await page.locator('#stage canvas').screenshot({ path: png, omitBackground: transparent })
  if (problems.length) {
    failed = true
    console.log(`  ✗ ${query}: ${problems.join(' | ')}`)
  }
  return page.evaluate(() => ({ life: window.__life ?? null, parts: window.__parts ?? null }))
}
const q = (o) => Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')

if (!shotsDir) {
  const outDir = join(ROOT, 'public/models/life/cards')
  mkdirSync(outDir, { recursive: true })
  const wanted = args.length ? residents.filter((r) => args.includes(r.kind)) : residents
  for (const r of wanted) {
    const c = CARD[r.kind] ?? {}
    const png = join(tmp, `${r.kind}.png`)
    await shoot(q({ life: r.node ?? r.kind, clip: c.clip, t: c.t, dir: c.dir }), png, { transparent: true })
    const out = join(outDir, `${r.kind}.webp`)
    for (const [quality, aq] of [[80, 90], [70, 80], [60, 70], [50, 60], [40, 50], [30, 40]]) {
      execFileSync('cwebp', ['-quiet', '-resize', '256', '256', '-q', String(quality), '-alpha_q', String(aq), '-m', '6', png, '-o', out])
      if (statSync(out).size <= 10 * 1024) break
    }
    console.log(`  cards/${r.kind}.webp`.padEnd(36), `${(statSync(out).size / 1024).toFixed(1)} KB`)
  }
} else {
  mkdirSync(shotsDir, { recursive: true })
  const log = []
  const save = async (name, query) => {
    const png = join(tmp, `${name}.png`)
    const info = await shoot(query, png)
    execFileSync('cwebp', ['-quiet', '-resize', '640', '640', '-q', '80', png, '-o', join(shotsDir, `${name}.webp`)])
    log.push({ name, query, ...info })
    console.log(`  ${name}`)
  }
  const manifest = readFileSync(join(ROOT, 'src/assets3d/life/manifest.ts'), 'utf8')
  const durations = Object.fromEntries([...manifest.matchAll(/"([\w]+\.[\w]+)": ([\d.]+)/g)].map((m) => [m[1], +m[2]]))
  for (const r of residents) {
    if (!r.node) continue
    await save(r.node, q({ life: r.node }))
    for (const clip of r.clips)
      for (const [i, at] of [0.3, 0.7].entries()) await save(`${r.node}.${clip.split('.')[1]}-${i + 1}`, q({ life: r.node, clip, t: (durations[clip] * at).toFixed(2) }))
    if (manifest.includes(`"kind": "${r.kind}"`) && new RegExp(`"${r.node}": \\{[^}]*"lod1": \\d`).test(manifest)) await save(`${r.node}_LOD1`, q({ life: `${r.node}_LOD1` }))
  }
  for (const [node, accent] of [['Jelly', '#FF4FD8'], ['Hauler_LOD1', null], ['SyncShuttle', '#5B8CFF'], ['Scout', '#FFB547']]) await save(`inst-${node}`, q({ life: node, inst: 1, accent }))
  const combos = [
    ['std', null],
    ['a', 'thruster:ion-twin,antenna:dish,wing:delta,charm:flag'],
    ['b', 'thruster:ramjet,antenna:twin-whip,wing:solar,charm:pip'],
    ['c', 'thruster:warp-coil,antenna:halo,wing:fin,charm:crown'],
  ]
  for (const [tag, parts] of combos)
    for (const [view, dir] of [['front', '-0.62,0.3,-1'], ['rear', '0.7,0.45,1'], ['top', '0.25,1,0.45']])
      await save(`iris-${tag}-${view}`, q({ body: 'iris', parts, dir, frame: 0.95 }))
  for (const clip of ['cruise', 'boost', 'dock']) await save(`iris-c-${clip}`, q({ body: 'iris', parts: combos[3][1], clip, dir: '0.7,0.45,1', frame: 0.95 }))
  writeFileSync(join(shotsDir, 'shots.json'), JSON.stringify(log, null, 1))
}
await browser.close()
stop()
process.exit(failed ? 1 : 0)
