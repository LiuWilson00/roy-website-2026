/** key-man：訂購單 → 鑰匙確認「開跑？」→ 老式 ERP 欄位一格格填入；上方 MCP 接到 AI 助理 */
import { Flow, Label, Node, Step, chamfer } from '../kit'
import { lines, MiniDim, tr, type Art } from './parts'

const KeyMan: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-sub" d="M14 50h58l14 14v104H14zM72 50v14h14" />
      <circle className="bp-main" cx="160" cy="84" r="15" />
      <circle className="bp-main" cx="160" cy="84" r="5" />
      <path className="bp-main" d="M160 99v34M160 116h11M160 127h8" />
      <path className="bp-main" d={chamfer(230, 46, 78, 114, 6)} />
      <path className="bp-sub" d="M230 60h78" />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d="M22 80h56M22 98h56M22 116h56M22 134h56M22 152h56M40 80v72" />
      <path className="bp-dim" d={lines(26, 80, [[10, 8], [28, 8], [46, 8], [64, 8]])} />
      <path className="bp-sub" d={lines(46, 80, [[10, 26], [28, 18], [46, 24], [64, 14]])} />
      <path className="bp-sub" d="M236 53h10M238 70h62v14h-62zM238 92h62v14h-62zM238 114h62v14h-62zM238 136h62v14h-62z" />
      <path className="bp-main" d={lines(244, 77, [[0, 34], [22, 22], [44, 28]])} />
      <path className="bp-hot" d={chamfer(126, 144, 68, 30, 5)} />
      <path className="bp-sub" d="M134 160h20v8h-20z" />
      <path className="bp-hot" d="M164 160h22v8h-22z" />
    </Step>
    <Step n={4}>
      <Label x={160} y={156} anchor="middle" kind="hot">
        {tr(lang, '確認開跑？', 'RUN IT?')}
      </Label>
      <Label x={170} y={50} kind="small">
        MCP
      </Label>
      <Label x={160} y={12} anchor="middle" kind="small">
        AI
      </Label>
      <MiniDim x1={230} x2={308} y={176} label={tr(lang, '38 列 / 36 秒', '38 ROWS / 36 S')} below />
    </Step>
    <Step n={5}>
      <Flow d="M160 34v32" tone="sub" />
      <Flow d="M88 100h52" />
      <Flow d="M180 100h50" />
      <Node x={160} y={26} r={6} tone="sub" />
      <Node x={175} y={164} r={3} tone="hot" pulse />
    </Step>
  </>
)

export default KeyMan
