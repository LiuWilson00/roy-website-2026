/**
 * CADASU Pro 主題插圖：一張被「讀懂」的工程圖。
 * 本機資料夾 → sidecar（本機索引）→ 雲端代理；右側一句話找圖，回覆卡的「來源」連回圖上的尺寸。
 */
import { Blueprint, Dim, Flow, IsoBox, Label, Leader, Node, Step, chamfer, cloud, rounded, type IllustrationProps } from '../kit'

const T = {
  zh: {
    root: 'D:\\工程資料',
    dirs: ['圖面', '報價單', '標準書'],
    sidecar: 'sidecar（本機索引）',
    sidecarSub: 'OCR／分類／向量',
    cloud: 'cloud-api',
    cloudSub: 'LLM 代理・金鑰只在雲端',
    local: '檔案留在本機',
    ask: '找法蘭盤最新圖面與上次報價',
    reply: 'AI 回覆',
    cols: ['圖號', '材質', '單價'],
    source: '來源',
    front: '正視圖',
    section: '剖面 A–A',
  },
  en: {
    root: 'D:\\engineering',
    dirs: ['drawings', 'quotes', 'standards'],
    sidecar: 'sidecar (local index)',
    sidecarSub: 'OCR / classify / embed',
    cloud: 'cloud-api',
    cloudSub: 'LLM proxy · keys stay in the cloud',
    local: 'files stay local',
    ask: 'Find the latest flange drawing + last quote',
    reply: 'AI reply',
    cols: ['Part no.', 'Material', 'Price'],
    source: 'source',
    front: 'Front view',
    section: 'Section A–A',
  },
}

const CX = 760
const CY = 520
const bolts = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * Math.PI * 2 - Math.PI / 2
  return [CX + Math.cos(a) * 138, CY + Math.sin(a) * 138] as const
})

export default function CadasuProTheme(props: IllustrationProps) {
  const t = T[props.lang]
  return (
    <Blueprint {...props}>
      {/* 2：工程圖主體 */}
      <Step n={2}>
        <circle className="bp-fill" cx={CX} cy={CY} r="200" />
        <circle className="bp-main" cx={CX} cy={CY} r="200" />
        <circle className="bp-main" cx={CX} cy={CY} r="72" />
        {/* 剖面圖 */}
        <path className="bp-main" d="M1030 320h70v130h-34v140h34v130h-70v-130h34v-140h-34z" />
        <path className="bp-fill" d="M1030 320h70v130h-34v140h34v130h-70v-130h34v-140h-34z" />
      </Step>
      {/* 3：細節 */}
      <Step n={3}>
        <g className="bp-flow bp-flow--still">
          <circle className="bp-sub" cx={CX} cy={CY} r="138" />
          <path className="bp-sub" d={`M${CX - 240} ${CY}H${CX + 240}M${CX} ${CY - 240}V${CY + 240}M1065 290V750`} />
        </g>
        {bolts.map(([x, y], i) => (
          <circle key={i} className="bp-main" cx={x} cy={y} r="19" />
        ))}
        <path className="bp-sub" d="M1030 363h70M1030 677h70M1064 450h36M1064 590h36" />
        {/* 資料夾樹 */}
        <path className="bp-sub" d="M90 190h36l10 12h84v52H90zM120 254v168M120 300h36M120 360h36M120 420h36" />
        {[300, 360, 420].map((y) => (
          <path key={y} className="bp-sub" d={`M162 ${y - 16}h20l6 8h44v26h-70z`} />
        ))}
        {/* 對話：使用者一句話 */}
        <path className="bp-sub" d={rounded(1190, 120, 360, 84, 20)} />
        <path className="bp-sub" d="M1500 204l24 26-48-26" />
        {/* AI 回覆卡 */}
        <path className="bp-main" d={chamfer(1190, 290, 360, 300)} />
        <path className="bp-sub" d="M1214 370h312M1214 420h312M1214 470h312M1214 520h312M1318 370v150M1422 370v150" />
        {/* 鎖 */}
        <path className="bp-dim" d="M92 500h44v36h-44zM102 500v-12a12 12 0 0 1 24 0v12" />
      </Step>
      <Step n={3}>
        <IsoBox x={250} y={840} w={150} d={150} h={90} fill label={t.sidecar} sub={t.sidecarSub} />
        <path className="bp-main" d={cloud(500, 150, 250)} />
      </Step>
      {/* 4：標註與文字 */}
      <Step n={4}>
        <Dim x1={CX - 200} y1={CY + 262} x2={CX + 200} y2={CY + 262} label="Ø125" />
        <Dim x1={CX - 72} y1={CY - 250} x2={CX + 72} y2={CY - 250} label="Ø45 H7" />
        <Leader x={bolts[1][0]} y={bolts[1][1]} tx={940} ty={300} label="PCD 90" tone="dim" />
        <Dim x1={1140} y1={320} x2={1140} y2={720} label="28" offset={14} />
        <Label x={CX} y={CY + 318} anchor="middle" kind="small">
          {t.front}
        </Label>
        <Label x={1065} y={790} anchor="middle" kind="small">
          {t.section}
        </Label>
        <Label x={90} y={170} kind="strong">
          {t.root}
        </Label>
        {t.dirs.map((d, i) => (
          <Label key={d} x={246} y={306 + i * 60}>
            {d}
          </Label>
        ))}
        <Label x={150} y={528} kind="dim">
          {t.local}
        </Label>
        <Label x={500} y={152} anchor="middle" kind="strong">
          {t.cloud}
        </Label>
        <Label x={500} y={236} anchor="middle" kind="small">
          {t.cloudSub}
        </Label>
        <Label x={1214} y={170} kind="small">
          {t.ask}
        </Label>
        <Label x={1214} y={340} kind="strong">
          {t.reply}
        </Label>
        {t.cols.map((c, i) => (
          <Label key={c} x={1222 + i * 104} y={404} kind="small">
            {c}
          </Label>
        ))}
        <Label x={1222} y={454} kind="small">
          FL-125
        </Label>
        <Label x={1326} y={454} kind="small">
          S45C
        </Label>
        <Label x={1430} y={454} kind="dim">
          1,280
        </Label>
      </Step>
      {/* 5：資料流、掃描線、來源引線 */}
      <Step n={5}>
        <Flow d="M190 560C190 610 230 640 250 690" />
        <Flow d="M330 700C440 580 500 400 500 250" />
        <g className="bp-solid">
          <g className="bp-scan" style={{ ['--bp-scan' as string]: '400px' }}>
            <path className="bp-main" d={`M${CX - 230} ${CY - 200}H${CX + 230}`} opacity="0.7" />
          </g>
        </g>
        <path className="bp-hot" d={chamfer(1214, 540, 110, 34, 8)} />
        <path className="bp-hot" d={`M1214 557C1080 600 1010 ${CY + 262} ${CX + 214} ${CY + 262}`} />
        <Node x={CX + 206} y={CY + 262} tone="hot" pulse />
      </Step>
      <Step n={5}>
        <Label x={1269} y={565} anchor="middle" kind="hot">
          {t.source}
        </Label>
      </Step>
    </Blueprint>
  )
}
