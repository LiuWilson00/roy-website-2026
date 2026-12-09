/**
 * Window Seat 主題插圖（MW-30）：一排靠窗的座位，每個座位上一個 agent，各做一棒；
 * 接棒線從 spec 一路傳到 review，最後通到 merge 閘門（CI ✓、QA PASS 才開）。
 */
import { Blueprint, Flow, Label, Leader, Node, Step, rounded, type IllustrationProps } from '../kit'

const T = {
  zh: { legs: ['spec', '審設計', '實作', 'QA', 'review'], gate: 'merge 閘門', ci: 'CI ✓', qa: 'QA PASS', handoff: 'handoff.md', board: '一份看板：誰在哪一棒', main: 'main 留給人' },
  en: { legs: ['spec', 'design review', 'implement', 'QA', 'review'], gate: 'merge gate', ci: 'CI ✓', qa: 'QA PASS', handoff: 'handoff.md', board: 'one board: who is on which leg', main: 'main stays with a human' },
}

const SEAT_X = [150, 390, 630, 870, 1110]
const WIN_Y = 170
const SEAT_Y = 470

/** 座椅：椅背＋椅墊，(x, y) 是椅背左上 */
const seat = (x: number, y: number) => `${rounded(x, y, 150, 190, 28)}M${x - 10} ${y + 190}h170v44a16 16 0 0 1 -16 16h-138a16 16 0 0 1 -16 -16z`

export default function WindowSeatTheme(props: IllustrationProps) {
  const t = T[props.lang]
  return (
    <Blueprint {...props}>
      <Step n={1}>
        {/* 機艙壁 */}
        <path className="bp-sub" d="M60 120h1480M60 380h1480" />
        <path className="bp-dim" d="M60 140h1480M60 360h1480" />
      </Step>
      <Step n={2}>
        {/* 窗：圓角舷窗，一格一格 */}
        {SEAT_X.map((x, i) => (
          <g key={i}>
            <path className="bp-main" d={rounded(x + 5, WIN_Y, 140, 170, 60)} />
            <path className="bp-sub" d={rounded(x + 22, WIN_Y + 18, 106, 134, 46)} />
          </g>
        ))}
        {/* 座位 */}
        {SEAT_X.map((x, i) => (
          <path key={i} className={i === 2 ? 'bp-main' : 'bp-sub'} d={seat(x, SEAT_Y)} />
        ))}
        {i2fill()}
      </Step>
      <Step n={3}>
        {/* 每個座位上的 agent：頭＋筆電 */}
        {SEAT_X.map((x, i) => (
          <g key={i}>
            <circle className="bp-main" cx={x + 75} cy={SEAT_Y + 60} r={26} />
            <path className="bp-main" d={`M${x + 30} ${SEAT_Y + 150}l20 -50h50l20 50z`} />
            <Label x={x + 75} y={SEAT_Y + 300} anchor="middle" kind={i === 2 ? 'strong' : 'small'}>
              {t.legs[i]}
            </Label>
          </g>
        ))}
      </Step>
      <Step n={4}>
        {/* 接棒線：座位之間傳 handoff.md */}
        <Flow d={`M${SEAT_X[0] + 160} ${SEAT_Y + 120}H${SEAT_X[4] - 10}`} />
        {SEAT_X.slice(0, 4).map((x, i) => (
          <Node key={i} x={x + 195} y={SEAT_Y + 120} r={7} />
        ))}
        <Leader x={SEAT_X[1] + 195} y={SEAT_Y + 120} tx={SEAT_X[1] + 160} ty={SEAT_Y + 210} label={t.handoff} tone="dim" anchor="end" />
        {/* merge 閘門 */}
        <path className="bp-main" d="M1360 420v360M1500 420v360M1350 420h160" />
        <path className="bp-hot" d="M1360 560h140M1360 640h140" />
        <Flow d={`M${SEAT_X[4] + 160} ${SEAT_Y + 120}H1350`} />
      </Step>
      <Step n={5}>
        <Label x={1430} y={400} anchor="middle" kind="strong">
          {t.gate}
        </Label>
        <Label x={1430} y={550} anchor="middle" kind="hot">
          {t.ci}
        </Label>
        <Label x={1430} y={630} anchor="middle" kind="hot">
          {t.qa}
        </Label>
        <Label x={1430} y={820} anchor="middle" kind="dim">
          {t.main}
        </Label>
        <Label x={60} y={100} kind="small">
          {t.board}
        </Label>
      </Step>
    </Blueprint>
  )

  /** 正在實作的那個座位多一層淡填，看得出「現在輪到它」 */
  function i2fill() {
    return <path className="bp-fill" d={seat(SEAT_X[2], SEAT_Y)} />
  }
}
