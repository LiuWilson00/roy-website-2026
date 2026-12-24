/**
 * Hud：全站固定的介面層（DESIGN.md §3.1、§4.7）：跳到內容、頂列、星圖、航段讀數、IRIS 對話泡泡、準星游標。
 */
import { useEffect, useRef, useState } from 'react'
import { getSector } from '../content'
import { BODY_ANCHORS, guide, tierStore, useBodyAnchor, useStation, useTier, voyage } from '../engine'
import { LANGUAGES, useLanguage, useLocalize } from '../i18n'
import { Reticle } from './Reticle'
import { ScrambleText } from './ScrambleText'
import { StarMap } from './StarMap'

const pad = (n: number, width: number) => {
  const s = Math.abs(n).toFixed(1).padStart(width, '0')
  return (n < 0 ? '-' : '+') + s
}

function TopBar({ onOpenMap }: { onOpenMap: () => void }) {
  const { language, toggleLanguage, t } = useLanguage()
  const tier = useTier()
  const ref = useRef<HTMLElement | null>(null)
  const other = language === 'en' ? 'zh' : 'en'

  useEffect(
    () =>
      voyage.onFrame((s) => {
        ref.current?.classList.toggle('is-compact', s.s > 8)
      }),
    [],
  )

  const reduced = tier === 'static'
  return (
    <header ref={ref} className="topbar">
      <a className="topbar__brand font-display" href="#launch" aria-label={`ROY.DEV — ${t.home}`}>
        ROY<span className="topbar__dot">.</span>DEV
      </a>
      <div className="topbar__actions">
        <button
          type="button"
          className="hud-btn"
          onClick={toggleLanguage}
          aria-label={`${t.switchLanguage}: ${LANGUAGES[other].name}`}
          lang={LANGUAGES[other].htmlLang}
        >
          {LANGUAGES[other].label}
        </button>
        <button
          type="button"
          className="hud-btn topbar__motion"
          aria-pressed={reduced}
          title={reduced ? t.reduceMotionOn : t.reduceMotionOff}
          onClick={() => tierStore.setUserReduced(!tierStore.userReduced)}
        >
          {t.reduceMotion}
        </button>
        <a className="hud-btn" href={`/resume/resume-${language}.pdf`} download>
          {t.resume}
        </a>
        <button type="button" className="hud-btn topbar__map" onClick={onOpenMap} aria-label={t.openStarMap}>
          {t.starMap}
        </button>
      </div>
    </header>
  )
}

/** 左下角的航段讀數：`04 / WORKS · CADASU PRO` ＋假座標＋航程百分比 */
function Readout() {
  const station = useStation()
  const { t } = useLanguage()
  const [sectorId, setSectorId] = useState(voyage.state.sectorId)
  const coords = useRef<HTMLSpanElement | null>(null)
  const percent = useRef<HTMLSpanElement | null>(null)

  useEffect(() => voyage.onSector((s) => setSectorId(s.sectorId)), [])
  useEffect(() => {
    const write = () => {
      const { s, progress } = voyage.state
      if (coords.current) {
        coords.current.textContent = `X ${pad(Math.sin(s * 0.013) * 42, 5)}  Y ${pad(Math.cos(s * 0.009) * 12, 5)}  Z ${pad(-s * 0.44, 6)}`
      }
      if (percent.current) percent.current.textContent = `${(progress * 100).toFixed(1).padStart(5, '0')}%`
    }
    write()
    return voyage.onFrame(write)
  }, [])

  const def = getSector(sectorId)
  const sub = station?.sectorId === 'works' && station.bodyId ? ` · ${station.bodyId.replace(/^planet-/, '').replace(/-/g, ' ')}` : ''
  return (
    <div className="readout font-hud" aria-hidden="true">
      <ScrambleText className="readout__sector" text={`${def.code} / ${def.name.en}${sub}`.toUpperCase()} />
      <span ref={coords} className="readout__coords" />
      <span className="readout__voyage">
        {t.voyage.toUpperCase()} <span ref={percent} />
      </span>
    </div>
  )
}

/** IRIS 的對話泡泡：有 3D 時跟著它，沒有就停在右下角 */
function GuideBubble() {
  const l = useLocalize()
  const { t } = useLanguage()
  const [line, setLine] = useState(guide.state.line)
  // 機庫改的名字（MW-22）；沒改過就是翻譯檔的 IRIS
  const [name, setName] = useState(guide.state.look.name)
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(
    () =>
      guide.subscribe(() => {
        setLine(guide.state.line)
        setName(guide.state.look.name)
      }),
    [],
  )
  // 手機：說話時打招呼鈕讓出位置（engine.css）
  useEffect(() => {
    document.documentElement.toggleAttribute('data-iris-talking', !!line)
    return () => document.documentElement.removeAttribute('data-iris-talking')
  }, [line])
  useBodyAnchor('guide', (a) => {
    const el = ref.current
    if (!el) return
    if (a?.visible) {
      el.style.transform = `translate3d(${Math.round(a.x)}px, ${Math.round(a.y - a.r - 12)}px, 0) translate(-100%, -100%)`
      el.classList.add('is-anchored')
    } else {
      el.style.transform = ''
      el.classList.remove('is-anchored')
    }
  })

  return (
    <div ref={ref} className={`guide-bubble font-hud${line ? ' is-on' : ''}`} role="status" aria-live="polite">
      {line && (
        <>
          <span className="guide-bubble__name" aria-hidden="true">
            {name === 'IRIS' ? t.guideName : name} &gt;
          </span>{' '}
          <ScrambleText key={line.id} text={l(line.text)} />
        </>
      )}
    </div>
  )
}

/** 目前這一站的面板在哪一側（<html data-panel-side="left|right">）：星圖標籤與打招呼鈕照它讓位，不壓在面板的字上 */
function usePanelSide() {
  const station = useStation()
  useEffect(() => {
    const root = document.documentElement
    if (station?.bodyId) root.dataset.panelSide = BODY_ANCHORS[station.bodyId].side === 1 ? 'left' : 'right'
    else delete root.dataset.panelSide
    return () => {
      delete root.dataset.panelSide
    }
  }, [station])
}

export function Hud() {
  usePanelSide()
  const { t } = useLanguage()
  const tier = useTier()
  const [mapOpen, setMapOpen] = useState(false)

  useEffect(() => {
    if (!mapOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMapOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mapOpen])

  return (
    <>
      <a className="skip-link" href="#content" onClick={() => document.getElementById('content')?.focus()}>
        {t.skipToContent}
      </a>
      <TopBar onOpenMap={() => setMapOpen(true)} />
      <StarMap open={mapOpen} onClose={() => setMapOpen(false)} />
      <Readout />
      <GuideBubble />
      {tier === 'high' && <Reticle />}
    </>
  )
}
