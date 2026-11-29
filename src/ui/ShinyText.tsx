/**
 * ShinyText：一道青→品紅的光掃過文字。純 CSS（ui.css 的 ui-shiny-sweep），一個畫面最多一處。
 */
import type { ReactNode } from 'react'

export interface ShinyTextProps {
  children: ReactNode
  className?: string
  as?: 'span' | 'strong'
}

export function ShinyText({ children, className, as: Tag = 'span' }: ShinyTextProps) {
  return <Tag className={className ? `ui-shiny ${className}` : 'ui-shiny'}>{children}</Tag>
}
