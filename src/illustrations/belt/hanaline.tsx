/** Hanaline：實境解謎的節點流程圖，其中一個節點展開成手機上的題目；圖釘與聲波、玩家路線 */
import { Flow, Node, Step, chamfer, rounded } from '../kit'
import { lines, mountain, type Art } from './parts'

const NODES: [number, number][] = [
  [14, 44],
  [82, 18],
  [82, 70],
  [150, 100],
]

const Hanaline: Art = () => (
  <>
    <Step n={2}>
      {NODES.map(([x, y]) => (
        <path key={`${x}-${y}`} className="bp-sub" d={rounded(x, y, 44, 22, 8)} />
      ))}
      <path className="bp-main" d={rounded(150, 44, 44, 22, 8)} />
      <path className="bp-main" d={rounded(236, 14, 70, 152, 11)} />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d="M58 55C70 55 70 29 82 29M58 55C70 55 70 81 82 81M126 29C138 29 138 55 150 55M126 81C138 81 138 55 150 55M172 66v34" />
      <path className="bp-sub" d="M24 55h6M36 55h14M92 29h6M104 29h14M92 81h6M104 81h14M160 111h6M172 111h14" />
      <path className="bp-main" d="M160 55h6M172 55h14" />
      <path className="bp-sub" d={lines(248, 30, [[6, 46], [16, 30]])} />
      <path className="bp-sub" d={chamfer(248, 58, 46, 38, 4)} />
      <path className="bp-sub" d={mountain(252, 92, 38, 26)} />
      <path className="bp-sub" d={`${rounded(248, 106, 46, 12, 6)}${rounded(248, 140, 46, 12, 6)}`} />
      <path className="bp-main" d={rounded(248, 123, 46, 12, 6)} />
      <path className="bp-sub" d="M40 172c-9 -11 -13 -17 -13 -23a13 13 0 0 1 26 0c0 6 -4 12 -13 23z" />
      <circle className="bp-sub" cx="40" cy="149" r="4" />
    </Step>
    <Step n={4}>
      <path className="bp-dim" d="M96 152v8M103 145v22M110 150v12M117 141v30M124 148v16M131 153v6" />
    </Step>
    <Step n={5}>
      <Flow d="M194 55h42" />
      <Flow d="M50 176C80 196 130 176 160 184S212 190 232 172" tone="sub" />
      <Node x={150} y={55} r={3} pulse />
      <Node x={232} y={172} r={3} tone="sub" />
    </Step>
  </>
)

export default Hanaline
