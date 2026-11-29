import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// 字體（DESIGN.md §6.2）：拉丁字的可變字體進首屏；中文切片的 CSS 很大，延後載
import '@fontsource-variable/space-grotesk/wght.css'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

const loadCjk = () => void import('./styles/fonts-cjk')
if ('requestIdleCallback' in window) window.requestIdleCallback(loadCjk)
else setTimeout(loadCjk, 200)
