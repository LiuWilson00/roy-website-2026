/**
 * 三個星座的圖形（DESIGN.md §4.2：節點座標寫在區域自己的設定檔）。
 * 畫布是 1000×800（SVG viewBox）；每個星座佔一塊，`box` 是手機只畫那一個星座時的取景。
 * key＝src/data/resume.json skills[].id；星的名字要跟 technologies 的字串一樣。
 * 設定裡沒有的技術（之後新增的）會自動排在星座外圈，不會消失。
 */
export interface ConstellationShape {
  /** 取景框：x y w h */
  box: [number, number, number, number]
  /** 技術名稱 → 座標；mag＝星等（1 最亮、3 最小） */
  stars: Record<string, { x: number; y: number; mag?: 1 | 2 | 3; label?: 'left' | 'right' | 'top' | 'bottom' }>
  /** 連線（兩端都是技術名稱） */
  links: [string, string][]
}

export const SHAPES: Record<string, ConstellationShape> = {
  frontend: {
    box: [-30, 20, 580, 400],
    stars: {
      TypeScript: { x: 270, y: 80, mag: 1, label: 'top' },
      React: { x: 170, y: 165, mag: 1, label: 'left' },
      Vue: { x: 365, y: 180, mag: 1 },
      'Next.js': { x: 85, y: 255, mag: 2, label: 'left' },
      'React Native': { x: 215, y: 290, mag: 2, label: 'bottom' },
      Electron: { x: 110, y: 360, mag: 2, label: 'bottom' },
      'Nuxt.js': { x: 450, y: 265, mag: 3, label: 'bottom' },
      Angular: { x: 345, y: 310, mag: 3, label: 'bottom' },
      'Tailwind CSS': { x: 430, y: 95, mag: 3, label: 'top' },
    },
    links: [
      ['TypeScript', 'React'],
      ['TypeScript', 'Vue'],
      ['TypeScript', 'Tailwind CSS'],
      ['React', 'Next.js'],
      ['React', 'React Native'],
      ['Next.js', 'Electron'],
      ['React Native', 'Electron'],
      ['Vue', 'Nuxt.js'],
      ['Vue', 'Angular'],
    ],
  },
  backend: {
    box: [510, 130, 480, 500],
    stars: {
      'Node.js': { x: 640, y: 195, mag: 1, label: 'top' },
      NestJS: { x: 560, y: 290, mag: 1, label: 'left' },
      Express: { x: 735, y: 285, mag: 2 },
      Python: { x: 845, y: 175, mag: 1, label: 'top' },
      FastAPI: { x: 925, y: 265, mag: 2, label: 'bottom' },
      Django: { x: 850, y: 350, mag: 2 },
      PostgreSQL: { x: 690, y: 420, mag: 1, label: 'left' },
      MySQL: { x: 600, y: 500, mag: 3, label: 'left' },
      MongoDB: { x: 795, y: 505, mag: 3, label: 'bottom' },
      'Spring Boot': { x: 905, y: 450, mag: 3 },
      Laravel: { x: 680, y: 585, mag: 3, label: 'bottom' },
    },
    links: [
      ['Node.js', 'NestJS'],
      ['Node.js', 'Express'],
      ['Node.js', 'Python'],
      ['Python', 'FastAPI'],
      ['Python', 'Django'],
      ['NestJS', 'PostgreSQL'],
      ['Express', 'PostgreSQL'],
      ['PostgreSQL', 'MySQL'],
      ['PostgreSQL', 'MongoDB'],
      ['Django', 'Spring Boot'],
      ['MongoDB', 'Spring Boot'],
      ['MySQL', 'Laravel'],
    ],
  },
  devops: {
    box: [40, 440, 480, 350],
    stars: {
      Docker: { x: 270, y: 495, mag: 1, label: 'top' },
      AWS: { x: 160, y: 560, mag: 1, label: 'left' },
      GCP: { x: 385, y: 565, mag: 2 },
      Terraform: { x: 255, y: 640, mag: 2, label: 'left' },
      'GitHub Actions': { x: 130, y: 700, mag: 3, label: 'bottom' },
      nginx: { x: 410, y: 690, mag: 3 },
      Linux: { x: 295, y: 745, mag: 2, label: 'bottom' },
    },
    links: [
      ['Docker', 'AWS'],
      ['Docker', 'GCP'],
      ['AWS', 'Terraform'],
      ['GCP', 'Terraform'],
      ['AWS', 'GitHub Actions'],
      ['Terraform', 'Linux'],
      ['GCP', 'nginx'],
      ['nginx', 'Linux'],
    ],
  },
}

export const CANVAS: [number, number, number, number] = [0, 0, 1000, 800]

export interface Star {
  name: string
  x: number
  y: number
  mag: 1 | 2 | 3
  label: 'left' | 'right' | 'top' | 'bottom'
}

/** 把一組技術排成星：設定裡有的用設定，沒有的沿取景框外圈排 */
export function layoutStars(groupId: string, technologies: string[]): { stars: Star[]; links: [Star, Star][]; box: [number, number, number, number] } {
  const shape = SHAPES[groupId]
  const box = shape?.box ?? CANVAS
  const missing = technologies.filter((t) => !shape?.stars[t])
  const stars = technologies.map((name): Star => {
    const s = shape?.stars[name]
    if (s) return { name, x: s.x, y: s.y, mag: s.mag ?? 2, label: s.label ?? 'right' }
    const a = (missing.indexOf(name) / Math.max(1, missing.length)) * Math.PI * 2
    return {
      name,
      x: box[0] + box[2] / 2 + Math.cos(a) * box[2] * 0.42,
      y: box[1] + box[3] / 2 + Math.sin(a) * box[3] * 0.42,
      mag: 3,
      label: 'right',
    }
  })
  const byName = new Map(stars.map((s) => [s.name, s]))
  const links = (shape?.links ?? []).flatMap(([a, b]): [Star, Star][] => {
    const sa = byName.get(a)
    const sb = byName.get(b)
    return sa && sb ? [[sa, sb]] : []
  })
  return { stars, links, box }
}
