/**
 * 小行星帶（archive）用的小插圖：沒有截圖、或不能放截圖（匿名）的專案，依類型畫一個抽象線框。
 * 320×200、沒有文字、不出現任何品牌或博弈字樣。
 */
import type { ReactNode } from 'react'
import { Blueprint, Flow, Node, Step, chamfer, rounded, type IllustrationProps } from './kit'

export type GlyphKind = 'lobby' | 'chart' | 'chat' | 'dashboard' | 'form' | 'page' | 'nodes'

const GLYPHS: Record<GlyphKind, ReactNode> = {
  // 手機外框裡的入口格，三格各連到外面的獨立服務
  lobby: (
    <>
      <Step n={2}>
        <path className="bp-main" d={rounded(40, 14, 100, 172, 14)} />
        <path className="bp-sub" d={rounded(54, 30, 72, 18, 9)} />
      </Step>
      <Step n={3}>
        {[0, 1, 2].map((r) => [0, 1].map((c) => <path key={`${r}${c}`} className="bp-sub" d={chamfer(54 + c * 38, 60 + r * 38, 32, 32, 6)} />))}
        {[0, 1, 2].map((i) => (
          <path key={i} className="bp-main" d={chamfer(210, 26 + i * 54, 44, 38, 8)} />
        ))}
        <circle className="bp-dim" cx="290" cy="100" r="12" />
      </Step>
      <Step n={5}>
        {[0, 1, 2].map((i) => (
          <Flow key={i} d={`M124 ${76 + i * 38}C170 ${76 + i * 38} 170 ${45 + i * 54} 210 ${45 + i * 54}`} />
        ))}
        <path className="bp-sub" d="M254 45L280 92M254 99h24M254 153L280 108" />
      </Step>
    </>
  ),
  // 行情：K 線＋折線
  chart: (
    <>
      <Step n={2}>
        <path className="bp-sub" d="M30 20v150h270" />
        <path className="bp-main" d="M40 140L90 110L130 124L180 70L230 86L290 34" />
      </Step>
      <Step n={3}>
        {[60, 100, 140, 180, 220, 260].map((x, i) => (
          <path key={x} className={i % 2 ? 'bp-sub' : 'bp-dim'} d={`M${x} ${150 - i * 12}v${-30 - (i % 3) * 8}M${x - 7} ${144 - i * 12}h14v${-18 - (i % 3) * 6}h-14z`} />
        ))}
      </Step>
      <Step n={5}>
        <Node x={290} y={34} r={5} pulse />
      </Step>
    </>
  ),
  // 即時訊息：氣泡與連線
  chat: (
    <>
      <Step n={2}>
        <path className="bp-main" d={rounded(30, 24, 150, 48, 14)} />
        <path className="bp-sub" d={rounded(140, 88, 150, 48, 14)} />
        <path className="bp-main" d={rounded(30, 150, 110, 36, 14)} />
      </Step>
      <Step n={3}>
        <path className="bp-sub" d="M50 42h100M50 56h60M160 106h100M160 120h70M50 168h60" />
      </Step>
      <Step n={5}>
        <Flow d="M180 48C230 48 240 70 230 88" />
        <Flow d="M150 136C120 150 150 160 140 168" tone="sub" />
        <Node x={290} y={40} r={5} pulse />
      </Step>
    </>
  ),
  // 後台：側欄＋數字卡＋表格
  dashboard: (
    <>
      <Step n={2}>
        <path className="bp-main" d={chamfer(20, 16, 280, 168, 12)} />
        <path className="bp-sub" d="M82 16v168" />
      </Step>
      <Step n={3}>
        <path className="bp-sub" d="M34 40h34M34 62h34M34 84h34M34 106h34" />
        {[0, 1, 2].map((i) => (
          <path key={i} className={i === 0 ? 'bp-main' : 'bp-sub'} d={chamfer(96 + i * 66, 32, 56, 40, 6)} />
        ))}
        <path className="bp-sub" d="M96 96h190M96 118h190M96 140h190M96 162h190M160 96v66M224 96v66" />
        <path className="bp-dim" d="M106 60h24" />
      </Step>
    </>
  ),
  // 表單／報關文件：欄位與核取
  form: (
    <>
      <Step n={2}>
        <path className="bp-main" d="M70 12h140l40 40v136H70z" />
        <path className="bp-main" d="M210 12v40h40" />
      </Step>
      <Step n={3}>
        <path className="bp-sub" d="M92 76h136M92 106h136M92 136h80M92 166h110" />
        <path className="bp-dim" d="M186 126h22v22h-22zM190 138l6 6l10 -12" />
      </Step>
      <Step n={5}>
        <Flow d="M20 100h50" />
        <Flow d="M250 100h50" />
      </Step>
    </>
  ),
  // 形象／活動頁：瀏覽器視窗＋主視覺＋卡片
  page: (
    <>
      <Step n={2}>
        <path className="bp-main" d={chamfer(24, 16, 272, 168, 12)} />
        <path className="bp-sub" d="M24 40h272" />
      </Step>
      <Step n={3}>
        <circle className="bp-sub" cx="40" cy="28" r="3" />
        <circle className="bp-sub" cx="52" cy="28" r="3" />
        <path className="bp-main" d="M44 60h120M44 78h80" />
        <path className="bp-dim" d={chamfer(44, 94, 60, 20, 5)} />
        <circle className="bp-sub" cx="232" cy="88" r="34" />
        <path className="bp-sub" d={`${chamfer(44, 134, 70, 36, 6)}${chamfer(126, 134, 70, 36, 6)}${chamfer(208, 134, 70, 36, 6)}`} />
      </Step>
    </>
  ),
  // 預設：節點網路
  nodes: (
    <>
      <Step n={2}>
        <path className="bp-sub" d="M60 60L160 100L260 50M160 100L110 160M160 100L230 150" />
      </Step>
      <Step n={3}>
        <circle className="bp-main" cx="160" cy="100" r="16" />
        <circle className="bp-sub" cx="60" cy="60" r="9" />
        <circle className="bp-sub" cx="260" cy="50" r="9" />
        <circle className="bp-sub" cx="110" cy="160" r="9" />
        <circle className="bp-sub" cx="230" cy="150" r="9" />
      </Step>
      <Step n={5}>
        <Node x={160} y={100} r={6} pulse />
      </Step>
    </>
  ),
}

export default function Glyph({ kind, ...props }: IllustrationProps & { kind: GlyphKind }) {
  return (
    <Blueprint {...props} width={320} height={200} grid={false}>
      {GLYPHS[kind]}
    </Blueprint>
  )
}
