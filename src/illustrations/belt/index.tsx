/**
 * 小行星帶（archive）每個舊專案的專屬插圖（MW-15）。320×200 的藍圖線稿，一個專案一張，放在 belt/<slug>.tsx。
 * - 小行星帶的摘要（沒有截圖的專案）與 case study 開頭都用這個元件
 * - 進場依 step 描線；滑鼠移上去重播一次；資料流、脈動是 CSS 循環
 * - 博弈類（anonymous）只有抽象幾何，不出現品牌、遊戲名稱或下注元素
 * - 沒有專屬插圖的 slug（之後新增的專案）退回依類型的抽象線框（glyphs.tsx）
 */
/* eslint-disable react-refresh/only-export-components -- lazy chunk 的入口：元件＋對照表 */
import { GLYPHS, type GlyphKind } from '../glyphs'
import { Blueprint, type IllustrationProps } from '../kit'
import AdminConsole from './admin-console'
import Authme from './authme'
import Better2025 from './better2025'
import BocchiRock from './bocchi-rock'
import CryptoExchange from './crypto-exchange'
import CustomsForms from './customs-forms'
import Educraft from './educraft'
import GameCenter from './game-center'
import GamePlatformA from './game-platform-a'
import Hanaline from './hanaline'
import Hr from './hr'
import Icybox from './icybox'
import KeyMan from './key-man'
import LonelyIsland from './lonely-island'
import Mangachat from './mangachat'
import Moonhalf from './moonhalf'
import type { Art } from './parts'
import RealtimeChat from './realtime-chat'
import { hasBeltIllustration, type BeltIllustratedSlug } from './slugs'
import SportsDataPlatform from './sports-data-platform'
import Tianwei from './tianwei'

export const beltArts: Record<BeltIllustratedSlug, Art> = {
  moonhalf: Moonhalf,
  'key-man': KeyMan,
  educraft: Educraft,
  'bocchi-rock': BocchiRock,
  hanaline: Hanaline,
  tianwei: Tianwei,
  better2025: Better2025,
  'lonely-island': LonelyIsland,
  mangachat: Mangachat,
  authme: Authme,
  icybox: Icybox,
  'customs-forms': CustomsForms,
  hr: Hr,
  'game-platform-a': GamePlatformA,
  'game-center': GameCenter,
  'crypto-exchange': CryptoExchange,
  'sports-data-platform': SportsDataPlatform,
  'realtime-chat': RealtimeChat,
  'admin-console': AdminConsole,
}

interface BeltIllustrationProps extends IllustrationProps {
  slug: string
  /** 沒有專屬插圖時用哪一種抽象線框 */
  fallback: GlyphKind
}

export default function BeltIllustration({ slug, fallback, className, ...props }: BeltIllustrationProps) {
  const Art = hasBeltIllustration(slug) ? beltArts[slug] : null
  return (
    <Blueprint {...props} className={className ? `bp--glyph ${className}` : 'bp--glyph'} width={320} height={200} grid={false} replayOnHover>
      {Art ? <Art lang={props.lang} /> : GLYPHS[fallback]}
    </Blueprint>
  )
}
