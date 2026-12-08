/**
 * 履歷 HTML／PDF 產生器（2026-12 版：單欄、ATS 友善）
 *
 * 內容全部讀 src/data/resume.json（網站也讀同一份）；這裡只有版型。
 * - HTML 寫到 docs/resume/resume-{zh,en}.html（commit 進 repo，之後改版直接看這兩個檔）
 * - --pdf：用本機 Chrome／Chromium headless 印成 A4（可用 CHROME_PATH 指定），
 *   放到 public/resume/resume-{zh,en}.pdf（網站下載用），再複製一份 104 附件檔名的到 docs/resume/
 *   （「劉為 - Software Engineer.pdf」「Wei Liu - Software Engineer.pdf」）。
 *
 * 版型原則：單欄、真文字（不轉圖）、標準區塊標題、沒有表格／圖示／QR code，聯絡方式只用 resume.json 有的。
 *
 *   npm run resume        # 兩種語言的 HTML
 *   npm run resume:pdf    # HTML + PDF
 */

import { execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

type Language = 'zh' | 'en'

interface Resume {
  profile: {
    name: string
    nameEn: string
    nickname: string
    title: string
    titleEn: string
    focus: string
    focusEn: string
    location: string
    locationEn: string
    summary: string
    summaryEn: string
    education: { school: string; schoolEn: string; degree: string; degreeEn: string; period: string[] }[]
  }
  experience: {
    id: string
    company: string
    companyEn: string
    title: string
    titleEn: string
    period: string[]
    summary: string
    summaryEn: string
    responsibilities: string[]
    responsibilitiesEn: string[]
    techStack: string[]
  }[]
  skills: { id: string; name: string; nameEn: string; years: string; rows: string[][]; rowsEn: string[][] }[]
  contact: { email: string; github: string; linkedin: string; cake: string }
}

const SITE = 'https://roy-dev.com'

const T = {
  zh: {
    fileTitle: '劉為 - Software Engineer',
    summary: '簡介',
    experience: '工作經歷',
    skills: '專長',
    education: '學歷',
    tech: '技術',
    present: '至今',
    years: '年',
  },
  en: {
    fileTitle: 'Wei Liu - Software Engineer',
    summary: 'Summary',
    experience: 'Experience',
    skills: 'Skills',
    education: 'Education',
    tech: 'Tech',
    present: 'Present',
    years: 'yrs',
  },
} as const

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const period = (p: string[], lang: Language) => `${p[0]} – ${p[1] === 'now' ? T[lang].present : p[1]}`
const bare = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

function renderResume(r: Resume, lang: Language): string {
  const t = T[lang]
  const zh = lang === 'zh'
  const p = r.profile
  const c = r.contact
  const sep = zh ? '｜' : ' | '

  const name = zh ? `${p.name} <span class="alt">${esc(p.nameEn)} (${esc(p.nickname)})</span>` : `${esc(p.nameEn)} <span class="alt">(${esc(p.nickname)}) ${esc(p.name)}</span>`
  const contacts = [
    `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`,
    `<a href="${SITE}">${bare(SITE)}</a>`,
    `<a href="${esc(c.github)}">${esc(bare(c.github))}</a>`,
    `<a href="${esc(c.linkedin)}">${esc(bare(c.linkedin))}</a>`,
    `<a href="${esc(c.cake)}">${esc(bare(c.cake))}</a>`,
    esc(zh ? p.location : p.locationEn),
  ].join('<span class="dot"> · </span>')

  const jobs = r.experience
    .map((e) => {
      const bullets = (zh ? e.responsibilities : e.responsibilitiesEn).map((b) => `<li>${esc(b)}</li>`).join('')
      return `
      <article class="job">
        <div class="job-head">
          <h3>${esc(zh ? e.company : e.companyEn)}<span class="sep">${sep}</span><span class="role">${esc(zh ? e.title : e.titleEn)}</span></h3>
          <span class="period">${period(e.period, lang)}</span>
        </div>
        <p class="job-summary">${esc(zh ? e.summary : e.summaryEn)}</p>
        <ul>${bullets}</ul>
        <p class="tech"><strong>${t.tech}${zh ? '：' : ': '}</strong>${esc(e.techStack.join(zh ? '、' : ', '))}</p>
      </article>`
    })
    .join('')

  const skills = r.skills
    .map((s) => {
      const rows = (zh ? s.rows : s.rowsEn).map((row) => row.join(zh ? '、' : ', ')).join(sep)
      return `<li><strong>${esc(zh ? s.name : s.nameEn)}${zh ? '：' : ': '}</strong>${esc(rows)}</li>`
    })
    .join('')

  const edu = p.education
    .map(
      (e) =>
        `<li><div class="job-head"><span><strong>${esc(zh ? e.school : e.schoolEn)}</strong>${sep}${esc(zh ? e.degree : e.degreeEn)}</span><span class="period">${period(e.period, lang)}</span></div></li>`,
    )
    .join('')

  return `<!doctype html>
<html lang="${zh ? 'zh-Hant' : 'en'}">
<head>
<meta charset="utf-8">
<title>${t.fileTitle}</title>
<meta name="author" content="${esc(p.nameEn)}">
<style>
  @page { size: A4; margin: 14mm 15mm 14mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    color: #1a1d24;
    font-family: -apple-system, "Helvetica Neue", Helvetica, Arial, "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif;
    font-size: ${zh ? '9.6pt' : '9.4pt'};
    line-height: ${zh ? 1.55 : 1.45};
  }
  a { color: inherit; text-decoration: none; }
  h1, h2, h3, p, ul { margin: 0; }
  header { padding-bottom: 8pt; border-bottom: 1.2pt solid #1a1d24; }
  h1 { font-size: 20pt; line-height: 1.2; font-weight: 700; letter-spacing: ${zh ? '0.04em' : '0'}; }
  h1 .alt { font-size: 11pt; font-weight: 500; color: #5b6272; letter-spacing: 0; }
  .headline { margin-top: 2pt; font-size: 11pt; font-weight: 600; }
  .headline .focus { color: #0b5f86; font-weight: 500; }
  .contacts { margin-top: 4pt; color: #3d4350; font-size: 8.8pt; }
  .dot { color: #9aa0ab; }
  .contacts a { white-space: nowrap; }
  section { margin-top: 10pt; }
  h2 {
    font-size: 10.5pt; font-weight: 700; letter-spacing: ${zh ? '0.12em' : '0.08em'}; text-transform: uppercase;
    color: #0b5f86; padding-bottom: 2pt; margin-bottom: 5pt; border-bottom: 0.6pt solid #c9ced8;
  }
  .job { margin-top: 7pt; break-inside: avoid; }
  .job:first-of-type { margin-top: 0; }
  .job-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10pt; }
  h3 { font-size: 10.2pt; font-weight: 700; }
  h3 .sep { color: #9aa0ab; font-weight: 400; }
  h3 .role { font-weight: 600; }
  .period { flex: none; color: #4b5160; font-size: 9pt; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .job-summary { color: #4b5160; margin-top: 1pt; }
  ul { padding-left: 13pt; margin-top: 2pt; }
  li { margin-top: 1.2pt; }
  .tech { margin-top: 2pt; color: #4b5160; font-size: 8.8pt; }
  .tech strong { color: #1a1d24; font-weight: 600; }
  .plain { list-style: none; padding-left: 0; }
  .plain li { margin-top: 2.5pt; }
</style>
</head>
<body>
  <header>
    <h1>${name}</h1>
    <p class="headline">${esc(zh ? p.title : p.titleEn)}${zh ? '（Senior Software Engineer）' : ''}<span class="dot"> · </span><span class="focus">${esc(zh ? p.focus : p.focusEn)}</span></p>
    <p class="contacts">${contacts}</p>
  </header>

  <section>
    <h2>${t.summary}</h2>
    <p>${esc(zh ? p.summary : p.summaryEn)}</p>
  </section>

  <section>
    <h2>${t.experience}</h2>
    ${jobs}
  </section>

  <section>
    <h2>${t.skills}</h2>
    <ul class="plain">${skills}</ul>
  </section>

  <section>
    <h2>${t.education}</h2>
    <ul class="plain">${edu}</ul>
  </section>

</body>
</html>
`
}

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter((p): p is string => !!p)

function printPdf(htmlPath: string, pdfPath: string): boolean {
  const chrome = CHROME_CANDIDATES.find((p) => fs.existsSync(p))
  if (!chrome) return false
  // Chrome headless 偶爾第一次會失敗（沒產檔）：重試一次
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      fs.rmSync(pdfPath, { force: true })
      execFileSync(
        chrome,
        ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=5000', `--print-to-pdf=${pdfPath}`, `file://${htmlPath}`],
        { stdio: 'ignore', timeout: 60_000 },
      )
      if (fs.existsSync(pdfPath)) return true
    } catch {
      /* 再試一次 */
    }
  }
  return false
}

function main() {
  const args = process.argv.slice(2)
  const withPdf = args.includes('--pdf')
  const langs: Language[] = args.includes('--all') ? ['zh', 'en'] : [args.includes('--en') ? 'en' : 'zh']

  const resume: Resume = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/resume.json'), 'utf-8'))
  const outDir = path.join(ROOT, 'docs/resume')
  const publicDir = path.join(ROOT, 'public/resume')
  fs.mkdirSync(outDir, { recursive: true })

  for (const lang of langs) {
    const htmlPath = path.join(outDir, `resume-${lang}.html`)
    fs.writeFileSync(htmlPath, renderResume(resume, lang), 'utf-8')
    console.log(`✅ ${path.relative(ROOT, htmlPath)}`)
    if (!withPdf) continue

    fs.mkdirSync(publicDir, { recursive: true })
    const pdfPath = path.join(publicDir, `resume-${lang}.pdf`)
    if (!printPdf(htmlPath, pdfPath)) {
      console.error(`⚠️ PDF 產生失敗：裝 Chrome 或設 CHROME_PATH；也可以用瀏覽器開 ${htmlPath} 列印成 PDF`)
      process.exitCode = 1
      continue
    }
    const named = path.join(outDir, `${T[lang].fileTitle}.pdf`)
    fs.copyFileSync(pdfPath, named)
    console.log(`✅ ${path.relative(ROOT, pdfPath)}  →  ${path.relative(ROOT, named)}`)
  }
}

main()
