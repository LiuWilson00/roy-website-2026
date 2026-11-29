/** Icybox：規格 PDF → LLM 抽取 → 複核 → 對照列舉值 → 整齊的多語規格表；底下是逐段重構的進度 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { check, lines, tr, type Art } from './parts'

const STEPS: [string, string][] = [
  ['抽取', 'LLM'],
  ['複核', 'REVIEW'],
  ['列舉', 'ENUM'],
]

const Icybox: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-sub" d="M14 16h52l14 14v104H14zM66 16v14h14" />
      <path className="bp-main" d={chamfer(224, 16, 84, 118, 6)} />
      <path className="bp-sub" d="M24 164h272" />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d={rounded(22, 40, 50, 18, 4)} />
      <path className="bp-sub" d="M28 49h6M40 46h6v6h-6zM52 46h6v6h-6z" />
      <circle className="bp-sub" cx="66" cy="49" r="2" />
      <path className="bp-sub" d={lines(22, 62, [[10, 50], [22, 50], [34, 50], [46, 50], [58, 30]])} />
      <path className="bp-grey" d="M44 72v48" />
      <path className="bp-sub" d="M224 36h84M224 58h84M224 80h84M224 102h84M252 16v118M280 16v118" />
      <path className="bp-sub" d={lines(230, 47, [[0, 14], [22, 10], [44, 16], [66, 12]])} />
      <path className="bp-main" d={lines(258, 47, [[0, 16], [22, 12], [44, 14], [66, 16]])} />
      <path className="bp-main" d={lines(286, 47, [[0, 14], [22, 16], [44, 10], [66, 14]])} />
      <path className="bp-sub" d="M92 164v-5M160 164v-5M228 164v-5" />
      <path className="bp-main" d="M24 164h170" />
    </Step>
    <Step n={4}>
      <Label x={266} y={30} anchor="middle" kind="dim">
        EN
      </Label>
      <Label x={294} y={30} anchor="middle" kind="dim">
        DE
      </Label>
      {STEPS.map(([zh, en], i) => (
        <Label key={en} x={116 + i * 38} y={100} anchor="middle" kind="small">
          {tr(lang, zh, en)}
        </Label>
      ))}
      <path className="bp-dim" d={check(154, 75, 3)} />
      <Label x={24} y={182} kind="small">
        {tr(lang, '舊系統', 'LEGACY')}
      </Label>
      <Label x={296} y={182} anchor="end" kind="small">
        {tr(lang, '新系統', 'NEW')}
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M80 75h28" />
      <Flow d="M124 75h22" />
      <Flow d="M162 75h22" />
      <Flow d="M200 75h24" />
      <Node x={116} y={75} r={7} />
      <Node x={154} y={75} r={7} tone="dim" />
      <Node x={192} y={75} r={7} />
      <Node x={194} y={164} r={4} pulse />
    </Step>
  </>
)

export default Icybox
