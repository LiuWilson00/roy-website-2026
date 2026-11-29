/**
 * 共用管理後台框架（匿名）：選單樹＋查詢列＋資料表的骨架；「＋」拉出模組樣板的爆炸圖（表單、表格、權限三片）。
 * 欄位只用佔位線，不出現任何業務字樣。
 */
import { Flow, Label, Node, Step, chamfer } from '../kit'
import { Dash, plane, tr, type Art } from './parts'

const ROWS = [72, 90, 108, 126, 144, 162]
const LAYERS: [string, string][] = [
  ['表單', 'FORM'],
  ['表格', 'TABLE'],
  ['權限', 'ACL'],
]

const AdminConsole: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-sub" d={chamfer(12, 14, 200, 172, 8)} />
      <path className="bp-sub" d="M62 14v172M62 54h150" />
      {[0, 1, 2].map((i) => (
        <path key={i} className={i === 0 ? 'bp-main' : 'bp-sub'} d={plane(268, 52 + i * 48, 34)} />
      ))}
    </Step>
    <Step n={3}>
      <path className="bp-sub" d="M20 34h30M26 48h24M26 60h24M20 80h30M26 94h24M20 114h30M20 134h30" />
      <path className="bp-grey" d="M52 32l3 2l-3 2M52 78l3 2l-3 2M53 112l2 3l2 -3M53 132l2 3l2 -3" />
      <path className="bp-sub" d="M70 26h34v14h-34zM110 26h34v14h-34zM150 26h22v14h-22z" />
      {ROWS.map((y, i) => (
        <g key={y}>
          <path className="bp-sub" d={`M70 ${y - 8}h10M90 ${y - 8}h${30 + ((i * 7) % 16)}`} />
          <circle className={i % 3 === 1 ? 'bp-dim' : 'bp-main'} cx="150" cy={y - 8} r="2.5" />
          <path className="bp-main" d={`M170 ${y - 8}h14M190 ${y - 8}h10`} />
          <path className="bp-grey" d={`M70 ${y}h134`} />
        </g>
      ))}
      <path className="bp-main" d="M254 49l14 -7M260 56l18 -9" />
      <path className="bp-sub" d="M251 100h34M268 91.5v17M259.5 95.800l17 8.5" />
      <circle className="bp-sub" cx="268" cy="145" r="4" />
      <path className="bp-sub" d="M268 149v7M268 153h4" />
      <Dash d="M234 52v96M302 52v96" tone="grey" />
    </Step>
    <Step n={4}>
      <path className="bp-hot" d={`${chamfer(180, 24, 24, 18, 4)}M192 28v10M187 33h10`} />
      {LAYERS.map(([zh, en], i) => (
        <Label key={en} x={298} y={77 + i * 48} anchor="end" kind="small">
          {tr(lang, zh, en)}
        </Label>
      ))}
    </Step>
    <Step n={5}>
      <Flow d="M204 33C230 26 252 26 262 38" tone="hot" />
      <Node x={192} y={33} r={2} tone="hot" pulse />
    </Step>
  </>
)

export default AdminConsole
