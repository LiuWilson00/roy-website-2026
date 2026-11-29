/**
 * 全社區 主題插圖：聚落。等角的社區樓棟＋管理櫃台＋公設，前方一支住戶 App 手機，
 * 之間的虛線是訊息流：到件通知、公告推播、繳費回報、對講。
 */
import { Blueprint, Flow, IsoBox, Label, Node, Step, iso, rounded, type IllustrationProps } from '../kit'

const T = {
  zh: { app: '住戶 App', parcel: '包裹到件', notice: '公告推播', bill: '繳費回報', intercom: '對講', desk: '管理櫃台', gym: '公設', tabs: ['首頁', '包裹', '繳費', '公告'] },
  en: { app: 'Resident app', parcel: 'Parcel arrived', notice: 'Announcements', bill: 'Payment report', intercom: 'Intercom', desk: 'Front desk', gym: 'Amenities', tabs: ['Home', 'Parcels', 'Bills', 'News'] },
}

/** 樓棟右側面上的窗格：每層 cols 格 */
function Windows({ x, y, w, floors, cols, h, lit }: { x: number; y: number; w: number; floors: number; cols: number; h: number; lit: number[] }) {
  const cells = []
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      const a0 = ((c + 0.2) / cols) * w
      const a1 = ((c + 0.8) / cols) * w
      const z0 = ((f + 0.25) / floors) * h
      const z1 = ((f + 0.75) / floors) * h
      const p = [iso(x, y, a0, 0, z0), iso(x, y, a1, 0, z0), iso(x, y, a1, 0, z1), iso(x, y, a0, 0, z1)]
      const pts = p.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ')
      const on = lit.includes(f * cols + c)
      cells.push(
        <g key={`${f}-${c}`}>
          {on && (
            <g className="bp-blink" style={{ ['--i' as string]: (f + c) % 5 }}>
              <polygon className="bp-fill bp-fill--strong" points={pts} />
            </g>
          )}
          <polygon className={on ? 'bp-main' : 'bp-sub'} points={pts} />
        </g>,
      )
    }
  }
  return <>{cells}</>
}

const PX = 1140
const PY = 170

export default function CegCommunityTheme(props: IllustrationProps) {
  const t = T[props.lang]
  return (
    <Blueprint {...props}>
      <Step n={2}>
        <IsoBox x={330} y={720} w={220} d={160} h={420} />
        <IsoBox x={640} y={640} w={200} d={160} h={300} />
        <IsoBox x={500} y={860} w={160} d={110} h={70} fill label={t.desk} />
        <IsoBox x={820} y={800} w={130} d={110} h={70} label={t.gym} />
        {/* 手機 */}
        <path className="bp-main" d={rounded(PX, PY, 330, 680, 40)} />
        <path className="bp-sub" d={`M${PX + 120} ${PY + 24}h90`} />
      </Step>
      <Step n={3}>
        <Windows x={330} y={720} w={220} floors={6} cols={3} h={420} lit={[1, 5, 6, 10, 14, 15]} />
        <Windows x={640} y={640} w={200} floors={4} cols={3} h={300} lit={[0, 4, 8, 9]} />
        {/* 啞鈴 */}
        <path className="bp-sub" d="M850 716h50M844 704v24M906 704v24" />
        {/* 手機畫面：卡片與底部分頁 */}
        <path className="bp-sub" d={rounded(PX + 28, PY + 80, 274, 110, 14)} />
        <path className="bp-main" d={rounded(PX + 28, PY + 214, 274, 90, 14)} />
        <path className="bp-sub" d={rounded(PX + 28, PY + 328, 274, 90, 14)} />
        <path className="bp-sub" d={rounded(PX + 28, PY + 442, 274, 90, 14)} />
        <path className="bp-sub" d={`M${PX} ${PY + 590}h330`} />
        {/* 包裹箱圖示 */}
        <path className="bp-main" d={`M${PX + 52} ${PY + 240}h40v38h-40zM${PX + 52} ${PY + 254}h40M${PX + 72} ${PY + 240}v14`} />
        {/* 公告板、信用卡圖示 */}
        <path className="bp-sub" d={`M${PX + 52} ${PY + 352}h40v30h-40zM${PX + 60} ${PY + 364}h24M${PX + 52} ${PY + 468}h44v28h-44zM${PX + 52} ${PY + 478}h44`} />
      </Step>
      <Step n={4}>
        <Label x={PX + 165} y={PY - 24} anchor="middle" kind="strong">
          {t.app}
        </Label>
        <Label x={PX + 110} y={PY + 266}>
          {t.parcel}
        </Label>
        <Label x={PX + 110} y={PY + 376}>
          {t.notice}
        </Label>
        <Label x={PX + 110} y={PY + 492}>
          {t.bill}
        </Label>
        {t.tabs.map((tab, i) => (
          <Label key={tab} x={PX + 45 + i * 80} y={PY + 640} anchor="middle" kind="small">
            {tab}
          </Label>
        ))}
        <Label x={PX + 70} y={PY + 130} kind="small">
          {`// ${t.intercom}`}
        </Label>
        <Label x={PX + 70} y={PY + 164} kind="dim">
          A-12F
        </Label>
      </Step>
      <Step n={5}>
        <Flow d={`M620 800C800 800 960 560 ${PX + 28} ${PY + 259}`} />
        <Flow d={`M520 320C700 240 940 420 ${PX + 28} ${PY + 373}`} tone="sub" />
        <Flow d={`M${PX + 28} ${PY + 487}C980 720 900 560 800 470`} reverse tone="sub" />
        <Flow d={`M${PX + 28} ${PY + 135}C980 160 760 200 560 250`} tone="hot" />
        <Node x={620} y={800} pulse />
        <Node x={520} y={320} tone="sub" />
        <Node x={560} y={250} tone="hot" pulse />
      </Step>
    </Blueprint>
  )
}
