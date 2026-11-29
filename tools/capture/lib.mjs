/**
 * 作品素材擷取共用函式（MW-2）。規格：docs/redesign/DESIGN.md §8.1–8.3。
 *
 * 用法（每個專案一支 tools/capture/projects/<slug>.mjs）：
 *
 *   import { openPage, shot, record, finish } from '../lib.mjs'
 *   const { browser, page } = await openPage({ kind: 'web' })       // 'web' | 'phone'
 *   await page.goto('http://localhost:3000')
 *   await shot(page, 'cadasu-pro', 1, 'dashboard')                   // → public/media/projects/cadasu-pro/01-dashboard.webp
 *   await record({ kind: 'web' }, 'cadasu-pro', 2, 'flow-upload', async (page) => { ...操作 6–12 秒... })
 *   await finish(browser)
 *
 * 原始 PNG／webm 留在 worktrees/_sources/_raw/<slug>/（不進 repo）。
 */
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, statSync, existsSync, rmSync, readdirSync, renameSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO = resolve(HERE, '../..')
export const MEDIA_ROOT = join(REPO, 'public/media/projects')
/** 原始檔放座位根目錄的 worktrees/_sources/_raw（被 gitignore） */
export const RAW_ROOT = process.env.MW_RAW_ROOT || '/Users/weiliu/Desktop/Projects/my-website-2026/worktrees/_sources/_raw'

export const SPEC = {
  web: { viewport: { width: 1440, height: 900 }, dpr: 2, out: { w: 1920, h: 1200 }, maxKB: 180 },
  desktop: { viewport: { width: 1440, height: 900 }, dpr: 2, out: { w: 1920, h: 1200 }, maxKB: 180 },
  phone: { viewport: { width: 390, height: 844 }, dpr: 3, out: { w: 780, h: 1688 }, maxKB: 120 },
  video: { viewport: { width: 1600, height: 1000 }, out: { w: 1600, h: 1000 }, maxKB: 1500 },
}

const pad = (n) => String(n).padStart(2, '0')
const kb = (f) => Math.round(statSync(f).size / 1024)

/** 隱藏捲軸與游標閃爍，截圖才乾淨 */
const CLEAN_CSS = `
  *::-webkit-scrollbar { display: none !important; }
  * { scrollbar-width: none !important; caret-color: transparent !important; }
`

export async function openPage({ kind = 'web', colorScheme = 'dark', locale = 'zh-TW', storageState } = {}) {
  const spec = SPEC[kind]
  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: spec.viewport,
    deviceScaleFactor: spec.dpr,
    colorScheme,
    locale,
    timezoneId: 'Asia/Taipei',
    isMobile: kind === 'phone',
    hasTouch: kind === 'phone',
    storageState,
  })
  const page = await context.newPage()
  page.on('load', () => page.addStyleTag({ content: CLEAN_CSS }).catch(() => {}))
  return { browser, context, page }
}

/**
 * PNG → WebP，縮到規格尺寸，品質從 82 往下降到符合大小上限。
 * fit：'cover'（預設，置中裁到 16:10）或 'exact'（來源已是正確比例）。
 */
export function toWebp(srcPng, outWebp, kind = 'web') {
  const { out, maxKB } = SPEC[kind]
  mkdirSync(dirname(outWebp), { recursive: true })
  // 先用 ffmpeg 縮放＋置中裁切成精確尺寸，再交給 cwebp
  const tmp = outWebp.replace(/\.webp$/, '.tmp.png')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', srcPng,
    '-vf', `scale=${out.w}:${out.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${out.w}:${out.h}`,
    '-frames:v', '1', '-update', '1', tmp])
  let q = 82
  for (;;) {
    execFileSync('cwebp', ['-quiet', '-q', String(q), '-m', '6', '-sharp_yuv', tmp, '-o', outWebp])
    if (kb(outWebp) <= maxKB || q <= 40) break
    q -= 6
  }
  rmSync(tmp)
  return { file: outWebp, width: out.w, height: out.h, kb: kb(outWebp), quality: q }
}

/** 截目前畫面 → public/media/projects/<slug>/<nn>-<id>.webp */
export async function shot(page, slug, n, id, { kind = 'web', settleMs = 400, clip } = {}) {
  await page.waitForTimeout(settleMs)
  const raw = join(RAW_ROOT, slug, `${pad(n)}-${id}.png`)
  mkdirSync(dirname(raw), { recursive: true })
  await page.screenshot({ path: raw, clip, animations: 'disabled', caret: 'hide' })
  const res = toWebp(raw, join(MEDIA_ROOT, slug, `${pad(n)}-${id}.webp`), kind)
  console.log(`[shot] ${slug}/${pad(n)}-${id}.webp ${res.width}x${res.height} ${res.kb}KB q${res.quality}`)
  return res
}

/** 任意影片（webm/mov/mp4）→ 規格 MP4＋poster。ss／t 可裁時間。 */
export function toMp4(srcVideo, outMp4, { ss, t, crf = 26 } = {}) {
  const { out, maxKB } = SPEC.video
  mkdirSync(dirname(outMp4), { recursive: true })
  const vf = `scale=${out.w}:${out.h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${out.w}:${out.h},fps=30`
  for (;;) {
    const args = ['-y', '-loglevel', 'error']
    if (ss != null) args.push('-ss', String(ss))
    args.push('-i', srcVideo)
    if (t != null) args.push('-t', String(t))
    args.push('-vf', vf, '-c:v', 'libx264', '-crf', String(crf), '-preset', 'slow',
      '-movflags', '+faststart', '-pix_fmt', 'yuv420p', '-an', outMp4)
    execFileSync('ffmpeg', args)
    if (kb(outMp4) <= maxKB || crf >= 36) break
    crf += 2
  }
  const poster = outMp4.replace(/\.mp4$/, '.poster.webp')
  const tmp = outMp4.replace(/\.mp4$/, '.poster.tmp.png')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', outMp4, '-frames:v', '1', '-update', '1', tmp])
  execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', tmp, '-o', poster])
  rmSync(tmp)
  const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', outMp4]).toString().trim())
  return { file: outMp4, poster, width: out.w, height: out.h, kb: kb(outMp4), crf, seconds: Math.round(dur * 10) / 10 }
}

/**
 * 錄一段操作 → <nn>-<id>.mp4 ＋ <nn>-<id>.poster.webp。
 * act(page) 裡做 6–12 秒的示範；prepare(page) 先把畫面帶到起點（會被 trimStart 秒數裁掉）。
 */
export async function record(opts, slug, n, id, act, { prepare, trimStart = 0, maxSeconds = 12, colorScheme = 'dark', locale = 'zh-TW', storageState } = {}) {
  const dir = join(RAW_ROOT, slug, `video-${pad(n)}-${id}`)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: SPEC.video.viewport,
    deviceScaleFactor: 1,
    colorScheme, locale, timezoneId: 'Asia/Taipei', storageState,
    recordVideo: { dir, size: SPEC.video.viewport },
  })
  const page = await context.newPage()
  page.on('load', () => page.addStyleTag({ content: CLEAN_CSS }).catch(() => {}))
  const t0 = Date.now()
  if (prepare) await prepare(page)
  const lead = (Date.now() - t0) / 1000 + trimStart
  await act(page)
  await context.close()
  await browser.close()
  const webm = readdirSync(dir).find((f) => f.endsWith('.webm'))
  const raw = join(RAW_ROOT, slug, `${pad(n)}-${id}.webm`)
  renameSync(join(dir, webm), raw)
  rmSync(dir, { recursive: true, force: true })
  const res = toMp4(raw, join(MEDIA_ROOT, slug, `${pad(n)}-${id}.mp4`), { ss: lead, t: maxSeconds })
  console.log(`[record] ${slug}/${pad(n)}-${id}.mp4 ${res.seconds}s ${res.kb}KB crf${res.crf}`)
  return res
}

export async function finish(browser) {
  if (browser) await browser.close()
}

export { existsSync }
