/**
 * 產生首屏用的作品摘要：npm run content:summary（npm run build 會先跑這個）
 * 來源 src/content/projects/**、media/** → src/content/generated/summary.json
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { media, projects } from '../src/content/full'
import { planetsOf, summarize } from '../src/content/summary'

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/content/generated')
fs.mkdirSync(dir, { recursive: true })

function write(name: string, data: unknown) {
  const out = path.join(dir, name)
  const json = JSON.stringify(data, null, 1) + '\n'
  if (fs.existsSync(out) && fs.readFileSync(out, 'utf8') === json) return console.log(`content summary: ${name} up to date`)
  fs.writeFileSync(out, json)
  console.log(`content summary: wrote ${path.relative(process.cwd(), out)}`)
}

write('summary.json', summarize(projects, media))
write('planets.json', planetsOf(projects))
