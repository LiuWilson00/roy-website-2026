/**
 * 首頁（index.html）：單頁履歷式版面，第一屏就看得到名字、職稱、簡介、聯絡方式與 PDF。
 * 不載 three／GSAP／Lenis；3D 深空航行版在 /voyage.html（src/main.tsx）。
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/space-grotesk/wght.css'
import { I18nProvider } from '../i18n'
import Home from './Home'
import './home.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <Home />
    </I18nProvider>
  </StrictMode>,
)
