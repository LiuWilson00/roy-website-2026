/** Lonely Island：等高線小島上的展板與燈塔，光束掃過海面上的邀請卡，卡片連回島上 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { type Art } from './parts'

const CARDS: [number, number][] = [
  [236, 30],
  [248, 92],
  [226, 150],
]

const LonelyIsland: Art = () => (
  <>
    <Step n={2}>
      <path className="bp-sub" d="M22 140C22 108 76 94 118 98S200 114 196 142S150 176 100 174S22 168 22 140Z" />
      <path className="bp-sub" d="M48 138C50 118 86 110 116 112S174 124 172 142S140 162 104 160S46 156 48 138Z" />
      <path className="bp-grey" d="M76 136C80 126 100 122 118 124S150 132 148 142S128 150 108 150S72 146 76 136Z" />
      <path className="bp-main" d="M142 124l4 -46h10l4 46zM144 78v-12h14v12M142 66l9 -10l9 10z" />
    </Step>
    <Step n={3}>
      <path className="bp-fill" d="M158 72L308 22V98Z" />
      <path className="bp-sub" d="M158 72L308 22M158 72L308 98" />
      <path className="bp-sub" d={`${chamfer(60, 106, 28, 20, 3)}M66 126v8M82 126v8${chamfer(98, 118, 24, 16, 3)}M103 134v7M117 134v7`} />
      <path className="bp-grey" d="M66 112h8v8h-8zM78 112h4M104 124h6M104 128h12" />
      <path className="bp-sub" d="M144 96h16M145 110h14" />
      {CARDS.map(([x, y]) => (
        <g key={y}>
          <path className="bp-sub" d={rounded(x, y, 62, 26, 6)} />
          <circle className="bp-sub" cx={x + 13} cy={y + 13} r="6" />
          <path className="bp-sub" d={`M${x + 25} ${y + 10}h26M${x + 25} ${y + 17}h16`} />
        </g>
      ))}
      <path className="bp-grey" d="M14 188h26M52 192h34M210 190h30M262 194h40M16 78h22" />
    </Step>
    <Step n={4}>
      <Label x={14} y={28} kind="dim">
        08.17
      </Label>
      <Label x={14} y={42} kind="small">
        14:00–23:00
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M248 108C226 112 212 124 194 132" />
      <Flow d="M226 162C212 162 204 156 190 152" />
      <Flow d="M236 48C214 56 200 80 184 118" tone="sub" />
      <Node x={151} y={72} r={4} tone="hot" pulse />
    </Step>
  </>
)

export default LonelyIsland
