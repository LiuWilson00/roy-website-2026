/**
 * 即時互動遊戲站（匿名）：手機裡的平台大廳，三個入口各連到一個獨立的遊戲服務，三個服務共用同一個帳號節點。
 * 只有幾何圖形，不出現品牌或任何下注元素。
 */
import { Flow, Label, Node, Step, chamfer, rounded } from '../kit'
import { cube, tr, type Art } from './parts'

const GameCenter: Art = ({ lang }) => (
  <>
    <Step n={2}>
      <path className="bp-main" d={rounded(24, 10, 104, 180, 13)} />
      <path className="bp-sub" d={rounded(38, 26, 76, 20, 10)} />
      {[0, 1, 2].map((i) => (
        <path key={i} className="bp-main" d={cube(214, 40 + i * 60, 15)} />
      ))}
    </Step>
    <Step n={3}>
      <circle className="bp-dim" cx="50" cy="36" r="5" />
      <path className="bp-sub" d="M62 36h30M100 33v6M97 36h6" />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => (
          <path key={`${r}${c}`} className={c === 1 ? 'bp-main' : 'bp-sub'} d={chamfer(38 + c * 40, 58 + r * 42, 36, 36, 6)} />
        )),
      )}
      <path className="bp-sub" d="M56 67l9 16h-18zM48 110h16v16h-16zM56 150l9 9l-9 9l-9 -9z" />
      <circle className="bp-sub" cx="96" cy="76" r="8" />
      <path className="bp-sub" d="M88 126l8 -14l8 14zM89 156h14M89 162h14M89 168h14" />
      <path className="bp-sub" d="M228 44L278 92M229 100h41M228 156L278 108" />
    </Step>
    <Step n={4}>
      <Label x={284} y={128} anchor="middle" kind="small">
        {tr(lang, '帳號', 'ACCOUNT')}
      </Label>
      <Label x={214} y={196} anchor="middle" kind="small">
        {tr(lang, '獨立服務 × 3', '3 SERVICES')}
      </Label>
    </Step>
    <Step n={5}>
      <Flow d="M114 76C160 76 160 40 200 40" />
      <Flow d="M114 118C160 118 160 100 200 100" />
      <Flow d="M114 160h86" />
      <Node x={284} y={100} r={9} tone="dim" pulse />
    </Step>
  </>
)

export default GameCenter
