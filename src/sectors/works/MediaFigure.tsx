/**
 * MediaFigure：一個素材（截圖／錄影）放進程式畫的裝置框。
 * 錄影：進視窗才載入與播放；reduced-motion、low／static tier 只顯示 poster。
 */
import { useEffect, useRef } from 'react'
import type { MediaItem } from '../../content'
import { useReducedMotion, useTier } from '../../engine'
import { useLocalize } from '../../i18n'
import { DeviceFrame } from '../../ui'

export function MediaFigure({ item, title, caption = true, className }: { item: MediaItem; title: string; caption?: boolean; className?: string }) {
  const l = useLocalize()
  const tier = useTier()
  const reduced = useReducedMotion()
  const video = useRef<HTMLVideoElement | null>(null)
  const still = reduced || tier === 'low' || tier === 'static'

  useEffect(() => {
    const el = video.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void el.play().catch(() => {})
        else el.pause()
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [still, item.src])

  const media =
    item.kind === 'video' && !still ? (
      <video ref={video} src={item.src} poster={item.poster} width={item.width} height={item.height} muted playsInline loop preload="none" aria-label={l(item.alt)} />
    ) : (
      <img src={item.kind === 'video' ? item.poster : item.src} alt={l(item.alt)} width={item.width} height={item.height} loading="lazy" decoding="async" />
    )

  return (
    <figure className={['case-media', `case-media--${item.frame}`, className].filter(Boolean).join(' ')}>
      {item.frame === 'none' ? <div className="case-media__plain">{media}</div> : <DeviceFrame kind={item.frame} title={title}>{media}</DeviceFrame>}
      {caption && item.caption && <figcaption className="text-small text-dim">{l(item.caption)}</figcaption>}
    </figure>
  )
}
