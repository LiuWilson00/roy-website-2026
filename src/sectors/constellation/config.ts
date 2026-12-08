/**
 * 四個星座的圖形（前端／後端／雲端 DevOps／AI，各佔一個象限）（DESIGN.md §4.2：節點座標寫在區域自己的設定檔）。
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
    box: [-20, 0, 540, 420],
    stars: {
      TypeScript: { x: 250, y: 70, mag: 1, label: 'top' },
      React: { x: 150, y: 150, mag: 1, label: 'left' },
      Vue: { x: 350, y: 160, mag: 1, label: 'right' },
      'Next.js': { x: 70, y: 240, mag: 2, label: 'left' },
      'React Native': { x: 200, y: 265, mag: 2, label: 'bottom' },
      Electron: { x: 95, y: 340, mag: 2, label: 'bottom' },
      Tauri: { x: 225, y: 350, mag: 3, label: 'bottom' },
      Angular: { x: 345, y: 280, mag: 3, label: 'bottom' },
      'Tailwind CSS': { x: 410, y: 80, mag: 3, label: 'top' },
      'Three.js': { x: 440, y: 230, mag: 3, label: 'right' },
    },
    links: [
      ['TypeScript', 'React'],
      ['TypeScript', 'Vue'],
      ['TypeScript', 'Tailwind CSS'],
      ['React', 'Next.js'],
      ['React', 'React Native'],
      ['Next.js', 'Electron'],
      ['Electron', 'Tauri'],
      ['React Native', 'Tauri'],
      ['Vue', 'Angular'],
      ['Vue', 'Three.js'],
    ],
  },
  backend: {
    box: [480, 0, 540, 420],
    stars: {
      Python: { x: 760, y: 60, mag: 1, label: 'top' },
      FastAPI: { x: 890, y: 110, mag: 2, label: 'right' },
      Django: { x: 870, y: 200, mag: 2, label: 'right' },
      Rust: { x: 610, y: 90, mag: 2, label: 'top' },
      NestJS: { x: 570, y: 190, mag: 1, label: 'left' },
      Express: { x: 670, y: 215, mag: 2, label: 'bottom' },
      Laravel: { x: 560, y: 310, mag: 3, label: 'left' },
      PostgreSQL: { x: 760, y: 250, mag: 1, label: 'right' },
      MySQL: { x: 670, y: 330, mag: 3, label: 'bottom' },
      'MS SQL': { x: 800, y: 350, mag: 3, label: 'bottom' },
      MongoDB: { x: 920, y: 320, mag: 3, label: 'bottom' },
    },
    links: [
      ['Python', 'FastAPI'],
      ['Python', 'Django'],
      ['Python', 'Rust'],
      ['Rust', 'NestJS'],
      ['NestJS', 'Express'],
      ['NestJS', 'Laravel'],
      ['Express', 'PostgreSQL'],
      ['Django', 'PostgreSQL'],
      ['PostgreSQL', 'MySQL'],
      ['PostgreSQL', 'MS SQL'],
      ['PostgreSQL', 'MongoDB'],
    ],
  },
  devops: {
    box: [-20, 400, 540, 420],
    stars: {
      Docker: { x: 250, y: 480, mag: 1, label: 'top' },
      AWS: { x: 130, y: 550, mag: 1, label: 'left' },
      GCP: { x: 380, y: 555, mag: 2, label: 'right' },
      Terraform: { x: 240, y: 620, mag: 2, label: 'right' },
      'GitHub Actions': { x: 110, y: 690, mag: 3, label: 'bottom' },
      nginx: { x: 390, y: 680, mag: 3, label: 'right' },
      Linux: { x: 270, y: 730, mag: 2, label: 'bottom' },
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
  ai: {
    box: [480, 400, 540, 420],
    stars: {
      'Claude Agent SDK': { x: 720, y: 470, mag: 1, label: 'top' },
      MCP: { x: 610, y: 560, mag: 1, label: 'left' },
      'Anthropic API': { x: 830, y: 550, mag: 2, label: 'right' },
      'OpenAI API': { x: 860, y: 640, mag: 2, label: 'right' },
      'Gemini API': { x: 780, y: 720, mag: 3, label: 'bottom' },
      'Claude Code': { x: 650, y: 670, mag: 2, label: 'left' },
      Codex: { x: 700, y: 745, mag: 3, label: 'bottom' },
      OCR: { x: 940, y: 730, mag: 3, label: 'bottom' },
      PyTorch: { x: 560, y: 750, mag: 3, label: 'bottom' },
    },
    links: [
      ['Claude Agent SDK', 'MCP'],
      ['Claude Agent SDK', 'Anthropic API'],
      ['Anthropic API', 'OpenAI API'],
      ['OpenAI API', 'Gemini API'],
      ['MCP', 'Claude Code'],
      ['Claude Code', 'Codex'],
      ['OpenAI API', 'OCR'],
      ['Claude Code', 'PyTorch'],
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
