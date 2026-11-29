/** 田尾公路花園：三題對話 → 標籤 → 計分 → 三盆植物裡圈出推薦的那盆；底下是公路 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { lines, tr, type Art } from './parts'

const Tianwei: Art = ({ lang }) => (
  <>
    <Step n={2}>
      {[0, 1, 2].map((i) => (
        <path key={i} className="bp-sub" d={rounded(12, 16 + i * 44, 84, 26, 11)} />
      ))}
      <path className="bp-sub" d="M196 150h20l-3 16h-14zM280 150h20l-3 16h-14z" />
      <path className="bp-main" d="M238 150h20l-3 16h-14z" />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d={lines(24, 16, [[10, 52], [18, 34], [54, 46], [62, 56], [98, 58], [106, 30]])} />
      {[0, 1, 2].map((i) => (
        <path key={i} className="bp-dim" d={chamfer(108, 21 + i * 44, 32, 16, 4)} />
      ))}
      <path className="bp-dim" d="M116 29h16M116 73h12M116 117h16" />
      <path className="bp-sub" d="M206 150v-24M206 138c-10 -2 -13 -9 -13 -15c8 0 13 6 13 15M206 132c9 -2 13 -9 13 -16c-8 0 -13 7 -13 16" />
      <path className="bp-main" d="M248 150v-28M248 140c-8 0 -12 -4 -13 -10c7 0 12 3 13 10" />
      <circle className="bp-main" cx="248" cy="114" r="4" />
      <path className="bp-main" d="M248 110a5 5 0 1 1 4 -2M252 114a5 5 0 1 1 -2 5M248 118a5 5 0 1 1 -4 -2M244 114a5 5 0 1 1 2 -5" />
      <path className="bp-sub" d="M284 150v-22a6 6 0 0 1 12 0v22M296 140h3a4 4 0 0 0 4 -4v-6M284 142h-3a4 4 0 0 1 -4 -4v-4" />
      <path className="bp-grey" d="M194 176h24M236 176h24M278 176h24" />
      <path className="bp-sub" d="M194 176h14M278 176h9" />
      <path className="bp-main" d="M236 176h22" />
      <path className="bp-grey" d="M12 188C70 172 120 198 180 190M12 196C70 180 120 206 180 198" />
    </Step>
    <Step n={4}>
      <circle className="bp-hot" cx="248" cy="130" r="32" />
      <Label x={248} y={92} anchor="middle" kind="hot">
        {tr(lang, '推薦', 'PICK')}
      </Label>
      <Label x={176} y={76} anchor="middle" kind="small">
        {tr(lang, '計分', 'SCORE')}
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M96 29h12" tone="sub" />
      <Flow d="M96 73h12" tone="sub" />
      <Flow d="M96 117h12" tone="sub" />
      <Flow d="M140 29C162 29 158 90 170 90" />
      <Flow d="M140 73C158 73 160 90 170 90" />
      <Flow d="M140 117C162 117 158 90 170 90" />
      <Flow d="M182 90C200 90 204 104 220 114" />
      <Node x={176} y={90} r={6} pulse />
    </Step>
  </>
)

export default Tianwei
