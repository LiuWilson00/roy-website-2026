#!/usr/bin/env node
/**
 * 把現成的圖／影片轉成規格檔（不經 Playwright）。
 *
 *   node tools/capture/convert.mjs image <來源.png|jpg> <slug> <序號> <id> [web|desktop|phone]
 *   node tools/capture/convert.mjs video <來源.webm|mov|mp4> <slug> <序號> <id> [起始秒] [長度秒]
 *
 * 輸出到 public/media/projects/<slug>/<nn>-<id>.{webp,mp4,poster.webp}
 * 注意：圖會置中裁成規格比例（16:10 或手機 390:844），來源比例差太多先自己裁。
 */
import { join } from 'node:path'
import { MEDIA_ROOT, toWebp, toMp4 } from './lib.mjs'

const [mode, src, slug, n, id, a, b] = process.argv.slice(2)
if (!mode || !src || !slug || !n || !id) {
  console.error('用法見檔頭註解')
  process.exit(1)
}
const base = join(MEDIA_ROOT, slug, `${String(n).padStart(2, '0')}-${id}`)
if (mode === 'image') {
  console.log(toWebp(src, `${base}.webp`, a || 'web'))
} else if (mode === 'video') {
  console.log(toMp4(src, `${base}.mp4`, { ss: a != null ? Number(a) : undefined, t: b != null ? Number(b) : undefined }))
} else {
  console.error(`未知模式 ${mode}`)
  process.exit(1)
}
