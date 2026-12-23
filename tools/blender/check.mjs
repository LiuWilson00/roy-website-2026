#!/usr/bin/env node
/**
 * MW-4 資產檢查（不用任何套件，直接讀 glb 的 JSON chunk）：
 *   node tools/blender/check.mjs
 * 檢查 DESIGN.md §8.5 的規格：檔案大小上限、public/models 總量、IRIS 的節點／clip／獨立材質／三角面數、Meshopt、海報圖。
 * MW-20 加上 LIFE.md §3 的規則（public/models/life/**）：四個 pack 的大小上限、每個居民的根節點／clip／三角面／LOD、
 * 12 個 IRIS 零件、IRIS 的 CharmMount、19 張收集冊圖。居民與零件的名稱直接從 src/life/catalog.ts 讀（唯一來源）。
 *   node tools/blender/check.mjs --manifest   同時把實際的數字寫進 src/assets3d/life/manifest.ts
 * 有不合格就 exit 1。
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = new URL('../../public/models/', import.meta.url).pathname
const KB = 1024
const LIMIT = { guide: 350 * KB, body: 250 * KB, poster: 120 * KB, total: 2.5 * KB * KB }
const GUIDE_NODES = ['Body', 'LensRing', 'Lens', 'ThrusterL', 'ThrusterR', 'Antenna']
const GUIDE_CLIPS = ['idle', 'cruise', 'boost', 'scan', 'dock']
const BODY_IDS = [
  'launchpad', 'homeworld', 'beacon', 'nebula', 'planet-cadasu-pro', 'planet-cadasu-saas', 'planet-ghost',
  'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'planet-window-seat', 'asteroid-belt', 'signal-station',
]

// LIFE.md §3.1
// MW-31 人造物加第二、三層細節：ships 190→260、locals 110→130、合計 690→790KB
// MW-25 精修後調整各 pack 的上限（合計仍 ≤ 690KB）：ships 110→190、creatures 150→200、locals 130→110
const LIFE_PACKS = { ships: 260 * KB, creatures: 200 * KB, locals: 130 * KB, 'iris-parts': 110 * KB }
const LIFE_CARD = 10 * KB
const LIFE_TOTAL = 790 * KB
const LIFE_LOD = ['Hauler', 'Scout', 'Tender', 'Ark', 'Whale', 'Jelly']
const PART_TRIS = 900
const PART_MATERIALS = /^(Hull|Nacelle|Wing|Gunmetal|PipSkin|Glow.*)$/
const lifeLimit = (rel) => (rel.startsWith('life/cards/') ? LIFE_CARD : (LIFE_PACKS[rel.slice(5, -4)] ?? LIMIT.body))

const errors = []
const fail = (msg) => errors.push(msg)

function readGlb(path) {
  const buf = readFileSync(path)
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`${path} 不是 glb`)
  const len = buf.readUInt32LE(12)
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'))
}

function triangles(json) {
  let n = 0
  for (const mesh of json.meshes ?? [])
    for (const p of mesh.primitives) n += (p.indices != null ? json.accessors[p.indices].count : json.accessors[p.attributes.POSITION].count) / 3
  return n
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
}

if (!existsSync(ROOT)) {
  console.error('public/models 不存在：先跑 bash tools/blender/build.sh')
  process.exit(1)
}

const files = walk(ROOT).filter((f) => !f.endsWith('.DS_Store'))
let total = 0
for (const f of files) {
  const size = statSync(f).size
  total += size
  const rel = f.slice(ROOT.length)
  const limit = rel.startsWith('life/') ? lifeLimit(rel) : rel.startsWith('guide/') ? LIMIT.guide : rel.startsWith('posters/') ? LIMIT.poster : LIMIT.body
  if (size > limit) fail(`${rel} ${(size / KB).toFixed(1)}KB 超過上限 ${(limit / KB).toFixed(0)}KB`)
  if (f.endsWith('.glb')) {
    const json = readGlb(f)
    if (!(json.extensionsUsed ?? []).includes('EXT_meshopt_compression')) fail(`${rel} 沒有 Meshopt 壓縮`)
    console.log(`  ${rel.padEnd(32)} ${(size / KB).toFixed(1).padStart(6)} KB  ${String(triangles(json)).padStart(6)} tris  ${(json.animations ?? []).map((a) => a.name).join('/')}`)
  }
}
if (total > LIMIT.total) fail(`public/models 總量 ${(total / KB / KB).toFixed(2)}MB 超過 2.5MB`)

// IRIS
const irisPath = join(ROOT, 'guide/iris.glb')
if (!existsSync(irisPath)) fail('缺 guide/iris.glb')
else {
  const json = readGlb(irisPath)
  const byName = new Map(json.nodes.map((n, i) => [n.name, { n, i }]))
  const mats = new Set()
  for (const name of GUIDE_NODES) {
    const hit = byName.get(name)
    if (!hit) fail(`IRIS 缺節點 ${name}`)
    else if (hit.n.mesh == null) fail(`IRIS 節點 ${name} 不是 Mesh`)
    else {
      const prims = json.meshes[hit.n.mesh].primitives
      if (prims.length !== 1) fail(`IRIS 節點 ${name} 有 ${prims.length} 個 primitive（要 1 個，否則 three 會變成 Group）`)
      if (mats.has(prims[0].material)) fail(`IRIS 節點 ${name} 跟別的節點共用材質`)
      mats.add(prims[0].material)
    }
  }
  const clips = (json.animations ?? []).map((a) => a.name)
  for (const c of GUIDE_CLIPS) if (!clips.includes(c)) fail(`IRIS 缺 clip ${c}`)
  // LensRing 的 rotation 留給引擎每幀轉；Body 以上不可以有位移
  const ring = byName.get('LensRing')?.i
  const body = byName.get('Rig')?.i
  for (const a of json.animations ?? [])
    for (const ch of a.channels) {
      if (ch.target.node === ring) fail(`clip ${a.name} 動到 LensRing（引擎要自己轉它）`)
      if (ch.target.node === body && ch.target.path === 'translation') {
        const acc = json.accessors[a.samplers[ch.sampler].output]
        if (acc.min && acc.max && acc.min.some((v, k) => Math.abs(v - acc.max[k]) > 1e-4)) fail(`clip ${a.name} 有根節點位移`)
      }
    }
  if (triangles(json) > 15000) fail(`IRIS ${triangles(json)} 三角面，超過 15k`)

  if (!byName.has('CharmMount')) fail('IRIS 缺掛點 CharmMount（LIFE.md §3.3）')
  else if (byName.get('CharmMount').n.mesh != null) fail('IRIS 的 CharmMount 應該是空節點')
}

// ───────────────────────── 生態資產（MW-20，LIFE.md §3） ─────────────────────────
{
  const catalog = readFileSync(new URL('../../src/life/catalog.ts', import.meta.url), 'utf8')
  const residents = [] // { kind, model: { pack, node, clips, maxTris } | null }
  let kind = null
  for (const line of catalog.split('\n')) {
    const k = line.match(/^\s+kind: '([\w-]+)',/)
    if (k) kind = k[1]
    const m = line.match(/^\s+model: (null|\{ pack: '([\w-]+)', node: '(\w+)', clips: \[([^\]]*)\], maxTris: (\d+) \})/)
    if (m && kind) {
      residents.push({ kind, model: m[1] === 'null' ? null : { pack: m[2], node: m[3], clips: [...m[4].matchAll(/'([^']+)'/g)].map((c) => c[1]), maxTris: +m[5] } })
      kind = null
    }
  }
  const parts = [...catalog.matchAll(/slot: '(\w+)', id: '([\w-]+)',.*node: '([\w-]+)', paired: (true|false)/g)].map((m) => ({ slot: m[1], id: m[2], node: m[3], paired: m[4] === 'true' }))
  if (residents.length !== 20) fail(`catalog.ts 讀到 ${residents.length} 種居民（應該 20）：check.mjs 的 regex 跟 catalog 的寫法對不上`)
  if (parts.length !== 12) fail(`catalog.ts 讀到 ${parts.length} 個零件（應該 12）`)

  const manifest = { packs: {}, nodes: {}, parts: {} }
  const packs = {}
  let lifeTotal = 0
  for (const f of files) if (f.slice(ROOT.length).startsWith('life/')) lifeTotal += statSync(f).size
  if (lifeTotal > LIFE_TOTAL) fail(`public/models/life 總量 ${(lifeTotal / KB).toFixed(0)}KB 超過 ${LIFE_TOTAL / KB}KB`)
  for (const pack of Object.keys(LIFE_PACKS)) {
    const path = join(ROOT, `life/${pack}.glb`)
    if (!existsSync(path)) {
      fail(`缺 life/${pack}.glb（bash tools/blender/build.sh life）`)
      continue
    }
    const json = readGlb(path)
    const subtree = (i) => [i, ...(json.nodes[i].children ?? []).flatMap(subtree)]
    const nodeTris = (i) => {
      const mesh = json.nodes[i].mesh
      return mesh == null ? 0 : json.meshes[mesh].primitives.reduce((n, p) => n + json.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0)
    }
    packs[pack] = { json, byName: new Map(json.nodes.map((n, i) => [n.name, i])), subtree, tris: (i) => subtree(i).reduce((n, k) => n + nodeTris(k), 0) }
    manifest.packs[pack] = { url: `/models/life/${pack}.glb`, sizeKB: +(statSync(path).size / KB).toFixed(1) }
  }

  // 居民
  const claimed = new Set()
  for (const { kind, model } of residents) {
    if (!existsSync(join(ROOT, `life/cards/${kind}.webp`))) fail(`缺收集冊圖 life/cards/${kind}.webp`)
    if (!model) continue
    const p = packs[model.pack]
    if (!p) continue
    const root = p.byName.get(model.node)
    if (root == null) {
      fail(`${model.pack}.glb 缺節點 ${model.node}（${kind}）`)
      continue
    }
    if (!p.json.scenes[0].nodes.includes(root)) fail(`${model.node} 不是根節點`)
    const inside = new Set(p.subtree(root))
    const tris = p.tris(root)
    if (tris > model.maxTris) fail(`${model.node} ${tris} 三角面，超過 ${model.maxTris}`)
    for (const i of inside) {
      const node = p.json.nodes[i]
      if (node.mesh == null) continue
      const prims = p.json.meshes[node.mesh].primitives
      if (prims.length !== 1) fail(`${node.name} 有 ${prims.length} 個 primitive（居民的葉子網格要 1 個）`)
      if (prims[0].attributes.COLOR_0 == null) fail(`${node.name} 沒有頂點色 COLOR_0（顏色與發光遮罩都在頂點色）`)
      const mat = p.json.materials[prims[0].material]?.name
      if (mat !== 'Life' && mat !== 'LifeGlass') fail(`${node.name} 的材質是 ${mat}（居民只用 Life／LifeGlass）`)
      if (node.children?.length) fail(`${node.name} 是網格卻有子節點（Meshopt 量化後名字會跑掉）`)
    }
    const clips = {}
    for (const name of model.clips) {
      const anim = (p.json.animations ?? []).find((a) => a.name === name)
      if (!anim) {
        fail(`${model.pack}.glb 缺 clip ${name}`)
        continue
      }
      claimed.add(name)
      let dur = 0
      for (const ch of anim.channels) {
        if (ch.target.node === root) fail(`clip ${name} 動到根節點 ${model.node}（位置要留給程式擺）`)
        else if (!inside.has(ch.target.node)) fail(`clip ${name} 動到別人的節點 ${p.json.nodes[ch.target.node].name}`)
        else if (p.json.nodes[ch.target.node].mesh != null) fail(`clip ${name} 直接動網格 ${p.json.nodes[ch.target.node].name}（要動它上面的樞紐）`)
        dur = Math.max(dur, p.json.accessors[anim.samplers[ch.sampler].input].max?.[0] ?? 0)
      }
      clips[name] = +dur.toFixed(2)
    }
    let lod1 = null
    const lod = p.byName.get(`${model.node}_LOD1`)
    if (LIFE_LOD.includes(model.node)) {
      if (lod == null) fail(`${model.pack}.glb 缺 ${model.node}_LOD1`)
      else {
        lod1 = p.tris(lod)
        if (lod1 > model.maxTris / 5) fail(`${model.node}_LOD1 ${lod1} 三角面，超過 ${model.maxTris / 5}`)
        const meshes = p.subtree(lod).filter((i) => p.json.nodes[i].mesh != null)
        if (meshes.length > 2) fail(`${model.node}_LOD1 有 ${meshes.length} 個網格（要合併：instancing 一種一個 draw call）`)
      }
    }
    manifest.nodes[model.node] = { kind, pack: model.pack, tris, lod1, meshes: [...inside].filter((i) => p.json.nodes[i].mesh != null).length, clips }
  }
  for (const [pack, p] of Object.entries(packs))
    for (const a of p.json.animations ?? []) if (!claimed.has(a.name)) fail(`${pack}.glb 多了 catalog 沒有的 clip ${a.name}`)

  // IRIS 零件
  const pp = packs['iris-parts']
  if (pp) {
    if ((pp.json.animations ?? []).length) fail('iris-parts.glb 不可以帶動畫')
    const glowOwner = new Map()
    for (const part of parts) {
      for (const name of part.paired ? [`${part.node}_L`, `${part.node}_R`] : [part.node]) {
        const i = pp.byName.get(name)
        if (i == null) {
          fail(`iris-parts.glb 缺零件 ${name}`)
          continue
        }
        const node = pp.json.nodes[i]
        if (node.mesh == null) {
          fail(`零件 ${name} 不是網格`)
          continue
        }
        const tris = pp.tris(i)
        if (tris > PART_TRIS) fail(`零件 ${name} ${tris} 三角面，超過 ${PART_TRIS}`)
        const mats = pp.json.meshes[node.mesh].primitives.map((pr) => pp.json.materials[pr.material].name)
        for (const m of mats) if (!PART_MATERIALS.test(m)) fail(`零件 ${name} 用了不認得的材質 ${m}`)
        const glows = mats.filter((m) => m.startsWith('Glow'))
        if ((part.slot === 'thruster' || part.slot === 'antenna') && glows.length !== 1) fail(`零件 ${name} 要有剛好一個 Glow* 材質（引擎單獨調亮度），現在 ${glows.length} 個`)
        for (const g of glows) {
          if (glowOwner.has(g)) fail(`零件 ${name} 跟 ${glowOwner.get(g)} 共用發光材質 ${g}`)
          glowOwner.set(g, name)
        }
        manifest.parts[name] = { slot: part.slot, id: part.id, tris, materials: mats }
      }
    }
  }

  const lifeFiles = files.filter((f) => f.slice(ROOT.length).startsWith('life/'))
  console.log(`  life 合計 ${(lifeTotal / KB).toFixed(0)} KB／上限 ${LIFE_TOTAL / KB} KB，${lifeFiles.length} 個檔`)
  if (process.argv.includes('--manifest')) {
    const out = new URL('../../src/assets3d/life/manifest.ts', import.meta.url).pathname
    writeFileSync(out, `// 由 \`node tools/blender/check.mjs --manifest\` 從 public/models/life/*.glb 產生（build.sh life 會跑），不要手改。\n// tris＝實際三角面數；lod1＝<Node>_LOD1 的三角面數（沒有 LOD 的是 null）；clips＝clip 名稱 → 長度（秒）。\nexport const LIFE_MANIFEST = ${JSON.stringify(manifest, null, 2)} as const\n`)
    console.log(`  寫了 ${out.slice(out.indexOf('src/'))}`)
  }
}

// 海報圖
for (const id of BODY_IDS) if (!existsSync(join(ROOT, `posters/${id}.webp`))) fail(`缺海報圖 posters/${id}.webp`)

console.log(`  總量 ${(total / KB).toFixed(0)} KB／上限 2560 KB，${files.length} 個檔`)
if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'))
  process.exit(1)
}
console.log('✓ 3D 資產符合 DESIGN.md §8.5、LIFE.md §3')
