/**
 * CADASU v2 SaaS 主題插圖：雲端上的工程圖管線。
 * 圖紙 → 轉檔 → 偵測尺寸標註 → 向量化；尺寸框長出球標，匯入品檢表；多租戶接同一朵雲。
 */
import { Blueprint, Flow, IsoBox, Label, Step, chamfer, cloud, type IllustrationProps } from '../kit'

const T = {
  zh: {
    stages: ['轉檔', '偵測標註', '向量化'],
    stageSub: ['PDF／DWG → 影像', 'YOLO', 'CLIP＋pgvector'],
    sheet: '品檢表',
    cols: ['編號', '公稱尺寸', '公差'],
    tenants: ['公司 A', '公司 B', '公司 C'],
    multi: '多租戶・各自的圖紙',
    drawing: '工程圖 A3',
  },
  en: {
    stages: ['Convert', 'Detect', 'Embed'],
    stageSub: ['PDF / DWG → image', 'YOLO', 'CLIP + pgvector'],
    sheet: 'Inspection sheet',
    cols: ['No.', 'Nominal', 'Tol.'],
    tenants: ['Tenant A', 'Tenant B', 'Tenant C'],
    multi: 'Multi-tenant · isolated drawings',
    drawing: 'Drawing A3',
  },
}

/** 圖上三個尺寸框（x, y, w）與對應的球標位置 */
const DIMS = [
  { x: 150, y: 250, w: 110, bx: 120, by: 210, text: 'Ø125' },
  { x: 350, y: 470, w: 130, bx: 520, by: 440, text: 'Ø45 H7' },
  { x: 150, y: 640, w: 110, bx: 120, by: 700, text: 'PCD 90' },
]
const STAGES = [
  { x: 700, y: 620 },
  { x: 900, y: 500 },
  { x: 1100, y: 380 },
]

export default function CadasuSaasTheme(props: IllustrationProps) {
  const t = T[props.lang]
  return (
    <Blueprint {...props}>
      <Step n={2}>
        {/* A3 圖紙 */}
        <path className="bp-main" d="M80 160h520v600H80z" />
        <path className="bp-sub" d="M100 180h480v560H100zM400 660h180v80H400zM400 700h180M490 660v80" />
        <circle className="bp-fill" cx="290" cy="420" r="130" />
        <circle className="bp-main" cx="290" cy="420" r="130" />
        <circle className="bp-main" cx="290" cy="420" r="46" />
        {/* 雲 */}
        <path className="bp-main" d={cloud(1320, 170, 300)} />
      </Step>
      <Step n={3}>
        <g className="bp-flow bp-flow--still">
          <circle className="bp-sub" cx="290" cy="420" r="90" />
          <path className="bp-sub" d="M130 420h320M290 260v320" />
        </g>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2
          return <circle key={i} className="bp-main" cx={290 + Math.cos(a) * 90} cy={420 + Math.sin(a) * 90} r="12" />
        })}
        {STAGES.map((s, i) => (
          <IsoBox key={i} x={s.x} y={s.y} w={100} d={100} h={60} fill label={`${'①②③'[i]} ${t.stages[i]}`} sub={t.stageSub[i]} />
        ))}
        {/* 品檢表 */}
        <path className="bp-main" d={chamfer(1180, 560, 360, 300)} />
        <path className="bp-sub" d="M1180 650h360M1180 700h360M1180 750h360M1180 800h360M1270 650v210M1420 650v210" />
        {/* 租戶 */}
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <path className="bp-sub" d={chamfer(620 + i * 150, 70, 120, 70, 10)} />
            <path className="bp-sub" d={`M${644 + i * 150} 92h44v30h-44zM${652 + i * 150} 86h44v6`} />
          </g>
        ))}
      </Step>
      <Step n={4}>
        <Label x={80} y={140} kind="strong">
          {t.drawing}
        </Label>
        {DIMS.map((d, i) => (
          <g key={d.text}>
            <g className="bp-blink" style={{ ['--i' as string]: i }}>
              <rect className="bp-dim" x={d.x} y={d.y} width={d.w} height="40" />
            </g>
            <Label x={d.x + d.w / 2} y={d.y + 28} anchor="middle" kind="dim">
              {d.text}
            </Label>
            <circle className="bp-main" cx={d.bx} cy={d.by} r="18" />
            <Label x={d.bx} y={d.by + 8} anchor="middle" kind="strong">
              {i + 1}
            </Label>
          </g>
        ))}
        <Label x={1204} y={612} kind="strong">
          {t.sheet}
        </Label>
        {t.cols.map((c, i) => (
          <Label key={c} x={[1196, 1284, 1434][i]} y={684} kind="small">
            {c}
          </Label>
        ))}
        {DIMS.map((d, i) => (
          <g key={d.text}>
            <Label x={1196} y={734 + i * 50} kind="small">
              {i + 1}
            </Label>
            <Label x={1284} y={734 + i * 50} kind="dim">
              {d.text}
            </Label>
            <Label x={1434} y={734 + i * 50} kind="small">
              ±0.02
            </Label>
          </g>
        ))}
        {t.tenants.map((n, i) => (
          <Label key={n} x={680 + i * 150} y={172} anchor="middle" kind="small">
            {n}
          </Label>
        ))}
        <Label x={830} y={50} anchor="middle" kind="small">
          {t.multi}
        </Label>
        <Label x={1320} y={176} anchor="middle" kind="strong">
          SaaS
        </Label>
      </Step>
      <Step n={5}>
        <Flow d="M600 480C612 484 618 490 626 498" />
        <Flow d="M770 470L832 432" />
        <Flow d="M970 350L1032 312" />
        <Flow d="M1160 250C1190 240 1200 240 1222 236" />
        <Flow d="M1340 260C1360 380 1360 470 1360 560" tone="hot" />
        <Flow d="M740 105h30M890 105h30" tone="sub" />
        <Flow d="M1040 105C1110 105 1150 130 1200 170" tone="sub" />
      </Step>
    </Blueprint>
  )
}
