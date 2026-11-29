/**
 * i18n：語言切換（zh／en，存 localStorage）。
 * - 全站 UI 字：`const { t } = useLanguage()`
 * - 內容（Localized）：`const l = useLocalize(); l(project.title)`
 * 預設語言沿用舊站：英文，記住使用者的選擇。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Localized } from '../content/schema'
import { en, type Translations } from './translations/en'
import { zh } from './translations/zh'

export type Language = 'en' | 'zh'

const translations: Record<Language, Translations> = { en, zh }

// eslint-disable-next-line react-refresh/only-export-components
export const LANGUAGES: Record<Language, { label: string; name: string; htmlLang: string }> = {
  en: { label: 'EN', name: 'English', htmlLang: 'en' },
  zh: { label: '中', name: '中文', htmlLang: 'zh-Hant' },
}

interface I18nContextType {
  language: Language
  setLanguage: (lang: Language) => void
  toggleLanguage: () => void
  t: Translations
}

const I18nContext = createContext<I18nContextType | null>(null)
const LANGUAGE_STORAGE_KEY = 'preferred-language'

function getInitialLanguage(): Language {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (stored === 'zh' || stored === 'en') return stored
  } catch {
    /* 無痕模式 */
  }
  return 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage)

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang)
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang)
    } catch {
      /* 無痕模式 */
    }
  }, [])

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'zh' : 'en')
  }, [language, setLanguage])

  useEffect(() => {
    document.documentElement.lang = LANGUAGES[language].htmlLang
    // title／description 跟著語言走（index.html 放的是英文版，爬蟲與分享卡片看那份）
    document.title = translations[language].metaTitle
    document.querySelector('meta[name="description"]')?.setAttribute('content', translations[language].metaDescription)
  }, [language])

  const value = useMemo<I18nContextType>(
    () => ({ language, setLanguage, toggleLanguage, t: translations[language] }),
    [language, setLanguage, toggleLanguage],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const context = useContext(I18nContext)
  if (!context) throw new Error('useLanguage must be used within an I18nProvider')
  return context
}

/** 取 Localized 目前語言的字 */
// eslint-disable-next-line react-refresh/only-export-components
export function useLocalize(): (value: Localized | string) => string {
  const { language } = useLanguage()
  return useCallback((value) => (typeof value === 'string' ? value : value[language]), [language])
}
