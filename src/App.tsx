import { Voyage } from './engine'
import { I18nProvider } from './i18n'
import { preloadSectors, sectors } from './sectors'
import { Hud } from './ui'

// 其餘六區的 DOM：不擋入口 chunk 的解析，但馬上開始下載
void preloadSectors()

function App() {
  return (
    <I18nProvider>
      <Hud />
      <Voyage sectors={sectors} />
    </I18nProvider>
  )
}

export default App
