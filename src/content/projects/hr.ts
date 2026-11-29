/**
 * 政府機關差勤系統（archive）。事實來源：docs/redesign/projects/hr/facts.md。
 */
import type { Project } from '../schema'

export const hr: Project = {
  slug: 'hr',
  tier: 'archive',
  order: 150,
  status: 'ready',
  title: { zh: "政府機關差勤系統", en: "Government HR & Attendance System" },
  tagline: { zh: "政府機關的差勤、線上簽核、薪資與總務系統", en: "Attendance, e-approvals, payroll and admin for a government agency" },
  category: 'internal',
  period: { start: '2018-09', end: '2019-11' },
  experienceId: 'huanji',
  role: { zh: "工程師", en: "Engineer" },
  responsibilities: [
    { zh: "系統維護與開發、資料庫維護、版本部署", en: "Maintenance and development, database administration and releases" },
    { zh: "客戶溝通與資料移轉", en: "Client coordination and data migration" },
  ],
  stack: ['C#', 'ASP.NET MVC', 'MS SQL', 'IIS'],
  metrics: [],
  highlights: [
    { zh: "差勤、簽核、薪資整合在一套系統", en: "Attendance, approvals and payroll in one system" },
  ],
  links: [],
  disclosure: 'masked',
}
