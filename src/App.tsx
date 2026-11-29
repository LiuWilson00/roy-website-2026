import { Voyage } from './engine'
import { I18nProvider } from './i18n'
import { sectors } from './sectors'
import { Hud } from './ui'

function App() {
  return (
    <I18nProvider>
      <Hud />
      <Voyage sectors={sectors} />
    </I18nProvider>
  )
}

export default App
