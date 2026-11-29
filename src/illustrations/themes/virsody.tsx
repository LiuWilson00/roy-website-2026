/**
 * Virsody 主題插圖：等角的展間——兩面牆上掛著畫框（圖片、影片、3D 模型），地上是掃描點與觀眾動線；
 * 右邊三層疊起來：實景掃描 → three.js 展品層 → 展間 UI。
 */
import { Blueprint, Flow, IsoBox, Label, Leader, Node, Step, iso, type IllustrationProps } from '../kit'

const T = {
  zh: {
    room: '展間',
    frames: ['圖片', '影片', '3D 模型'],
    path: '觀眾動線',
    sweep: '掃描點',
    browser: '瀏覽器直接開啟・免安裝',
    layers: ['實景掃描', '展品層', '展間 UI'],
    layerSub: ['Matterport SDK', 'three.js', 'React・多語'],
  },
  en: {
    room: 'Showroom',
    frames: ['Image', 'Video', '3D model'],
    path: 'Visitor path',
    sweep: 'Scan point',
    browser: 'Opens in the browser · no install',
    layers: ['Scanned space', 'Exhibit layer', 'Showroom UI'],
    layerSub: ['Matterport SDK', 'three.js', 'React · i18n'],
  },
}

const OX = 600
const OY = 850
const SIZE = 420
const WALL = 250
const p = (a: number, b: number, z = 0) => iso(OX, OY, a, b, z)
const pt = (a: number, b: number, z = 0) => p(a, b, z).map((v) => v.toFixed(1)).join(' ')
const quad = (list: [number, number, number][]) => `M${list.map(([a, b, z]) => pt(a, b, z)).join('L')}Z`
/** 左後牆（b = SIZE）上的框 */
const onLeft = (a1: number, a2: number, z1: number, z2: number) =>
  quad([
    [a1, SIZE, z1],
    [a2, SIZE, z1],
    [a2, SIZE, z2],
    [a1, SIZE, z2],
  ])
/** 右後牆（a = SIZE）上的框 */
const onRight = (b1: number, b2: number, z1: number, z2: number) =>
  quad([
    [SIZE, b1, z1],
    [SIZE, b2, z1],
    [SIZE, b2, z2],
    [SIZE, b1, z2],
  ])

const SWEEPS: [number, number][] = [
  [90, 90],
  [250, 120],
  [300, 290],
  [130, 300],
]
const LAYER_Y = [800, 590, 380]

export default function VirsodyTheme(props: IllustrationProps) {
  const t = T[props.lang]
  const grid = [84, 168, 252, 336]
  const sweepPath = `M${SWEEPS.map(([a, b]) => pt(a, b)).join('L')}`
  return (
    <Blueprint {...props}>
      <Step n={2}>
        {/* 地板與兩面牆 */}
        <path className="bp-main" d={quad([[0, 0, 0], [SIZE, 0, 0], [SIZE, SIZE, 0], [0, SIZE, 0]])} />
        <path className="bp-main" d={`M${pt(SIZE, 0)}L${pt(SIZE, 0, WALL)}L${pt(SIZE, SIZE, WALL)}L${pt(0, SIZE, WALL)}L${pt(0, SIZE)}M${pt(SIZE, SIZE)}L${pt(SIZE, SIZE, WALL)}`} />
        <path className="bp-fill" d={quad([[0, 0, 0], [SIZE, 0, 0], [SIZE, SIZE, 0], [0, SIZE, 0]])} />
        {/* 三層 */}
        {LAYER_Y.map((y, i) => (
          <IsoBox key={y} x={1200} y={y} w={190} d={190} h={16} fill={i === 1} tone={i === 0 ? 'sub' : 'main'} />
        ))}
      </Step>
      <Step n={3}>
        {/* 地板格線 */}
        <path className="bp-sub" d={grid.map((g) => `M${pt(g, 0)}L${pt(g, SIZE)}M${pt(0, g)}L${pt(SIZE, g)}`).join('')} />
        {/* 畫框：左牆兩張（圖片、影片），右牆一張大的 */}
        <path className="bp-main" d={onLeft(50, 160, 90, 200)} />
        <path className="bp-sub" d={onLeft(64, 146, 104, 186)} />
        <path className="bp-main" d={onLeft(230, 370, 80, 190)} />
        <path className="bp-main" d={`M${pt(282, SIZE, 112)}L${pt(282, SIZE, 158)}L${pt(322, SIZE, 135)}Z`} />
        <path className="bp-main" d={onRight(70, 200, 70, 210)} />
        <path className="bp-sub" d={onRight(86, 184, 86, 194)} />
        <path className="bp-sub" d={onRight(260, 350, 100, 190)} />
        {/* 展台上的 3D 模型 */}
        <IsoBox x={p(300, 70)[0]} y={p(300, 70)[1]} w={56} d={56} h={50} tone="sub" />
        <IsoBox x={p(310, 80, 50)[0]} y={p(310, 80, 50)[1]} w={36} d={36} h={36} />
        {/* 掃描點 */}
        {SWEEPS.map(([a, b]) => (
          <ellipse key={`${a}-${b}`} className="bp-dim" cx={p(a, b)[0]} cy={p(a, b)[1]} rx="26" ry="13" />
        ))}
        {/* 軌道燈 */}
        <path className="bp-sub" d={`M${pt(60, SIZE, WALL - 18)}L${pt(380, SIZE, WALL - 18)}M${pt(SIZE, 60, WALL - 18)}L${pt(SIZE, 380, WALL - 18)}`} />
      </Step>
      <Step n={4}>
        <Label x={OX} y={110} anchor="middle" kind="strong">
          {t.room}
        </Label>
        <Leader x={p(105, SIZE, 200)[0]} y={p(105, SIZE, 200)[1]} tx={150} ty={300} label={t.frames[0]} anchor="end" />
        <Leader x={p(300, SIZE, 190)[0]} y={p(300, SIZE, 190)[1]} tx={300} ty={180} label={t.frames[1]} anchor="end" />
        <Leader x={p(328, 98, 86)[0]} y={p(328, 98, 86)[1]} tx={900} ty={780} label={t.frames[2]} />
        <Leader x={p(90, 90)[0] - 26} y={p(90, 90)[1]} tx={300} ty={880} label={t.sweep} tone="sub" anchor="end" />
        <Label x={OX} y={940} anchor="middle" kind="hot">
          {t.path}
        </Label>
        <Label x={80} y={960} kind="small">
          {t.browser}
        </Label>
        {t.layers.map((l, i) => (
          <g key={l}>
            <Label x={1378} y={LAYER_Y[i] - 100} kind="strong">
              {l}
            </Label>
            <Label x={1378} y={LAYER_Y[i] - 70} kind="small">
              {t.layerSub[i]}
            </Label>
          </g>
        ))}
      </Step>
      <Step n={5}>
        <Flow d={sweepPath} tone="hot" />
        <Flow d="M1200 574V430" />
        <Flow d="M1200 364V220" />
        <Flow d={`M${pt(SIZE, 120, 120)}C980 420 1000 470 1040 495`} />
        <Node x={p(300, 290)[0]} y={p(300, 290)[1]} tone="hot" pulse />
        <Node x={1200} y={220} pulse />
      </Step>
    </Blueprint>
  )
}
