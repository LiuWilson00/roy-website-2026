/** Authme Web SDK：手機裡的證件被四個角標框住、掃描線橫過；人臉＋活體導引框；下方是 Camera → WASM 的管線 */
import { Flow, Label, Step, rounded } from '../kit'
import { check, cube, Dash, lines, tr, type Art } from './parts'

const STAGES = ['CAM', 'WebGL', 'WORKER', 'WASM']

const Authme: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-sub" d={rounded(20, 10, 86, 126, 11)} />
      <path className="bp-sub" d={rounded(32, 48, 62, 40, 4)} />
      <ellipse className="bp-sub" cx="190" cy="66" rx="20" ry="26" />
      <path className="bp-sub" d="M152 128c4 -22 20 -30 38 -30s34 8 38 30" />
      {STAGES.map((s, i) => (
        <path key={s} className="bp-main" d={cube(40 + i * 60, 166, 11)} />
      ))}
    </Step>
    <Step n={3}>
      <path className="bp-sub" d={`M38 54h18v22h-18z${lines(62, 54, [[4, 26], [12, 18], [20, 22]])}M50 22h26`} />
      <path className="bp-main" d="M26 52v-10h10M90 42h10v10M100 84v10h-10M36 94h-10v-10" />
      <ellipse className="bp-main" cx="190" cy="66" rx="34" ry="42" strokeDasharray="5 5" />
      <Dash d="M182 62h4M194 62h4M184 78c4 3 8 3 12 0" />
      <path className="bp-dim" d="M232 40h10M232 66h14M232 92h10" />
    </Step>
    <Step n={4}>
      <Label x={250} y={69} kind="dim">
        {tr(lang, '活體偵測', 'LIVENESS')}
      </Label>
      {STAGES.map((s, i) => (
        <Label key={s} x={40 + i * 60} y={196} anchor="middle" kind="small">
          {s}
        </Label>
      ))}
      <circle className="bp-dim" cx="284" cy="166" r="11" />
      <path className="bp-dim" d={check(283, 167, 4)} />
    </Step>
    <Step n={5}>
      <g className="bp-scan" style={{ ['--bp-scan' as string]: '36px' }}>
        <path className="bp-hot" d="M28 50h70" />
      </g>
      <Flow d="M54 166h32" />
      <Flow d="M114 166h32" />
      <Flow d="M174 166h32" />
      <Flow d="M234 166h36" tone="dim" />
      <Flow d="M40 136v16" tone="sub" />
    </Step>
  </>
)

export default Authme
