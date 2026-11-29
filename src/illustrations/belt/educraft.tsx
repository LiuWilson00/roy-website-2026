/** 數位教科書編輯平台：被版型虛線切開的課本頁，上面有文字、月相、圖片框，一個物件被選取 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { Dash, lines, mountain, tr, type Art } from './parts'

const Educraft: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-sub" d={rounded(12, 20, 22, 130, 6)} />
      <path className="bp-main" d={chamfer(48, 20, 200, 130, 8)} />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} className={i === 0 ? 'bp-main' : 'bp-sub'} d={chamfer(48 + i * 42, 162, 34, 24, 3)} />
      ))}
    </Step>
    <Step n={3}>
      <path className="bp-sub" d="M18 30h10v10h-10zM23 52l6 10h-12zM18 96h10M18 102h10M18 124l10 10M28 124l-10 10" />
      <circle className="bp-sub" cx="23" cy="78" r="5" />
      <Dash d="M148 20v130M48 84h100" tone="grey" />
      <path className="bp-sub" d={lines(60, 30, [[6, 72], [18, 50], [30, 62], [42, 40]])} />
      {[0, 1, 2].map((i) => (
        <circle key={i} className="bp-sub" cx={70 + i * 28} cy="116" r="10" />
      ))}
      <path className="bp-fill" d="M70 106a10 10 0 0 1 0 20zM98 106a10 10 0 0 1 0 20a16 10 0 0 0 0 -20z" />
      <path className="bp-sub" d={chamfer(160, 30, 76, 46, 4)} />
      <path className="bp-sub" d={mountain(166, 70, 64, 34)} />
      <circle className="bp-main" cx="198" cy="114" r="13" />
      <path className="bp-main" d="M194 107v14l11 -7z" />
    </Step>
    <Step n={4}>
      <path className="bp-hot" d="M178 94h40v40h-40z" />
      <path className="bp-hot" d="M175 91h6v6h-6zM215 91h6v6h-6zM175 131h6v6h-6zM215 131h6v6h-6z" />
      <Label x={225} y={134} kind="dim">
        48×48
      </Label>
      <path className="bp-sub" d={rounded(258, 104, 50, 18, 9)} />
      <path className="bp-sub" d="M268 113h6M280 113h6M292 113h6M218 113h40" />
      <Label x={282} y={62} anchor="middle" kind="small">
        {tr(lang, '自動儲存', 'AUTOSAVE')}
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M248 40h26" />
      <Node x={282} y={40} r={6} pulse />
    </Step>
  </>
)

export default Educraft
