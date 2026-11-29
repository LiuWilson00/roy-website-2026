/**
 * 03 constellation｜星座（Skills） — 佔位。MW-7 接手：這個資料夾裡的東西都可以改，id 與預設匯出的形狀不要變。
 * 怎麼寫一個區域：docs/redesign/ENGINE.md。
 */
import { skills } from '../../content'
import type { SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { SectorIntro } from '../../ui'
import { strings } from './strings'

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  return (
    <SectorIntro side="right">
      <p className="js-body font-hud text-hud text-faint">{strings[language].note}</p>
      <ul className="js-card placeholder-list">
        {skills.map((g) => (
          <li key={g.id}>
            {l(g.name)} <span className="text-dim">· {g.technologies.slice(0, 5).join(" / ")}</span>
          </li>
        ))}
      </ul>
    </SectorIntro>
  )
}

const sector: SectorModule = { id: 'constellation', Dom }
export default sector
