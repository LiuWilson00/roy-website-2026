/** Gummy B 線上試聽會：復古桌面——選單列、資料夾、交疊的圖片檢視器與音樂播放器、拖曳中的游標 */
import { Flow, Node, Step, chamfer, rounded } from '../kit'
import { mountain, type Art } from './parts'

const WAVE = [5, 9, 14, 7, 11, 16, 8, 4, 10, 13, 6, 9, 15, 7, 5, 11, 8]
const stripes = (x: number, y: number, w: number) => `M${x} ${y}h${w}M${x} ${y + 3}h${w}M${x} ${y + 6}h${w}`
const folder = (x: number, y: number) => `M${x - 12} ${y - 8}h9l3 4h12v16h-24z`

const Better2025: Art = () => (
  <>
    <Step n={2}>
      <path className="bp-sub" d={chamfer(12, 12, 296, 176, 8)} />
      <path className="bp-sub" d="M12 28h296" />
      <path className="bp-sub" d="M100 136H40V44h130v40M40 58h130" />
      <path className="bp-main" d={`${rounded(100, 84, 150, 92, 4)}M100 98h150`} />
    </Step>
    <Step n={3}>
      <path className="bp-sub" d="M22 20h10M40 20h16M64 20h16M276 20h22" />
      <path className="bp-sub" d={`${folder(282, 52)}${folder(282, 92)}${folder(282, 132)}`} />
      <path className="bp-grey" d="M272 68h20M272 108h20M272 148h20" />
      <path className="bp-sub" d={`M44 48h6v6h-6z${stripes(56, 48, 106)}`} />
      <path className="bp-main" d={`M104 88h6v6h-6z${stripes(116, 88, 126)}`} />
      <path className="bp-sub" d={mountain(48, 126, 46, 44)} />
      <circle className="bp-sub" cx="82" cy="76" r="6" />
      <path className="bp-main" d={WAVE.map((h, i) => `M${150 + i * 5.5} ${128 - h}v${h * 2}`).join('')} />
      <circle className="bp-main" cx="124" cy="128" r="12" />
      <path className="bp-main" d="M120 121v14l11 -7z" />
      <path className="bp-sub" d="M112 160h126" />
      <path className="bp-main" d="M112 160h48" />
      <circle className="bp-main" cx="160" cy="160" r="3" />
    </Step>
    <Step n={5}>
      <path className="bp-hot" d="M232 90v17l4 -4l4 8l3 -1l-4 -8h6z" />
      <Flow d="M228 78l-14 -12" tone="hot" />
      <Node x={160} y={160} r={3} pulse />
    </Step>
  </>
)

export default Better2025
