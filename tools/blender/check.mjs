#!/usr/bin/env node
/**
 * MW-4 資產檢查（不用任何套件，直接讀 glb 的 JSON chunk）：
 *   node tools/blender/check.mjs
 * 檢查 DESIGN.md §8.5 的規格：檔案大小上限、public/models 總量、IRIS 的節點／clip／獨立材質／三角面數、Meshopt、海報圖。
 * 有不合格就 exit 1。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = new URL('../../public/models/', import.meta.url).pathname
const KB = 1024
const LIMIT = { guide: 350 * KB, body: 250 * KB, poster: 120 * KB, total: 2.5 * KB * KB }
const GUIDE_NODES = ['Body', 'LensRing', 'Lens', 'ThrusterL', 'ThrusterR', 'Antenna']
const GUIDE_CLIPS = ['idle', 'cruise', 'boost', 'scan', 'dock']
const BODY_IDS = [
  'launchpad', 'homeworld', 'beacon', 'nebula', 'planet-cadasu-pro', 'planet-cadasu-saas', 'planet-ghost',
  'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'asteroid-belt', 'signal-station',
]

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
  const limit = rel.startsWith('guide/') ? LIMIT.guide : rel.startsWith('posters/') ? LIMIT.poster : LIMIT.body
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
}

// 海報圖
for (const id of BODY_IDS) if (!existsSync(join(ROOT, `posters/${id}.webp`))) fail(`缺海報圖 posters/${id}.webp`)

console.log(`  總量 ${(total / KB).toFixed(0)} KB／上限 2560 KB，${files.length} 個檔`)
if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'))
  process.exit(1)
}
console.log('✓ 3D 資產符合 DESIGN.md §8.5')
