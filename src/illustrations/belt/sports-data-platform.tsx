/**
 * 運動數據平台（匿名）：手機裡的賽事卡片（數字圓＋兩條隊名佔位線）與即時折線；旁邊兩支同構、只換強調色的手機＝白牌換版。
 * 不出現賠率、投注、金額字樣與任何品牌。
 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { tr, type Art } from './parts'

/** 一支手機裡的版面：x, y＝左上角；s＝縮放 */
const screen = (x: number, y: number, s: number) => ({
  chart: `M${x + 12 * s} ${y + 44 * s}l${14 * s} ${-10 * s}l${12 * s} ${6 * s}l${16 * s} ${-16 * s}l${14 * s} ${8 * s}l${14 * s} ${-12 * s}`,
  cards: [0, 1, 2].map((i) => chamfer(x + 10 * s, y + (58 + i * 38) * s, 84 * s, 30 * s, 5 * s)).join(''),
  rows: [0, 1, 2].map((i) => `M${x + 42 * s} ${y + (68 + i * 38) * s}h${30 * s}M${x + 42 * s} ${y + (78 + i * 38) * s}h${20 * s}`).join(''),
  dots: [0, 1, 2].map((i) => [x + 26 * s, y + (73 + i * 38) * s] as [number, number]),
})

const A = screen(22, 8, 1)
const B = screen(146, 26, 0.78)
const C = screen(238, 40, 0.62)

const SportsDataPlatform: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-main" d={rounded(22, 8, 104, 184, 13)} />
      <path className="bp-grey" d={`${rounded(146, 26, 81, 144, 10)}${rounded(238, 40, 64.5, 114, 8)}`} />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d={`M62 18h24${A.cards}${A.rows}`} />
      {A.dots.map(([x, y]) => (
        <circle key={y} className="bp-main" cx={x} cy={y} r="9" />
      ))}
      <path className="bp-dim" d="M102 76a5 5 0 1 1 -5 5M102 114a5 5 0 1 1 -3 1M102 152a5 5 0 1 0 5 5" />
      <path className="bp-grey" d={`${B.cards}${B.rows}${C.cards}${C.rows}`} />
      {B.dots.map(([x, y]) => (
        <circle key={y} className="bp-dim" cx={x} cy={y} r="7" />
      ))}
      {C.dots.map(([x, y]) => (
        <circle key={y} className="bp-hot" cx={x} cy={y} r="5.5" />
      ))}
      <path className="bp-main" d={A.chart} />
      <path className="bp-dim" d={B.chart} />
      <path className="bp-hot" d={C.chart} />
    </Step>
    <Step n={4}>
      <Label x={224} y={190} anchor="middle" kind="small">
        {tr(lang, '白牌換版', 'WHITE-LABEL')}
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M126 100h20" tone="sub" />
      <Flow d="M227 100h11" tone="sub" />
      <Node x={104} y={38} r={3} pulse />
    </Step>
  </>
)

export default SportsDataPlatform
