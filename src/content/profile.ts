/**
 * 個人資料（經歷、技能、核心價值、聯絡）— 從 src/data/resume.json 轉成 schema 的格式。
 *
 * resume.json 仍是這些資料的**唯一來源**：履歷 PDF（npm run resume）也讀它。
 * 要改經歷／技能就改 resume.json（擁有者 MW-5），這個檔只做轉換，不放內容。
 */
import resumeJson from '../data/resume.json'
import type { ContactChannel, CoreValue, ExperienceEntry, Period, SkillGroup } from './schema'

/** '2023/11' → '2023-11'；'now' → 'present' */
const ym = (s: string): string => (s === 'now' ? 'present' : s.replace('/', '-'))

const toPeriod = (p: string[]): Period | 'long-term' =>
  p[0] === 'long-term' ? 'long-term' : { start: ym(p[0]), end: ym(p[1] ?? 'now') }

const zip = (zh: string[], en: string[]) => zh.map((z, i) => ({ zh: z, en: en[i] ?? z }))

export const experience: ExperienceEntry[] = resumeJson.experience.map((e) => ({
  id: e.id,
  company: { zh: e.company, en: e.companyEn },
  title: { zh: e.title, en: e.titleEn },
  period: toPeriod(e.period),
  summary: { zh: e.summary, en: e.summaryEn },
  responsibilities: zip(e.responsibilities, e.responsibilitiesEn),
  stack: e.techStack,
}))

export const skills: SkillGroup[] = resumeJson.skills.map((s) => ({
  id: s.id,
  name: { zh: s.name, en: s.nameEn },
  years: s.years,
  technologies: s.technologies,
  rows: s.rows.map((row, i) => zip(row, s.rowsEn[i] ?? row)),
  highlights: zip(s.highlights, s.highlightsEn),
}))

export const coreValues: CoreValue[] = resumeJson.coreValues.map((v) => ({
  id: v.id,
  glyph: v.icon,
  title: { zh: v.title, en: v.titleEn },
  subtitle: { zh: v.subtitle, en: v.subtitleEn },
  body: { zh: v.description, en: v.descriptionEn },
}))

const p = resumeJson.profile

/** 首頁／履歷 PDF 的抬頭：名字、職稱、一句話簡介、學歷 */
export const profile = {
  name: { zh: p.name, en: p.nameEn },
  nickname: p.nickname,
  title: { zh: p.title, en: p.titleEn },
  focus: { zh: p.focus, en: p.focusEn },
  location: { zh: p.location, en: p.locationEn },
  years: p.years,
  tagline: { zh: p.tagline, en: p.taglineEn },
  summary: { zh: p.summary, en: p.summaryEn },
  education: p.education.map((e) => ({
    school: { zh: e.school, en: e.schoolEn },
    degree: { zh: e.degree, en: e.degreeEn },
    period: { start: ym(e.period[0]), end: ym(e.period[1]) } as Period,
  })),
}

const c = resumeJson.contact

export const contact: ContactChannel[] = [
  { id: 'email', label: { zh: 'Email', en: 'Email' }, display: c.email, href: `mailto:${c.email}` },
  { id: 'github', label: { zh: 'GitHub', en: 'GitHub' }, display: c.github.replace('https://github.com/', ''), href: c.github },
  { id: 'linkedin', label: { zh: 'LinkedIn', en: 'LinkedIn' }, display: 'Wei Liu', href: c.linkedin },
  { id: 'cake', label: { zh: 'Cake', en: 'Cake' }, display: 'CakeResume', href: c.cake },
  // 履歷 PDF：npm run resume:pdf 產生並複製到 public/resume/。英文版是 /resume/resume-en.pdf（畫面依語言換檔名）
  { id: 'resume', label: { zh: '履歷 PDF', en: 'Résumé PDF' }, display: 'resume-zh.pdf', href: '/resume/resume-zh.pdf' },
]
