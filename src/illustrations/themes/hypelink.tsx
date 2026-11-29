/**
 * HypeLink 主題插圖：品牌頁卡片（頭像、社群膠囊、拱門裡的等角小房間＋傾斜軌道與四角星），
 * 往外連到 bento 連結方塊、Telegram mini app、票券與 TON 錢包。
 */
import { Blueprint, Flow, Label, Node, Step, chamfer, iso, rounded, type IllustrationProps } from '../kit'

const T = {
  zh: { page: '品牌頁', blocks: ['連結', '文字', '嵌入'], mini: 'Telegram mini app', ticket: '會員票券', wallet: 'TON 錢包', room: '3D 空間', pay: '鏈上付款' },
  en: { page: 'Brand page', blocks: ['Link', 'Text', 'Embed'], mini: 'Telegram mini app', ticket: 'Member pass', wallet: 'TON wallet', room: '3D room', pay: 'on-chain payment' },
}

const CX = 800
const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`
const p = (a: number, b: number, z: number) => iso(CX, 660, a, b, z).map((v) => v.toFixed(1)).join(' ')

export default function HypelinkTheme(props: IllustrationProps) {
  const t = T[props.lang]
  return (
    <Blueprint {...props}>
      <Step n={2}>
        {/* 品牌頁卡片 */}
        <path className="bp-main" d={rounded(CX - 190, 90, 380, 820, 36)} />
        <circle className="bp-main" cx={CX} cy="190" r="48" />
        {/* 拱門 */}
        <path className="bp-fill" d={`M${CX - 140} 800V500a140 140 0 0 1 280 0V800Z`} />
        <path className="bp-main" d={`M${CX - 140} 800V500a140 140 0 0 1 280 0V800Z`} />
      </Step>
      <Step n={3}>
        {/* 社群膠囊 */}
        {[-1, 0, 1].map((i) => (
          <path key={i} className="bp-sub" d={rounded(CX - 37 + i * 92, 276, 74, 36, 18)} />
        ))}
        {/* 等角小房間：地板、兩面牆、窗、桌椅 */}
        <path className="bp-main" d={`M${p(0, 0, 0)}L${p(120, 0, 0)}L${p(120, 120, 0)}L${p(0, 120, 0)}Z`} />
        <path className="bp-main" d={`M${p(120, 0, 0)}L${p(120, 0, 110)}L${p(120, 120, 110)}L${p(0, 120, 110)}L${p(0, 120, 0)}M${p(120, 120, 0)}L${p(120, 120, 110)}`} />
        <path className="bp-sub" d={`M${p(120, 40, 40)}L${p(120, 40, 86)}L${p(120, 90, 86)}L${p(120, 90, 40)}Z`} />
        <path className="bp-sub" d={`M${p(30, 40, 34)}L${p(74, 40, 34)}L${p(74, 84, 34)}L${p(30, 84, 34)}ZM${p(30, 40, 34)}L${p(30, 40, 0)}M${p(74, 40, 34)}L${p(74, 40, 0)}M${p(30, 84, 34)}L${p(30, 84, 0)}`} />
        {/* bento 方塊 */}
        {[0, 1, 2].map((i) => (
          <path key={i} className="bp-sub" d={chamfer(120, 220 + i * 200, 250, 150)} />
        ))}
        <path className="bp-sub" d="M170 290a22 22 0 0 1 0 -44h34M250 246h34a22 22 0 0 1 0 44h-34M196 268h62" />
        <path className="bp-sub" d="M160 470h170M160 500h170M160 530h100" />
        <path className="bp-sub" d="M160 656h170v84h-170zM226 678l40 20l-40 20z" />
        {/* mini app 框與紙飛機 */}
        <path className="bp-main" d={rounded(1200, 150, 300, 330, 28)} />
        <path className="bp-main" d="M1290 310l120 -60l-34 130l-30 -44zM1346 336l64 -86M1346 336v40l18 -22" />
        {/* 票券 */}
        <path className="bp-sub" d="M1200 580h300v36a20 20 0 0 0 0 40v36h-300v-36a20 20 0 0 0 0 -40zM1410 580v112" />
        {/* TON 鑽石 */}
        <path className="bp-main" d="M1350 780l64 0l-64 100l-64 -100zM1350 780v100" />
      </Step>
      <Step n={4}>
        <Label x={CX} y={72} anchor="middle" kind="strong">
          {t.page}
        </Label>
        <Label x={CX} y={860} anchor="middle" kind="small">
          {t.room}
        </Label>
        {t.blocks.map((b, i) => (
          <Label key={b} x={136} y={206 + i * 200} kind="small">
            {b}
          </Label>
        ))}
        <Label x={1350} y={130} anchor="middle" kind="strong">
          {t.mini}
        </Label>
        <Label x={1290} y={646} anchor="middle" kind="strong">
          {t.ticket}
        </Label>
        <Label x={1350} y={930} anchor="middle" kind="strong">
          {t.wallet}
        </Label>
        <Label x={1440} y={740} kind="dim">
          {t.pay}
        </Label>
      </Step>
      <Step n={5}>
        {/* 傾斜軌道與四角星 */}
        <g transform={`rotate(-18 ${CX} 600)`}>
          <g className="bp-flow">
            <ellipse className="bp-sub" cx={CX} cy="600" rx="260" ry="80" />
          </g>
        </g>
        <path className="bp-hot" d={star(CX + 232, 520, 22)} />
        <path className="bp-main" d={star(CX - 236, 690, 14)} />
        {[0, 1, 2].map((i) => (
          <g key={i} className="bp-blink" style={{ ['--i' as string]: i }}>
            <Flow d={`M370 ${295 + i * 200}C480 ${295 + i * 200} 520 ${360 + i * 90} ${CX - 190} ${380 + i * 90}`} />
          </g>
        ))}
        <g className="bp-blink" style={{ ['--i' as string]: 3 }}>
          <Flow d={`M${CX + 190} 420C1060 400 1100 330 1200 320`} />
        </g>
        <g className="bp-blink" style={{ ['--i' as string]: 4 }}>
          <Flow d="M1350 480v100" />
        </g>
        <g className="bp-blink" style={{ ['--i' as string]: 5 }}>
          <Flow d="M1350 692v88" tone="hot" />
        </g>
        <Node x={CX - 190} y={380} />
        <Node x={CX - 190} y={470} />
        <Node x={CX - 190} y={560} />
        <Node x={CX + 190} y={420} pulse />
      </Step>
    </Blueprint>
  )
}
