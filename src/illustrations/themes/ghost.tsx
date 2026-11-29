/**
 * Ghost Desktop 主題插圖：桌面上的半透明助手。
 * 桌面上三個視窗（email、工程圖、資料夾），右下角的小鬼往上疊三張卡：輸入框、背景工作、成果。
 */
import { Blueprint, Flow, Label, Leader, Step, rounded, type IllustrationProps } from '../kit'

const T = {
  zh: { ask: 'HOVER TO ASK', task: 'BACKGROUND TASK 40%', result: 'RESULT', drag: '成果直接拖進 email', mail: 'Email', drawing: '工程圖', folder: '資料夾', prompt: '幫我整理這張圖的尺寸…' },
  en: { ask: 'HOVER TO ASK', task: 'BACKGROUND TASK 40%', result: 'RESULT', drag: 'drag the result into the email', mail: 'Email', drawing: 'Drawing', folder: 'Folder', prompt: 'Summarise the dimensions on this…' },
}

/** 小鬼：圓頂＋波浪下擺，中心 (x, y) 是身體中間 */
const ghostPath = (x: number, y: number, w: number, h: number) => {
  const l = x - w / 2
  const r = x + w / 2
  const top = y - h / 2
  const bot = y + h / 2
  const q = w / 6
  return `M${l} ${bot}V${top + w / 2}A${w / 2} ${w / 2} 0 0 1 ${r} ${top + w / 2}V${bot}q${-q / 2} ${-q} ${-q} 0t${-q} 0t${-q} 0t${-q} 0t${-q} 0t${-q} 0Z`
}

const GX = 1330
const GY = 760
/** 像素臉：每格 14px */
const PX = 14
const FACE: [number, number][] = [
  // 左眼
  [-4, -2], [-3, -2], [-4, -1], [-3, -1],
  // 右眼
  [2, -2], [3, -2], [2, -1], [3, -1],
  // 微笑
  [-3, 2], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 2],
]

export default function GhostTheme(props: IllustrationProps) {
  const t = T[props.lang]
  return (
    <Blueprint {...props}>
      <Step n={2}>
        {/* 螢幕 */}
        <path className="bp-sub" d={rounded(70, 90, 1460, 830, 28)} />
        <path className="bp-sub" d="M70 150h1460" />
        {/* 小鬼 */}
        <path className="bp-fill" d={ghostPath(GX, GY, 190, 210)} />
        <path className="bp-main" d={ghostPath(GX, GY, 190, 210)} />
      </Step>
      <Step n={3}>
        {/* email 視窗 */}
        <path className="bp-sub" d={rounded(130, 210, 420, 300, 12)} />
        <path className="bp-sub" d="M130 258h420M160 300h220M160 340h360M160 376h360M160 412h280" />
        {/* 工程圖視窗 */}
        <path className="bp-sub" d={rounded(430, 420, 480, 400, 12)} />
        <path className="bp-sub" d="M430 468h480" />
        <circle className="bp-sub" cx="670" cy="650" r="110" />
        <circle className="bp-sub" cx="670" cy="650" r="40" />
        <path className="bp-dim" d="M560 790h220M560 780v20M780 780v20" />
        {/* 資料夾視窗 */}
        <path className="bp-sub" d={rounded(640, 200, 330, 180, 12)} />
        <path className="bp-sub" d="M640 248h330M672 280h40l8 10h40v50h-88zM800 280h40l8 10h40v50h-88z" />
        {/* 像素臉 */}
        <g className="bp-fill bp-fill--strong">
          {FACE.map(([cx, cy], i) => (
            <rect key={i} x={GX + cx * PX} y={GY - 30 + cy * PX} width={PX} height={PX} />
          ))}
        </g>
        {/* 三張卡：由下到上＝輸入框、工作、成果 */}
        <path className="bp-main" d={rounded(1100, 540, 400, 70, 16)} />
        <path className="bp-main" d={rounded(1100, 400, 400, 110, 16)} />
        <path className="bp-sub" d="M1130 470h340" />
        <path className="bp-main" d="M1130 470h136" />
        <path className="bp-main" d={rounded(1100, 210, 400, 160, 16)} />
        <path className="bp-sub" d="M1130 250h60l16 16v64h-76zM1190 250v16h16M1230 276h230M1230 306h230M1230 336h150" />
      </Step>
      <Step n={4}>
        <Label x={160} y={242} kind="small">
          {t.mail}
        </Label>
        <Label x={460} y={452} kind="small">
          {t.drawing}
        </Label>
        <Label x={670} y={232} kind="small">
          {t.folder}
        </Label>
        <Label x={670} y={772} anchor="middle" kind="dim">
          Ø125
        </Label>
        <Label x={1130} y={584} kind="small">
          {t.prompt}
        </Label>
        <Leader x={1100} y={575} tx={1030} ty={600} label={t.ask} anchor="end" />
        <Leader x={1100} y={455} tx={1040} ty={400} label={t.task} tone="dim" anchor="end" />
        <Leader x={1500} y={230} tx={1470} ty={180} label={t.result} anchor="end" />
      </Step>
      <Step n={5}>
        <Flow d={`M780 650C940 700 1100 760 ${GX - 100} ${GY}`} />
        <Flow d={`M${GX + 60} ${GY - 110}C${GX + 130} 560 1560 380 1500 300`} />
        <path className="bp-hot" d="M1100 290C900 300 700 330 552 360M572 344l-22 16 26 8" />
      </Step>
      <Step n={5}>
        <Label x={150} y={570} kind="hot">
          {t.drag}
        </Label>
      </Step>
    </Blueprint>
  )
}
