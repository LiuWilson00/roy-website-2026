/** 海關表單產製系統：雜亂的來源表格 → NLP → 幾張格式各不同的整齊表單；品名對到類別的那條線用洋紅 */
import { Flow, Label, Node, Step, chamfer } from '../kit'
import { cube, lines, scribble, type Art } from './parts'

const CustomsForms: Art = () => (
  <>
    <Step n={2}>
      <path className="bp-sub" d="M14 40l72 -8l8 112l-72 8z" />
      <path className="bp-main" d={cube(160, 92, 30)} />
      <path className="bp-sub" d={`${chamfer(234, 14, 62, 52, 5)}${chamfer(246, 74, 62, 52, 5)}${chamfer(230, 134, 62, 52, 5)}`} />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d={`${scribble(24, 58, 6)}${scribble(26, 76, 4)}${scribble(27, 94, 5)}${scribble(28, 112, 6)}${scribble(30, 130, 3)}`} />
      <path className="bp-grey" d="M18 66l72 -8M20 102l72 -8" />
      <circle className="bp-sub" cx="147" cy="100" r="3" />
      <circle className="bp-sub" cx="147" cy="112" r="3" />
      <circle className="bp-sub" cx="173" cy="100" r="3" />
      <circle className="bp-sub" cx="173" cy="112" r="3" />
      <circle className="bp-main" cx="160" cy="76" r="3" />
      <path className="bp-sub" d="M150 100l20 12M150 112l20 -12M149 98l9 -20M171 98l-9 -20" />
      <path className="bp-sub" d={`${lines(242, 22, [[4, 46], [14, 46], [24, 20], [34, 30]])}M270 42h18v14h-18z`} />
      <path className="bp-sub" d={`M254 84h20v14h-20zM280 84h20v14h-20z${lines(254, 100, [[8, 46], [18, 30]])}`} />
      <path className="bp-sub" d={`${lines(238, 142, [[4, 20], [14, 46], [24, 46], [34, 46]])}M264 140h20v8h-20z`} />
    </Step>
    <Step n={4}>
      <Label x={160} y={142} anchor="middle" kind="strong">
        NLP
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M92 58C112 58 118 76 132 82" tone="sub" />
      <Flow d="M94 94h38" />
      <Flow d="M96 130C114 130 120 112 132 106" tone="sub" />
      <Flow d="M188 80C208 66 214 40 234 40" tone="sub" />
      <Flow d="M190 94C212 94 226 100 246 100" tone="hot" />
      <Flow d="M188 108C206 124 210 160 230 160" tone="sub" />
      <Node x={160} y={76} r={3} pulse />
    </Step>
  </>
)

export default CustomsForms
