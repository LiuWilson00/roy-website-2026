#!/usr/bin/env node
/**
 * MW-31 短影片：從航程位置 a 等速（頭尾緩）捲到 b，錄成 mp4（CDP screencast → ffmpeg，30fps）。
 *   node tools/perf/clip.mjs --base http://localhost:5302 --out x.mp4 --from 640 --to 740 --sec 7
 * base 是已經在跑的 vite preview。需要 ffmpeg。畫面更新率受 screencast 限制，不能拿來判斷幀率（那個看 fps.mjs）。
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((p) => p.trim().split(/\s+/)))
const [from, to, sec] = [Number(args.from), Number(args.to), Number(args.sec ?? 6)]
const dir = mkdtempSync(join(tmpdir(), 'mw31-clip-'))
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage()
  await page.addInitScript(() => localStorage.setItem('preferred-language', 'en'))
  await page.goto(`${args.base}/voyage.html?debug=1&life-hour=12&tier=high`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate((s) => {
    document.querySelector('.debug').style.display = 'none'
    window.scrollTo(0, s * window.__voyage.state.vhPx)
  }, from)
  await page.waitForTimeout(4000)
  const cdp = await page.context().newCDPSession(page)
  const frames = []
  cdp.on('Page.screencastFrame', (f) => {
    const file = join(dir, `${String(frames.length).padStart(5, '0')}.jpg`)
    writeFileSync(file, Buffer.from(f.data, 'base64'))
    frames.push([file, f.metadata.timestamp])
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85 })
  await page.evaluate(
    ([a, b, ms]) =>
      new Promise((done) => {
        const t0 = performance.now()
        const step = (now) => {
          const t = Math.min(1, Math.max(0, (now - t0) / ms))
          window.scrollTo(0, (a + (b - a) * (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)) * window.__voyage.state.vhPx)
          if (t < 1) requestAnimationFrame(step)
          else setTimeout(done, 1200)
        }
        requestAnimationFrame(step)
      }),
    [from, to, sec * 1000],
  )
  await cdp.send('Page.stopScreencast')
  const list = frames.map(([f, t], i) => `file '${f}'\nduration ${Math.max(0.001, (frames[i + 1]?.[1] ?? t + 0.03) - t).toFixed(4)}`).join('\n')
  writeFileSync(join(dir, 'list.txt'), list)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'fps=30,scale=960:-2', '-c:v', 'libx264', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', args.out])
  console.log(`${args.out} ${frames.length} frames`)
} finally {
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
