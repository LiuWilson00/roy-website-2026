/**
 * SectorIntro：一區的標題面板（小標 → 大標 → 引言 → children），已接好 §5.5 的進場三拍。
 * 佔位用，也是「怎麼用 useEnterTimeline」的範例；區域票可以直接用或照著寫自己的。
 */
import { useRef, type ReactNode } from 'react'
import { getSector, site } from '../content'
import { sectorTitleId, useEnterTimeline, useSectorId } from '../engine'
import { useLanguage, useLocalize } from '../i18n'
import { GlassPanel } from './GlassPanel'

export interface SectorIntroProps {
  /** 面板靠哪一側（另一側留給 3D）。手機一律滿寬靠下 */
  side?: 'left' | 'right'
  /** 大標用 h1（只有 launch） */
  hero?: boolean
  title?: string
  lead?: string
  /** 主視覺：直接子元素加 class `js-card` 的會依序進場 */
  children?: ReactNode
}

export function SectorIntro({ side = 'left', hero = false, title, lead, children }: SectorIntroProps) {
  const id = useSectorId()
  const def = getSector(id)
  const copy = site.sectors[id]
  const { language } = useLanguage()
  const l = useLocalize()
  const scope = useRef<HTMLDivElement | null>(null)

  useEnterTimeline(
    scope,
    ({ frame, text, visual }) => {
      frame('.js-frame')
      text({ kicker: '.js-kicker', title: '.js-title', body: '.js-body' })
      visual('.js-card')
    },
    { deps: [language] },
  )

  const Title = hero ? 'h1' : 'h2'
  return (
    <div ref={scope} className={`sector-layout sector-layout--${side}`}>
      <GlassPanel label={`// SECTOR ${def.code} · ${def.name.en.toUpperCase()}`} code={`${def.code}-A`}>
        {/* key＝語言：會被 SplitText 拆開的元素換字時要整個重掛 */}
        <Title key={language} id={sectorTitleId(id)} className={`js-title ${hero ? 'text-hero' : 'text-display'} font-display`}>
          {title ?? l(copy.title)}
        </Title>
        <p className="js-body text-lead text-dim">{lead ?? l(copy.lead)}</p>
        {children}
      </GlassPanel>
    </div>
  )
}
