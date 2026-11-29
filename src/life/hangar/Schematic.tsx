/**
 * static tier 的機庫預覽：藍圖線稿的 IRIS 側視圖（DESIGN §8.4 的線稿語言）。顏色跟著外觀變，零件用簡化輪廓切換。MW-22。
 * 機頭朝左。
 */
import { GLOWS, PAINTS } from '..'
import type { IrisAppearance } from '../types'

export function Schematic({ appearance, label }: { appearance: IrisAppearance; label: string }) {
  const paint = PAINTS.find((p) => p.id === appearance.paint) ?? PAINTS[0]
  const glow = GLOWS.find((g) => g.id === appearance.glow)?.color ?? GLOWS[0].color
  const trail = appearance.trail === 'rainbow' ? 'url(#hangar-rainbow)' : (GLOWS.find((g) => g.id === appearance.trail)?.color ?? glow)
  const { thruster, antenna, wing, charm } = appearance.parts
  const line = { fill: 'none', stroke: 'var(--c-line-strong)', strokeWidth: 1 }
  return (
    <svg className="hangar-schematic" viewBox="0 0 320 200" role="img" aria-label={label}>
      <defs>
        <linearGradient id="hangar-rainbow" x1="0" x2="1">
          <stop offset="0" stopColor="#ff4fd8" />
          <stop offset="0.33" stopColor="#ffb547" />
          <stop offset="0.66" stopColor="#5cffb0" />
          <stop offset="1" stopColor="#3de8ff" />
        </linearGradient>
      </defs>
      {/* 尺寸線 */}
      <path d="M60 172 H250 M60 166 V178 M250 166 V178" {...line} strokeDasharray="2 4" />
      {/* 尾跡 */}
      <path d="M252 104 H306 M258 114 H296 M258 94 H290" stroke={trail} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      {/* 推進器 */}
      {thruster === 'ion-twin' ? (
        <g fill={paint.nacelle} stroke={glow}>
          <rect x="196" y="88" width="52" height="9" rx="4" />
          <rect x="196" y="108" width="52" height="9" rx="4" />
        </g>
      ) : thruster === 'ramjet' ? (
        <path d="M190 86 L250 80 V128 L190 120 Z" fill={paint.nacelle} stroke={glow} />
      ) : thruster === 'warp-coil' ? (
        <g>
          <rect x="196" y="92" width="48" height="22" rx="8" fill={paint.nacelle} stroke={glow} />
          <path d="M210 86 V120 M222 86 V120 M234 86 V120" stroke={glow} strokeWidth="3" />
        </g>
      ) : (
        <rect x="196" y="92" width="48" height="22" rx="8" fill={paint.nacelle} stroke={glow} />
      )}
      {/* 機身 */}
      <ellipse cx="150" cy="100" rx="86" ry="42" fill={paint.hull} stroke="var(--c-line-strong)" />
      <path d="M96 118 Q150 136 214 118" fill="none" stroke={glow} strokeWidth="2" />
      {/* 鏡頭 */}
      <ellipse cx="72" cy="100" rx="14" ry="26" fill={paint.dark} stroke={glow} strokeWidth="3" />
      <ellipse cx="70" cy="100" rx="5" ry="10" fill={glow} />
      {/* 翼板 */}
      {wing === 'delta' ? (
        <path d="M120 104 L226 104 L236 146 Z" fill={paint.wing} stroke="var(--c-line-strong)" />
      ) : wing === 'solar' ? (
        <g fill={paint.wing} stroke="var(--c-line-strong)">
          <rect x="118" y="106" width="50" height="30" />
          <rect x="172" y="106" width="50" height="30" />
          <path d="M118 121 H222 M143 106 V136 M197 106 V136" fill="none" />
        </g>
      ) : wing === 'fin' ? (
        <path d="M124 104 Q190 108 232 152 Q170 140 124 104 Z" fill={paint.wing} stroke="var(--c-line-strong)" />
      ) : (
        <path d="M124 104 H214 L226 132 H140 Z" fill={paint.wing} stroke="var(--c-line-strong)" />
      )}
      {/* 天線 */}
      {antenna === 'dish' ? (
        <g stroke={glow} fill="none" strokeWidth="2">
          <path d="M168 60 V40" />
          <path d="M150 34 Q168 52 186 34" fill={paint.nacelle} />
        </g>
      ) : antenna === 'twin-whip' ? (
        <path d="M168 60 L150 18 M168 60 L190 18" stroke={glow} strokeWidth="2" fill="none" />
      ) : antenna === 'halo' ? (
        <ellipse cx="160" cy="38" rx="34" ry="7" fill="none" stroke={glow} strokeWidth="3" />
      ) : (
        <g stroke={glow} strokeWidth="2">
          <path d="M168 60 L176 22" />
          <circle cx="176" cy="20" r="3" fill={glow} />
        </g>
      )}
      {/* 掛件 */}
      {charm === 'flag' && <path d="M206 66 V34 L226 42 L206 50" fill={glow} stroke={glow} strokeWidth="1.5" />}
      {charm === 'pip' && (
        <g>
          <circle cx="208" cy="56" r="10" fill="#c9d3e3" stroke="var(--c-line-strong)" />
          <circle cx="204" cy="54" r="2" fill={glow} />
        </g>
      )}
      {charm === 'crown' && <path d="M196 64 V46 L203 56 L210 44 L217 56 L224 46 V64 Z" fill="#ffb547" stroke="#fff1cf" />}
    </svg>
  )
}
