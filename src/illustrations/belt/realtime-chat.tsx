/**
 * 即時聊天服務（匿名）：聊天視窗（群組列表＋訊息氣泡＋圖片）、上方的管理選單；三個不同的產品都接到同一個 Chat Service。
 * 不出現品牌與真實訊息內容。
 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { cube, lines, mountain, type Art } from './parts'

const RealtimeChat: Art = () => (
  <>
    <Step n={2}>
      <path className="bp-main" d={chamfer(104, 44, 204, 142, 8)} />
      <path className="bp-sub" d="M152 44v142" />
      <path className="bp-sub" d={`${rounded(18, 20, 22, 36, 5)}${chamfer(10, 86, 38, 28, 4)}`} />
      <path className="bp-sub" d={cube(29, 160, 14)} />
      <path className="bp-main" d={rounded(196, 10, 90, 24, 9)} />
    </Step>
    <Step n={3}>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <circle className={i === 1 ? 'bp-main' : 'bp-sub'} cx="118" cy={62 + i * 26} r="6" />
          <path className="bp-sub" d={`M128 ${62 + i * 26}h16`} />
        </g>
      ))}
      <path className="bp-sub" d={rounded(162, 54, 70, 18, 8)} />
      <path className="bp-main" d={rounded(222, 78, 76, 18, 8)} />
      <path className="bp-sub" d={`${chamfer(162, 102, 56, 40, 4)}${mountain(167, 137, 46, 26)}`} />
      <path className="bp-sub" d={`${lines(170, 63, [[0, 50]])}${lines(232, 87, [[0, 56]])}`} />
      <path className="bp-sub" d={`${rounded(162, 156, 136, 20, 10)}M172 166h60`} />
      <path className="bp-main" d="M280 166l8 -4v8z" />
      <path className="bp-sub" d="M24 28h10M16 94h26" />
      <circle className="bp-sub" cx="216" cy="22" r="6" />
      <path className="bp-sub" d="M212 26l8 -8" />
      <path className="bp-sub" d="M234 22h12M242 18l4 4l-4 4" />
      <path className="bp-main" d="M266 15l6 2v5c0 4 -3 6 -6 7c-3 -1 -6 -3 -6 -7v-5z" />
      <path className="bp-sub" d="M241 34v10" />
    </Step>
    <Step n={4}>
      <Label x={12} y={192} kind="small">
        CHAT SERVICE
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M40 38C58 40 62 78 68 92" tone="sub" />
      <Flow d="M48 100h15" tone="sub" />
      <Flow d="M41 154C56 150 62 124 68 109" tone="sub" />
      <Flow d="M81 100h23" />
      <Node x={72} y={100} r={8} pulse />
    </Step>
  </>
)

export default RealtimeChat
