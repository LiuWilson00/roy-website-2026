/** 政府機關差勤系統：請假單（欄位＋簽核表）、四關簽核節點、月曆上的請假區間 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { check, lines, tr, type Art } from './parts'

const STAGES: [string, string][] = [
  ['填表', 'FORM'],
  ['代理', 'DEPUTY'],
  ['主管', 'MANAGER'],
  ['人事', 'HR'],
]

const Hr: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-sub" d={chamfer(12, 14, 98, 172, 8)} />
      <path className="bp-main" d={chamfer(150, 14, 158, 106, 6)} />
      <path className="bp-sub" d="M150 32h158" />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d="M22 26h36v16h-36zM64 26h36v16h-36zM22 50h36v16h-36zM64 50h36v16h-36zM22 74h78v16h-78z" />
      <path className="bp-sub" d={lines(27, 34, [[0, 16], [24, 22], [48, 40]])} />
      <path className="bp-sub" d="M12 102h98M22 122h78M22 140h78M22 158h78M22 176h78M48 108v68" />
      <path className="bp-sub" d={lines(54, 113, [[0, 30], [18, 22], [36, 34], [54, 18]])} />
      <path className="bp-dim" d={`${check(35, 114, 3)}${check(35, 132, 3)}`} />
      <path className="bp-sub" d="M160 23h24M286 23h12" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4, 5, 6].map((c) => (
          <circle key={`${r}${c}`} className={c > 4 ? 'bp-grey' : 'bp-sub'} cx={166 + c * 21} cy={46 + r * 20} r="1.5" />
        )),
      )}
      <g className="bp-fill">
        <rect x="177" y="57" width="62" height="18" rx="9" />
      </g>
      <path className="bp-main" d={rounded(177, 57, 62, 18, 9)} />
      <path className="bp-sub" d="M158 160h28M204 160h28M250 160h28" />
    </Step>
    <Step n={4}>
      {STAGES.map(([zh, en], i) => (
        <Label key={en} x={149 + i * 46} y={186} anchor="middle" kind={i === 2 ? 'strong' : 'small'}>
          {tr(lang, zh, en)}
        </Label>
      ))}
      <path className="bp-dim" d={`${check(149, 160, 3)}${check(195, 160, 3)}`} />
      <path className="bp-dim" d="M177 82v6M239 82v6M177 85h62" />
    </Step>
    <Step n={5}>
      <Flow d="M110 160h30" />
      <Node x={149} y={160} r={9} tone="dim" />
      <Node x={195} y={160} r={9} tone="dim" />
      <Node x={241} y={160} r={8} pulse />
      <Node x={287} y={160} r={8} tone="sub" />
    </Step>
  </>
)

export default Hr
