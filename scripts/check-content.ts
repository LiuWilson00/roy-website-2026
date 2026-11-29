/**
 * 內容檢查：npm run content:check［-- --strict］
 *
 * - 照 src/content/schema.ts 的規則檢查全部作品與素材清單
 * - 檢查素材檔真的在 public/ 底下
 * - 預設：有 error 才失敗（exit 1），warn 只列出
 * - --strict（MW-8 上線前跑）：warn 也算失敗（draft、待確認數字、缺素材都要清掉）
 *
 * 擁有者：MW-1（凍結）。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SECTORS, experience, site, validateContent, worksScrollVh, type Issue } from '../src/content/index'
import { media, projects } from '../src/content/full'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const strict = process.argv.includes('--strict')

const issues: Issue[] = validateContent(projects, media)

for (const m of media) {
  for (const item of m.items) {
    for (const p of [item.src, item.poster]) {
      if (p && !fs.existsSync(path.join(root, 'public', p))) {
        issues.push({ level: 'error', where: `media/${m.slug}`, message: `找不到檔案 public${p}` })
      }
    }
  }
}

const experienceIds = new Set(experience.map((e) => e.id))
for (const p of projects) {
  if (p.experienceId && !experienceIds.has(p.experienceId)) {
    issues.push({ level: 'error', where: `projects/${p.slug}`, message: `experienceId「${p.experienceId}」不在 resume.json` })
  }
}

const works = SECTORS.find((s) => s.id === 'works')!
const featured = projects.filter((p) => p.tier === 'featured')
for (const p of featured) {
  if (p.body && !works.bodies.includes(p.body)) {
    issues.push({ level: 'error', where: `projects/${p.slug}`, message: `body ${p.body} 不在 voyage.ts 的 works.bodies` })
  }
}
if (featured.length > 0 && worksScrollVh(featured.length) !== works.scrollVh) {
  issues.push({
    level: 'warn',
    where: 'voyage',
    message: `featured 有 ${featured.length} 顆，works.scrollVh 應為 ${worksScrollVh(featured.length)}（現在 ${works.scrollVh}；引擎實際用 worksScrollVh() 算）`,
  })
}
if (site.status === 'draft') issues.push({ level: 'warn', where: 'site', message: 'site.ts 還是 draft' })

const errors = issues.filter((i) => i.level === 'error')
const warns = issues.filter((i) => i.level === 'warn')
for (const i of issues) console.log(`${i.level === 'error' ? '✗' : '!'} [${i.where}] ${i.message}`)
console.log(`\n作品 ${projects.length}（featured ${featured.length}）· 素材清單 ${media.length} · error ${errors.length} · warn ${warns.length}`)

if (errors.length > 0 || (strict && warns.length > 0)) process.exit(1)
