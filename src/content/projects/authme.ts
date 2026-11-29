/**
 * Authme 身份驗證 Web SDK（archive）。事實來源：docs/redesign/projects/authme/facts.md。
 */
import type { Project } from '../schema'

export const authme: Project = {
  slug: 'authme',
  tier: 'archive',
  order: 120,
  status: 'ready',
  title: { zh: "Authme 身份驗證 Web SDK", en: "Authme Identity Verification Web SDK" },
  tagline: { zh: "在瀏覽器完成證件辨識與人臉活體偵測的 KYC SDK", en: "A KYC SDK that runs ID-document OCR and face liveness checks in the browser" },
  category: 'sdk',
  period: { start: '2022-12', end: '2023-10' },
  experienceId: 'authme',
  role: { zh: "前端工程師", en: "Frontend Engineer" },
  responsibilities: [
    { zh: "Web SDK 開發與維護，WASM 辨識引擎整合", en: "Web SDK development with the WASM recognition engine" },
    { zh: "Angular 管理後台", en: "Angular admin dashboard" },
  ],
  stack: ['TypeScript', 'Angular', 'RxJS', 'WebGL', 'Web Worker', 'WASM'],
  metrics: [],
  highlights: [
    { zh: "SDK repo 提交數最多的工程師（534 個非 merge commit）", en: "Top committer on the SDK repo (534 non-merge commits)" },
    { zh: "WebGL 與 Web Worker 效能優化", en: "WebGL and Web Worker performance work" },
  ],
  links: [
    { kind: 'site', label: { zh: "公司官網", en: "Company site" }, href: 'https://authme.com/' },
  ],
  disclosure: 'public',
}
