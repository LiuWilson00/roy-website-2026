/**
 * DeviceFrame：程式畫的裝置外框（不用圖片）。browser／desktop 是切角視窗，phone 是圓角機身。
 */
import type { ReactNode } from 'react'

export interface DeviceFrameProps {
  kind: 'browser' | 'desktop' | 'phone'
  children: ReactNode
  /** browser＝網址列的字；desktop＝視窗標題；phone 不顯示 */
  title?: string
  className?: string
}

export function DeviceFrame({ kind, children, title, className }: DeviceFrameProps) {
  const cls = `ui-device ui-device--${kind}${className ? ` ${className}` : ''}`
  return (
    <div className={cls}>
      <div className="ui-device__body">
        {kind === 'browser' && (
          <div className="ui-device__bar">
            <span className="ui-device__dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="ui-device__url">{title}</span>
          </div>
        )}
        {kind === 'desktop' && (
          <div className="ui-device__bar">
            <span className="ui-device__title">{title}</span>
            <span className="ui-device__controls" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </div>
        )}
        {kind === 'phone' && <span className="ui-device__notch" aria-hidden="true" />}
        <div className="ui-device__screen">{children}</div>
      </div>
    </div>
  )
}
