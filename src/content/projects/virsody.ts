/**
 * Virsody 線上策展平台（archive）。事實來源：docs/redesign/projects/virsody/facts.md。
 */
import type { Project } from '../schema'

export const virsody: Project = {
  slug: 'virsody',
  tier: 'archive',
  order: 100,
  status: 'ready',
  title: { zh: "Virsody 線上策展平台", en: "Virsody Virtual Exhibitions" },
  tagline: { zh: "打開網頁就能佈展的 3D 虛擬展覽空間", en: "Browser-based 3D virtual exhibition spaces — no app required" },
  category: 'web',
  period: { start: '2025-03', end: '2025-06' },
  experienceId: 'beardo',
  role: { zh: "前端工程師（實景展間與後台）", en: "Frontend Engineer (real-world showrooms and admin)" },
  responsibilities: [
    { zh: "實景展間前端（Matterport＋three.js）", en: "Real-world showroom front end (Matterport + three.js)" },
    { zh: "管理後台功能", en: "Admin console features" },
  ],
  stack: ['Next.js', 'React', 'three.js', 'Matterport SDK'],
  metrics: [],
  highlights: [
    { zh: "實景掃描展間與 3D 物件整合", en: "Combined scanned real-world spaces with 3D objects" },
  ],
  links: [
    { kind: 'site', label: { zh: "官網", en: "Website" }, href: 'https://virsody.io/' },
  ],
  disclosure: 'public',
}
