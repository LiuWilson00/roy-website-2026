/** 漫話日記：手寫日記 → AI → 四格漫畫分鏡；下面一排同學的頭像 */
import { Flow, Node, Step, chamfer, rounded } from '../kit'
import { cube, scribble, type Art } from './parts'

/** 簡筆人物：頭的中心 x, y */
const figure = (x: number, y: number) => `M${x} ${y + 5}v14M${x - 7} ${y + 11}h14M${x} ${y + 19}l-5 8M${x} ${y + 19}l5 8`

const Mangachat: Art = () => (
  <>
    <Step n={2}>
      <path className="bp-sub" d={chamfer(18, 20, 82, 112, 8)} />
      <path className="bp-main" d={cube(138, 76, 15)} />
      <path className="bp-main" d="M178 20h128v112h-128zM178 75h128M240 20v55M246 75v57" />
    </Step>
    <Step n={3}>
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} className="bp-sub" cx="18" cy={34 + i * 21} r="3" />
      ))}
      <path className="bp-sub" d={`${scribble(30, 40, 6)}${scribble(30, 56, 5)}${scribble(30, 72, 6)}${scribble(30, 88, 4)}${scribble(30, 104, 6)}${scribble(30, 120, 3)}`} />
      <circle className="bp-sub" cx="198" cy="40" r="5" />
      <path className="bp-sub" d={figure(198, 40)} />
      <path className="bp-sub" d={`${rounded(210, 26, 24, 14, 6)}M214 40l-4 5`} />
      <circle className="bp-sub" cx="262" cy="42" r="5" />
      <circle className="bp-sub" cx="286" cy="42" r="5" />
      <path className="bp-sub" d={`${figure(262, 42)}${figure(286, 42)}`} />
      <circle className="bp-main" cx="212" cy="94" r="5" />
      <path className="bp-main" d={figure(212, 94)} />
      <path className="bp-dim" d="M190 88l-6 -4M190 98h-7M232 86l6 -5M234 98h7M228 110l6 4" />
      <circle className="bp-sub" cx="288" cy="92" r="9" />
      <path className="bp-sub" d="M288 78v-3M302 92h3M298 82l2 -2M252 124c10 -12 22 -12 30 0M274 124c8 -8 18 -8 26 0" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} className={i === 2 ? 'bp-main' : 'bp-sub'} cx={70 + i * 36} cy="166" r="9" />
      ))}
      <path className="bp-sub" d="M79 166h18M115 166h18M151 166h18M187 166h18M223 166h18" />
    </Step>
    <Step n={5}>
      <Flow d="M100 76h22" />
      <Flow d="M154 76h24" />
      <Flow d="M212 132C200 146 160 146 148 157" tone="sub" />
      <Node x={138} y={62} r={3} pulse />
    </Step>
  </>
)

export default Mangachat
