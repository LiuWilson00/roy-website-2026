/**
 * 05 belt｜小行星帶（Archive） — 佔位。MW-6 接手：這個資料夾裡的東西都可以改，id 與預設匯出的形狀不要變。
 * 怎麼寫一個區域：docs/redesign/ENGINE.md。
 */
import { archiveProjects } from '../../content'
import type { SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { SectorIntro } from '../../ui'
import { strings } from './strings'

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  return (
    <SectorIntro side="left">
      <p className="js-body font-hud text-hud text-faint">{strings[language].note}</p>
      <ul className="js-card placeholder-list">
        {archiveProjects.map((p) => (
          <li key={p.slug}>
            {l(p.title)} <span className="text-dim">· {l(p.tagline)}</span>
          </li>
        ))}
      </ul>
    </SectorIntro>
  )
}

const sector: SectorModule = { id: 'belt', Dom }
export default sector
