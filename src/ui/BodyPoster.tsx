/**
 * BodyPoster：天體的海報圖（MW-4 產：/models/posters/<BodyId>.webp，1024² 透明底）。
 * static tier 的插圖、手機的作品卡用。圖還沒有或載不到就不顯示（不留破圖）。裝飾用，alt 是空的。
 */
import { useState } from 'react'
import { bodyPoster, type BodyId } from '../content'

export interface BodyPosterProps {
  body: BodyId
  className?: string
}

export function BodyPoster({ body, className }: BodyPosterProps) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    <img
      className={className ? `body-poster ${className}` : 'body-poster'}
      src={bodyPoster(body)}
      alt=""
      width={1024}
      height={1024}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
