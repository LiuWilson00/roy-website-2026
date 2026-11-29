/** 全站 UI 字（導覽、按鈕、HUD）。區域自己的字放 src/sectors/<id>/strings.ts，內容用 Localized。 */
export type Language = 'en' | 'zh'

export interface Translations {
  lang: Language
  skipToContent: string
  home: string
  resume: string
  starMap: string
  openStarMap: string
  closeStarMap: string
  switchLanguage: string
  reduceMotion: string
  reduceMotionOn: string
  reduceMotionOff: string
  scrollToExplore: string
  viewCase: string
  close: string
  prevProject: string
  nextProject: string
  voyage: string
  sector: string
  placeholder: string
  guideName: string
  /** <title> 與 meta description（切語言時更新；index.html 放英文版） */
  metaTitle: string
  metaDescription: string
}

export const en: Translations = {
  lang: 'en',
  skipToContent: 'Skip to content',
  home: 'Back to launch',
  resume: 'Résumé',
  starMap: 'Star map',
  openStarMap: 'Open star map',
  closeStarMap: 'Close star map',
  switchLanguage: 'Switch language',
  reduceMotion: 'Reduce motion',
  reduceMotionOn: 'Motion reduced',
  reduceMotionOff: 'Full motion',
  scrollToExplore: 'Scroll to explore',
  viewCase: 'View case study',
  close: 'Close',
  prevProject: 'Previous',
  nextProject: 'Next',
  voyage: 'Voyage',
  sector: 'Sector',
  placeholder: 'Placeholder',
  guideName: 'IRIS',
  metaTitle: 'Roy Liu — Full-Stack Engineer | ROY.DEV',
  metaDescription:
    'Roy Liu, full-stack engineer in Taipei. Eight years building manufacturing AI desktop tools, cloud SaaS, mobile apps and rental platforms — case studies, experience and contact.',
}
