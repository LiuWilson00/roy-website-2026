/**
 * 00 launch｜啟航（Hero）— 佔位。MW-7 接手：這個資料夾裡的東西都可以改，id 與預設匯出的形狀不要變。
 * 怎麼寫一個區域：docs/redesign/ENGINE.md。
 */
import { site } from '../../content'
import type { SectorModule } from '../../engine'
import { useLanguage, useLocalize } from '../../i18n'
import { MagneticButton, SectorIntro } from '../../ui'
import { strings } from './strings'

function Dom() {
  const { language } = useLanguage()
  const l = useLocalize()
  const s = strings[language]
  return (
    <SectorIntro hero title={site.hero.name} lead={`${l(site.hero.role)} — ${l(site.hero.headline)}`}>
      <p className="js-body text-dim">{l(site.hero.sub)}</p>
      <div className="js-card sector-actions">
        <MagneticButton href="#origin">{l(site.hero.cta)}</MagneticButton>
        <MagneticButton variant="ghost" href={`/resume/resume-${language}.pdf`} download>
          {s.resume}
        </MagneticButton>
      </div>
      <p className="js-card font-hud text-hud text-faint">{s.hint} ↓</p>
    </SectorIntro>
  )
}

const sector: SectorModule = { id: 'launch', Dom }
export default sector
