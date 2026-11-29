/**
 * 虛擬貨幣交易平台（匿名）：K 線圖＋均線、掛單簿、下單面板；最右邊一根 K 線在脈動（即時推送），WS 節點連到圖表。
 * 不出現幣種名稱、交易所品牌與金額。
 */
import { Flow, Label, Node, Step, chamfer } from '../kit'
import { type Art } from './parts'

const CANDLES: [number, number, number, number][] = [
  // x、實體頂、實體高、影線額外長度
  [30, 96, 20, 8],
  [48, 84, 24, 6],
  [66, 90, 14, 10],
  [84, 66, 30, 6],
  [102, 72, 16, 8],
  [120, 48, 28, 8],
]
const ASKS = [38, 26, 44, 18, 30]
const BIDS = [22, 40, 30, 46, 16]

const CryptoExchange: Art = () => (
  <>
    <Step n={2}>
      <path className="bp-main" d={chamfer(12, 14, 136, 132, 8)} />
      <path className="bp-sub" d={chamfer(224, 14, 84, 132, 8)} />
      <path className="bp-sub" d="M224 36h84M266 14v22" />
    </Step>
    <Step n={3}>
      <path className="bp-grey" d="M20 58h120M20 92h120M20 126h120" />
      {CANDLES.map(([x, top, h, wick], i) => (
        <path key={x} className={i % 2 ? 'bp-sub' : 'bp-main'} d={`M${x - 5} ${top}h10v${h}h-10zM${x} ${top}v${-wick}M${x} ${top + h}v${wick}`} />
      ))}
      <path className="bp-dim" d="M22 112C50 104 70 96 90 84S118 62 138 54" />
      {ASKS.map((w, i) => (
        <path key={`a${i}`} className="bp-sub" d={`M${210 - w} ${22 + i * 11}h${w}`} />
      ))}
      {BIDS.map((w, i) => (
        <path key={`b${i}`} className="bp-main" d={`M${210 - w} ${94 + i * 11}h${w}`} />
      ))}
      <path className="bp-dim" d="M162 80h48" />
      <path className="bp-main" d="M228 36h36" />
      <path className="bp-sub" d="M234 26h22M276 26h22M234 60h64M234 92h64M234 88v8M250 88v8M266 88v8M282 88v8M298 88v8" />
      <circle className="bp-main" cx="272" cy="60" r="4" />
      <path className="bp-dim" d="M266 84l-4 -7h8z" />
      <path className="bp-main" d={chamfer(234, 112, 64, 22, 5)} />
      <path className="bp-main" d="M254 123h24" />
    </Step>
    <Step n={4}>
      <Label x={22} y={176} kind="small">
        WS
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M50 172h70v-26" />
      <Node x={42} y={172} r={5} />
      <Node x={120} y={62} r={4} tone="hot" pulse />
    </Step>
  </>
)

export default CryptoExchange
