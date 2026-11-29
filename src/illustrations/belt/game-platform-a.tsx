/**
 * 線上遊戲平台 A（匿名）：抽象的大廳格 → 其中一格放大成 canvas 視窗（粒子與幾何）→ WebSocket 心跳線連到伺服器。
 * 只有幾何圖形，不出現品牌、遊戲名稱或任何下注元素。
 */
import { Flow, Label, Node, Step, chamfer } from '../kit'
import { cube, MiniDim, type Art } from './parts'

const DOTS: [number, number, number][] = [
  [186, 50, 2],
  [204, 84, 1.5],
  [222, 44, 1.5],
  [286, 52, 2],
  [296, 88, 1.5],
  [270, 100, 2],
  [190, 100, 1.5],
  [258, 40, 1.5],
]

const GamePlatformA: Art = () => (
  <>
    <Step n={2}>
      <path className="bp-sub" d={chamfer(12, 14, 124, 108, 8)} />
      <path className="bp-main" d={`${chamfer(170, 14, 138, 100, 8)}M170 30h138`} />
    </Step>
    <Step n={3}>
      {[0, 1].map((r) =>
        [0, 1, 2].map((c) => (
          <path key={`${r}${c}`} className={r === 0 && c === 2 ? 'bp-main' : 'bp-sub'} d={chamfer(21 + c * 37, 24 + r * 46, 31, 40, 5)} />
        )),
      )}
      <path className="bp-sub" d="M36.5 35l9 16h-18zM64 36h18v18h-18zM27 88h10v10h-10zM35 82h10v10h-10zM118 82l10 10l-10 10l-10 -10z" />
      <circle className="bp-sub" cx="73" cy="91" r="9" />
      <circle className="bp-main" cx="110.5" cy="44" r="8" />
      <path className="bp-sub" d="M178 22h8M192 22h8" />
      <g className="bp-spin">
        <path className="bp-main" d="M240 48l21 12v24l-21 12l-21 -12v-24z" />
      </g>
      <path className="bp-sub" d="M240 60l10 18h-20z" />
      {DOTS.map(([x, y, r]) => (
        <circle key={`${x}${y}`} className="bp-sub" cx={x} cy={y} r={r} />
      ))}
      <path className="bp-main" d={cube(292, 160, 12)} />
    </Step>
    <Step n={4}>
      <MiniDim x1={170} x2={308} y={128} label="FPS" below />
      <Label x={14} y={148} kind="small">
        WS
      </Label>
      <path className="bp-dim" d="M112 176v8M212 176v8M112 180h100" />
      <Label x={162} y={194} anchor="middle" kind="dim">
        LATENCY
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M126 44h44" />
      <path className="bp-main" d="M14 160h46l5 -13l8 26l5 -13h52l5 -13l8 26l5 -13h52l5 -13l8 26l5 -13h20" />
      <Node x={281} y={160} r={2} pulse />
    </Step>
  </>
)

export default GamePlatformA
