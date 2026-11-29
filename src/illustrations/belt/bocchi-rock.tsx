/** 用講的做歌：麥克風 → 語音助理 → 三個背景任務；下方是「段落 × 音軌」編曲板，主唱軌有一面走音旗 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { cube, tr, type Art } from './parts'

const TASKS = ['KEY', 'BEAT', 'MIX']
const WAVE = [6, 10, 4, 12, 8, 3, 9, 13, 5, 8, 11, 4, 7, 12, 6, 9, 3, 10]

const BocchiRock: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-main" d={chamfer(70, 70, 238, 116, 8)} />
      <path className="bp-sub" d="M112 70v116M210 70v116M70 99h238M70 128h238M70 157h238" />
      <path className="bp-sub" d={rounded(22, 14, 12, 22, 6)} />
      <path className="bp-sub" d="M17 30a11 11 0 0 0 22 0M28 41v9M22 50h12" />
      {TASKS.map((t, i) => (
        <path key={t} className="bp-main" d={cube(176 + i * 52, 28, 11)} />
      ))}
    </Step>
    <Step n={3}>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path className="bp-sub" d={`M78 ${84.5 + i * 29}h20`} />
          <circle className={i === 3 ? 'bp-main' : 'bp-sub'} cx={84 + ((i * 5) % 12)} cy={84.5 + i * 29} r="3" />
          <path className="bp-grey" d={`M102 ${80 + i * 29}h5v5h-5z`} />
        </g>
      ))}
      <path className="bp-sub" d="M120 80v9M132 80v9M144 80v9M156 80v9M168 80v9M180 80v9M192 80v9M218 80v9M224 80v9M242 80v9M248 80v9M266 80v9M272 80v9M290 80v9" />
      <path className="bp-sub" d={`${chamfer(118, 106, 84, 15, 4)}${chamfer(216, 106, 40, 15, 4)}${chamfer(260, 106, 40, 15, 4)}`} />
      <path className="bp-sub" d="M118 146h20v-6h22v10h20v-8h20M216 142h28v8h28v-10h28" />
      <path className="bp-main" d={WAVE.map((h, i) => `M${120 + i * 10} ${171.5 - h}v${h * 2}`).join('')} />
      <path className="bp-sub" d="M14 100h44M14 108h36M14 140h44M14 148h30" />
    </Step>
    <Step n={4}>
      <Label x={14} y={90} kind="dim">
        C · G
      </Label>
      <Label x={14} y={130} kind="dim">
        Am · F
      </Label>
      <Label x={161} y={66} anchor="middle" kind="small">
        {tr(lang, '主歌', 'VERSE')}
      </Label>
      <Label x={259} y={66} anchor="middle" kind="small">
        {tr(lang, '副歌', 'CHORUS')}
      </Label>
      {TASKS.map((t, i) => (
        <Label key={t} x={176 + i * 52} y={54} anchor="middle" kind="small">
          {t}
        </Label>
      ))}
      <Label x={14} y={182} kind="dim">
        BPM 92
      </Label>
      <path className="bp-hot" d="M250 180v-34h14l-4 5l4 5h-14" />
    </Step>
    <Step n={5}>
      <Flow d="M44 28h40" tone="sub" />
      <Flow d="M104 28h58" />
      <path className="bp-sub" d="M190 28h24M242 28h24" />
      <Node x={94} y={28} r={7} pulse />
      <Node x={250} y={171.5} r={3} tone="hot" pulse />
    </Step>
  </>
)

export default BocchiRock
