/** 月半烘焙：預購訂單的一生——出爐日曆 → 分批購物車 → 上傳匯款 → 出貨；下方是訂單狀態 */
import { Flow, Label, Node, Step, chamfer } from '../kit'
import { check, cube, lines, tr, type Art } from './parts'

const STATES: [string, string][] = [
  ['下單', 'ORDER'],
  ['匯款', 'PAID'],
  ['對帳', 'CHECK'],
  ['出爐', 'BAKE'],
  ['出貨', 'SHIP'],
]

const Moonhalf: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-main" d={chamfer(14, 22, 84, 70, 6)} />
      <path className="bp-sub" d={`${chamfer(124, 20, 58, 32, 5)}${chamfer(124, 60, 58, 32, 5)}`} />
      <path className="bp-sub" d="M208 22h30l10 10v60h-40z" />
      <path className="bp-main" d={cube(288, 56, 18)} />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d="M14 36h84M35 36v56M56 36v56M77 36v56M14 54h84M14 73h84" />
      <g className="bp-fill">
        <rect x="56" y="54" width="21" height="19" />
      </g>
      <path className="bp-main" d="M56 54h21v19h-21z" />
      <path className="bp-dim" d="M39 67h14M60 67h8M81 67h10M18 86h12M39 86h6" />
      <path className="bp-sub" d={lines(132, 28, [[4, 30], [12, 20], [44, 34], [52, 16]])} />
      <path className="bp-main" d="M228 76v-26M219 59l9-9l9 9" />
      <path className="bp-sub" d="M216 84h24" />
    </Step>
    <Step n={4}>
      <path className="bp-sub" d="M40 150h240" />
      {STATES.map(([zh, en], i) => (
        <Label key={en} x={40 + i * 60} y={176} anchor="middle" kind={i === 3 ? 'hot' : 'small'}>
          {tr(lang, zh, en)}
        </Label>
      ))}
      <path className="bp-dim" d={`${check(40, 150, 3)}${check(100, 150, 3)}${check(160, 150, 3)}`} />
    </Step>
    <Step n={5}>
      <Flow d="M98 57h26" />
      <Flow d="M182 57h26" />
      <Flow d="M248 57h22" />
      {[40, 100, 160].map((x) => (
        <Node key={x} x={x} y={150} r={8} />
      ))}
      <Node x={220} y={150} r={7} tone="hot" pulse />
      <Node x={280} y={150} r={7} tone="sub" />
    </Step>
  </>
)

export default Moonhalf
