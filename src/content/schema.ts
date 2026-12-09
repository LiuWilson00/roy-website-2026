/**
 * 內容 schema（改版鏈唯一的內容格式定義）
 *
 * 擁有者：MW-1（凍結）。要改欄位先在鏈訊息板問，由 MW-8 或使用者改。
 * 說明文件：docs/redesign/DESIGN.md §7。
 *
 * 規則：
 * - 這個檔不 import React、不 import 任何 runtime 套件，scripts/check-content.ts 與網站都會用到。
 * - 所有給人看的字都是 `Localized`（zh 為主、en 同步）。
 * - 不確定的數字不准編：`Metric.confirmed = false`，畫面不顯示，彙整到 docs/redesign/content-todo.md。
 */

// ───────────────────────── 基本型別 ─────────────────────────

export type Lang = 'zh' | 'en'

/** 雙語字串。zh 是繁體中文（主要），en 是英文。兩個都必填。 */
export interface Localized {
  zh: string
  en: string
}

/** 'YYYY' 或 'YYYY-MM' */
export type YearMonth = string

export interface Period {
  start: YearMonth
  /** 'present' 表示進行中 */
  end: YearMonth | 'present'
}

// ───────────────────────── 星系地圖 ─────────────────────────

/** 區域（星系）id。順序與設定在 src/content/voyage.ts。 */
export type SectorId =
  | 'launch'
  | 'origin'
  | 'trail'
  | 'constellation'
  | 'works'
  | 'belt'
  | 'signal'

/**
 * 3D 天體 id。每個 featured 專案對一顆（`Project.body`），其餘是場景天體。
 * MW-4 產資產、MW-3 放錨點，都用這組 id。新增天體＝改這裡＋voyage.ts（先在板上問）。
 */
export type BodyId =
  | 'launchpad'
  | 'homeworld'
  | 'beacon'
  | 'nebula'
  | 'planet-cadasu-pro'
  | 'planet-cadasu-saas'
  | 'planet-ghost'
  | 'planet-ceg-community'
  | 'planet-shangliu'
  | 'planet-laushu'
  | 'planet-virsody'
  | 'planet-hypelink'
  | 'planet-window-seat'
  | 'asteroid-belt'
  | 'signal-station'

// ───────────────────────── 作品 ─────────────────────────

/** featured＝一顆星球＋完整 case study；archive＝小行星帶裡的一顆，幾行字 */
export type ProjectTier = 'featured' | 'archive'

export type ProjectCategory =
  | 'saas'
  | 'desktop'
  | 'mobile'
  | 'web'
  | 'platform'
  | 'sdk'
  | 'ai'
  | 'game'
  | 'igaming'
  | 'campaign'
  | 'internal'

/**
 * 可公開程度（MW-2 在 facts.md 判斷，MW-5 填進來）：
 * - public：名稱、連結、畫面都可以放
 * - masked：名稱可以放；畫面只能用 demo 資料或插圖；不放連結
 * - anonymous：不出現真實品牌／客戶名（title 用代稱，例「線上遊戲平台 A」）；只用插圖；不放連結。博弈類預設這個
 */
export type Disclosure = 'public' | 'masked' | 'anonymous'

/** draft＝還在填，畫面可以顯示但 check 會列出；ready＝可上線 */
export type ContentStatus = 'draft' | 'ready'

export interface Metric {
  /** 顯示用，例 '120+'、'3×'、'-40%'、'99.9%' */
  value: string
  /** CountUp 用的數字部分（例 120）；沒有就不做滾動 */
  numeric?: number
  label: Localized
  /** 數字的出處（facts.md 的哪一段、哪個 commit／文件），不顯示在畫面 */
  source?: string
  /** false＝待確認：畫面不顯示，check 會列進待補清單 */
  confirmed: boolean
}

/** case study「做法」的一步：一個標題＋兩三句說明，可指到一個素材 */
export interface StoryPoint {
  title: Localized
  body: Localized
  /** 對應 ProjectMedia.items[].id；畫面把這個素材放在這一步旁邊 */
  mediaId?: string
}

/** featured 必填。問題 → 做法 → 成果，站在發案者／面試官的角度寫。 */
export interface CaseStudy {
  /** 背景與問題：2–4 句 */
  problem: Localized
  /** 做法與架構亮點：2–5 步 */
  approach: StoryPoint[]
  /** 成果：1–4 條，短句 */
  outcome: Localized[]
  /** 架構圖的文字描述（給 MW-6 畫 SVG 用）；沒有就不畫 */
  architecture?: Localized
}

export interface ProjectLink {
  kind: 'site' | 'repo' | 'store' | 'video' | 'article'
  label: Localized
  href: string
}

export interface Project {
  /** kebab-case，唯一。同時是素材資料夾名與深連結 `#works/<slug>` */
  slug: string
  tier: ProjectTier
  /** 同一個 tier 內的排序，小的在前 */
  order: number
  status: ContentStatus

  title: Localized
  /** 一句話定位。zh ≤ 40 字、en ≤ 90 字元 */
  tagline: Localized
  category: ProjectCategory
  /** 同一個產品線的群組（例 'cadasu'）；同群組的星球排成雙星／衛星 */
  system?: string

  period: Period
  /** 對應 src/data/resume.json experience[].id；接案或個人專案不填 */
  experienceId?: string
  /** 給誰用／客戶類型（不寫真實客戶名，除非 disclosure 是 public） */
  audience?: Localized
  role: Localized
  /** 我負責的範圍：2–5 條 */
  responsibilities: Localized[]
  /** 團隊人數；不確定就不填 */
  teamSize?: number
  stack: string[]

  /** 規模／成果數字：featured 建議 2–4 個 */
  metrics: Metric[]
  /** featured 必填；archive 不填 */
  story?: CaseStudy
  /** 亮點：archive 1–3 條（就是它的全部內文）；featured 可當 HUD 摘要 */
  highlights: Localized[]
  links: ProjectLink[]
  disclosure: Disclosure

  /** featured 必填：這個專案的星球 */
  body?: BodyId
  /** 星球與 HUD 的強調色（#RRGGBB）。featured 必填，要跟 DESIGN.md §6.1 的星球色一致 */
  accent?: string
}

// ───────────────────────── 素材（MW-2 填） ─────────────────────────

export type MediaKind = 'screenshot' | 'video' | 'illustration' | 'diagram' | 'logo'

/** 裝置框由程式畫（SVG），素材本身不含框 */
export type DeviceFrame = 'browser' | 'desktop' | 'phone' | 'none'

export interface MediaItem {
  /** 同一個專案內唯一，kebab-case，例 'dashboard'、'flow-upload' */
  id: string
  kind: MediaKind
  /** 網站根目錄起算，一定在 `/media/projects/<slug>/` 底下 */
  src: string
  /** video 必填：第一格的靜態圖（同資料夾） */
  poster?: string
  /** 原始像素尺寸（避免 CLS） */
  width: number
  height: number
  frame: DeviceFrame
  alt: Localized
  caption?: Localized
  /** 畫面上的資料是不是 demo／假資料。screenshot、video 必須是 true 才能上線 */
  demoData: boolean
}

export interface ProjectMedia {
  slug: string
  /** 封面：items[].id。星球 HUD 卡與 archive 小卡用 */
  coverId?: string
  items: MediaItem[]
  /** 素材不夠好看或拿不到 → 交給 MW-6 畫 SVG／canvas 插圖 */
  needsIllustration: boolean
  /** 需要插圖時：該畫什麼（中文敘述即可） */
  illustrationBrief?: string
}

// ───────────────────────── 其他區域的文案（MW-5 填） ─────────────────────────

export interface CoreValue {
  id: string
  /** HUD 風的小符號，例 '///'、'0->1' */
  glyph: string
  title: Localized
  subtitle: Localized
  body: Localized
}

export interface ExperienceEntry {
  id: string
  company: Localized
  title: Localized
  /** 'long-term' 表示長期合作 */
  period: Period | 'long-term'
  /** 公司一句話介紹＋我負責的範圍 */
  summary: Localized
  responsibilities: Localized[]
  stack: string[]
}

export interface SkillGroup {
  id: string
  name: Localized
  years: string
  /** 星座用的短技術名 */
  technologies: string[]
  /** 履歷／首頁顯示用：一列一組（定稿的「｜」分段） */
  rows: Localized[][]
  highlights: Localized[]
}

export interface ContactChannel {
  id: 'email' | 'github' | 'linkedin' | 'cake' | 'resume'
  label: Localized
  /** 顯示的字（例帳號） */
  display: string
  href: string
}

/** 每個區域的標題文案＋導引探測器 IRIS 的台詞 */
export interface SectorCopy {
  /** HUD 小標，全大寫英文＋編號由程式組，這裡只放名稱 */
  title: Localized
  /** 區域的一句話主張 */
  lead: Localized
  /** IRIS 抵達這一區時說的一句（≤ 24 字／60 字元）；不填就不說 */
  guideLine?: Localized
}

export interface SiteCopy {
  status: ContentStatus
  hero: {
    /** 大名，例 'ROY LIU' */
    name: string
    role: Localized
    /** 主標語，一行 */
    headline: Localized
    /** 副標：2 句內，講能替對方做到什麼 */
    sub: Localized
    cta: Localized
  }
  about: {
    /** 2–3 段短文 */
    paragraphs: Localized[]
    /** 快速事實，例「年資」「所在地」「可接案型態」 */
    facts: { label: Localized; value: Localized }[]
  }
  sectors: Record<SectorId, SectorCopy>
  contact: {
    headline: Localized
    /** 可接的合作型態／回覆時間之類 */
    note: Localized
  }
}

// ───────────────────────── 檢查 ─────────────────────────

export interface Issue {
  level: 'error' | 'warn'
  where: string
  message: string
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const HEX = /^#[0-9a-fA-F]{6}$/
const YM = /^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/

const isFilled = (l: Localized | undefined): boolean =>
  !!l && l.zh.trim().length > 0 && l.en.trim().length > 0

function checkLocalized(issues: Issue[], where: string, field: string, l: Localized | undefined) {
  if (!isFilled(l)) issues.push({ level: 'error', where, message: `${field}：zh／en 都要填` })
}

function checkPeriod(issues: Issue[], where: string, p: Period) {
  if (!YM.test(p.start)) issues.push({ level: 'error', where, message: `period.start 格式要 YYYY 或 YYYY-MM（現在是 ${p.start}）` })
  if (p.end !== 'present' && !YM.test(p.end)) {
    issues.push({ level: 'error', where, message: `period.end 格式要 YYYY、YYYY-MM 或 'present'（現在是 ${p.end}）` })
  }
  if (p.end !== 'present' && YM.test(p.start) && YM.test(p.end) && p.end < p.start) {
    issues.push({ level: 'error', where, message: 'period.end 早於 start' })
  }
}

export function validateProject(p: Project): Issue[] {
  const issues: Issue[] = []
  const where = `projects/${p.slug}`
  const err = (message: string) => issues.push({ level: 'error', where, message })
  const warn = (message: string) => issues.push({ level: 'warn', where, message })

  if (!SLUG.test(p.slug)) err('slug 要 kebab-case（小寫英數與 -）')
  checkLocalized(issues, where, 'title', p.title)
  checkLocalized(issues, where, 'tagline', p.tagline)
  checkLocalized(issues, where, 'role', p.role)
  checkPeriod(issues, where, p.period)
  if ([...p.tagline.zh].length > 40) warn(`tagline.zh 超過 40 字（${[...p.tagline.zh].length}）`)
  if (p.tagline.en.length > 90) warn(`tagline.en 超過 90 字元（${p.tagline.en.length}）`)
  if (p.stack.length === 0) err('stack 至少一項')
  p.responsibilities.forEach((r, i) => checkLocalized(issues, where, `responsibilities[${i}]`, r))
  p.highlights.forEach((h, i) => checkLocalized(issues, where, `highlights[${i}]`, h))

  p.metrics.forEach((m, i) => {
    checkLocalized(issues, where, `metrics[${i}].label`, m.label)
    if (!m.confirmed) warn(`metrics[${i}]「${m.label.zh}」待確認（畫面不會顯示）`)
    else if (!m.value.trim()) err(`metrics[${i}] 已確認但 value 是空的`)
  })

  if (p.tier === 'featured') {
    if (!p.body) err('featured 必須有 body（星球 id）')
    if (!p.accent || !HEX.test(p.accent)) err('featured 必須有 accent（#RRGGBB）')
    if (!p.story) {
      err('featured 必須有 story（問題→做法→成果）')
    } else {
      checkLocalized(issues, where, 'story.problem', p.story.problem)
      if (p.story.approach.length < 2 || p.story.approach.length > 5) warn(`story.approach 建議 2–5 步（現在 ${p.story.approach.length}）`)
      p.story.approach.forEach((s, i) => {
        checkLocalized(issues, where, `story.approach[${i}].title`, s.title)
        checkLocalized(issues, where, `story.approach[${i}].body`, s.body)
      })
      if (p.story.outcome.length === 0) err('story.outcome 至少一條')
      p.story.outcome.forEach((o, i) => checkLocalized(issues, where, `story.outcome[${i}]`, o))
    }
    if (p.responsibilities.length < 2) warn('featured 的 responsibilities 建議 2–5 條')
  } else {
    if (p.story) warn('archive 不需要 story，畫面不會用到')
    if (p.highlights.length === 0) err('archive 至少一條 highlights')
    if (p.highlights.length > 3) warn('archive 的 highlights 建議 ≤ 3 條')
  }

  if (p.accent && !HEX.test(p.accent)) err('accent 要 #RRGGBB')

  if (p.disclosure !== 'public' && p.links.length > 0) err(`disclosure 是 ${p.disclosure}，不能放連結`)
  if (p.category === 'igaming' && p.disclosure === 'public') err('博弈類不能是 public（用 anonymous 或 masked）')
  p.links.forEach((l, i) => {
    checkLocalized(issues, where, `links[${i}].label`, l.label)
    if (!/^https:\/\//.test(l.href)) err(`links[${i}].href 要 https://`)
  })

  if (p.status === 'draft') warn('status 還是 draft')
  return issues
}

export function validateMedia(m: ProjectMedia, project: Project | undefined): Issue[] {
  const issues: Issue[] = []
  const where = `media/${m.slug}`
  const err = (message: string) => issues.push({ level: 'error', where, message })
  const warn = (message: string) => issues.push({ level: 'warn', where, message })

  if (!project) {
    warn('沒有對應的 project（MW-5 還沒建，或 slug 打錯）')
  }
  const prefix = `/media/projects/${m.slug}/`
  const ids = new Set<string>()
  for (const item of m.items) {
    const at = `items[${item.id}]`
    if (!SLUG.test(item.id)) err(`${at}：id 要 kebab-case`)
    if (ids.has(item.id)) err(`${at}：id 重複`)
    ids.add(item.id)
    if (!item.src.startsWith(prefix)) err(`${at}：src 要在 ${prefix} 底下`)
    if (item.poster && !item.poster.startsWith(prefix)) err(`${at}：poster 要在 ${prefix} 底下`)
    if (item.kind === 'video' && !item.poster) err(`${at}：video 要有 poster`)
    if (!(item.width > 0 && item.height > 0)) err(`${at}：width／height 要填原始像素`)
    checkLocalized(issues, where, `${at}.alt`, item.alt)
    if ((item.kind === 'screenshot' || item.kind === 'video') && !item.demoData) {
      err(`${at}：截圖／錄影必須是 demo 資料（demoData: true）才能放`)
    }
    if (project?.disclosure === 'anonymous' && (item.kind === 'screenshot' || item.kind === 'video' || item.kind === 'logo')) {
      err(`${at}：anonymous 專案只能放 illustration／diagram`)
    }
  }
  if (m.coverId && !ids.has(m.coverId)) err(`coverId「${m.coverId}」不在 items 裡`)
  if (m.needsIllustration && !m.illustrationBrief?.trim()) err('needsIllustration 是 true 就要寫 illustrationBrief')
  if (!m.needsIllustration && m.items.length === 0) err('沒有素材也沒標需要插圖')
  if (project?.story) {
    project.story.approach.forEach((s, i) => {
      if (s.mediaId && !ids.has(s.mediaId)) err(`project.story.approach[${i}].mediaId「${s.mediaId}」不在素材清單`)
    })
  }
  return issues
}

/** 整包檢查：slug 唯一、星球不重複、素材對得上 */
export function validateContent(projects: Project[], media: ProjectMedia[]): Issue[] {
  const issues: Issue[] = []
  const bySlug = new Map<string, Project>()
  const bodies = new Map<string, string>()
  for (const p of projects) {
    if (bySlug.has(p.slug)) issues.push({ level: 'error', where: `projects/${p.slug}`, message: 'slug 重複' })
    bySlug.set(p.slug, p)
    if (p.body) {
      const other = bodies.get(p.body)
      if (other) issues.push({ level: 'error', where: `projects/${p.slug}`, message: `body ${p.body} 已被 ${other} 用掉` })
      bodies.set(p.body, p.slug)
    }
    issues.push(...validateProject(p))
  }
  const mediaSlugs = new Set<string>()
  for (const m of media) {
    if (mediaSlugs.has(m.slug)) issues.push({ level: 'error', where: `media/${m.slug}`, message: 'slug 重複' })
    mediaSlugs.add(m.slug)
    issues.push(...validateMedia(m, bySlug.get(m.slug)))
  }
  for (const p of projects) {
    if (!mediaSlugs.has(p.slug)) {
      issues.push({ level: 'warn', where: `projects/${p.slug}`, message: '還沒有素材清單（src/content/media/）' })
    }
  }
  return issues
}

/** 取某個語言的字 */
export const pick = (l: Localized, lang: Lang): string => l[lang]
