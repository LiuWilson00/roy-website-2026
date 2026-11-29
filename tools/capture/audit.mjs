#!/usr/bin/env node
/**
 * 檢查 public/media/projects/ 是否符合 DESIGN.md §8：尺寸、大小上限、命名、每專案 ≤ 4MB、
 * 每支影片有 poster、每專案最多 2 支影片，並核對 src/content/media/<slug>.ts 有列到每個檔。
 *
 *   node tools/capture/audit.mjs          有違規就 exit 1
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { MEDIA_ROOT, REPO } from './lib.mjs'

const probe = (f) => {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'csv=p=0', f]).toString().trim().split('\n')
  const [w, h] = out[0].split(',').map(Number)
  return { w, h, dur: Number(out[1] || 0) }
}
const NAME = /^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*(\.poster)?\.(webp|mp4)$/
let bad = 0
const fail = (m) => { bad++; console.log(`  ✗ ${m}`) }

for (const slug of readdirSync(MEDIA_ROOT).filter((d) => statSync(join(MEDIA_ROOT, d)).isDirectory()).sort()) {
  const dir = join(MEDIA_ROOT, slug)
  const files = readdirSync(dir).filter((f) => !f.startsWith('.')).sort()
  const total = files.reduce((s, f) => s + statSync(join(dir, f)).size, 0)
  const manifestPath = join(REPO, 'src/content/media', `${slug}.ts`)
  const manifest = existsSync(manifestPath) ? readFileSync(manifestPath, 'utf8') : ''
  console.log(`${slug}  ${files.length} 檔  ${(total / 1048576).toFixed(2)} MB`)
  if (!manifest) fail('沒有 src/content/media/' + slug + '.ts')
  if (total > 4 * 1048576) fail('資料夾超過 4 MB')
  if (files.filter((f) => f.endsWith('.mp4')).length > 2) fail('影片超過 2 支')
  for (const f of files) {
    const p = join(dir, f)
    const kb = Math.round(statSync(p).size / 1024)
    if (f === 'logo.svg') continue
    if (!NAME.test(f)) { fail(`${f}：檔名不合規格（<nn>-<id>.webp|mp4）`); continue }
    if (manifest && !manifest.includes(`/media/projects/${slug}/${f}`)) fail(`${f}：素材清單沒列到`)
    const { w, h, dur } = probe(p)
    if (f.endsWith('.mp4')) {
      if (w !== 1600 || h !== 1000) fail(`${f}：${w}x${h}，要 1600x1000`)
      if (kb > 1500) fail(`${f}：${kb} KB > 1500`)
      if (dur < 5 || dur > 12.5) fail(`${f}：${dur.toFixed(1)}s，要 6–12 秒`)
      if (!files.includes(f.replace('.mp4', '.poster.webp'))) fail(`${f}：缺 poster`)
    } else if (f.includes('.poster.')) {
      if (w !== 1600 || h !== 1000) fail(`${f}：${w}x${h}，要 1600x1000`)
    } else if (w === 780 && h === 1688) {
      if (kb > 120) fail(`${f}：${kb} KB > 120（手機）`)
    } else if (w === 1920 && h === 1200) {
      if (kb > 180) fail(`${f}：${kb} KB > 180`)
    } else {
      fail(`${f}：${w}x${h}，要 1920x1200 或 780x1688`)
    }
  }
}
console.log(bad ? `\n${bad} 項不合規格` : '\n全部符合規格')
process.exit(bad ? 1 : 0)
