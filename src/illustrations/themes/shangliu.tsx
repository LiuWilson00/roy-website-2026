/**
 * 上流物業 主題插圖：一棟公寓的剖面，左邊三個角色（租客、房東、代管），右邊平台上的合約、帳單、金流。
 * 虛線＝下訂 → 簽約 → 每月帳單 → 付款 → 房東收入。
 */
import { Blueprint, Flow, IsoBox, Label, Leader, Node, Step, chamfer, type IllustrationProps } from '../kit'

const T = {
  zh: { roles: ['租客', '房東', '代管公司'], platform: '平台', cards: ['合約', '帳單', '金流'], steps: ['下訂', '簽約', '每月帳單', '付款', '房東收入'], rent: '月租' },
  en: { roles: ['Tenant', 'Landlord', 'Agency'], platform: 'Platform', cards: ['Contract', 'Bills', 'Payments'], steps: ['Book', 'Sign', 'Monthly bill', 'Pay', 'Landlord income'], rent: 'Rent' },
}

const BX = 520
const BY = 170
const FLOOR = 170
const ROLE_Y = [300, 520, 740]

/** 一格房間的家具線稿（床／沙發／桌），原點是房間左上 */
const furniture = (x: number, y: number, kind: number): string => {
  const base = y + FLOOR - 16
  if (kind === 0) return `M${x + 30} ${base}v-40h150v40M${x + 30} ${base - 22}h150M${x + 40} ${base - 40}v-18h44v18M${x + 260} ${base}v-90h80v90M${x + 260} ${base - 46}h80`
  if (kind === 1) return `M${x + 40} ${base}v-50h30v24h120v-24h30v50zM${x + 270} ${base}v-56M${x + 240} ${base - 56}h60M${x + 250} ${base - 56}l8 -40h24l8 40`
  return `M${x + 40} ${base}v-44h130v44M${x + 60} ${base - 44}v-30h40M${x + 230} ${base}v-80h110v80M${x + 230} ${base - 40}h110M${x + 285} ${base - 80}v80`
}

export default function ShangliuTheme(props: IllustrationProps) {
  const t = T[props.lang]
  return (
    <Blueprint {...props}>
      <Step n={2}>
        {/* 樓：四層 */}
        <path className="bp-main" d={`M${BX} ${BY}h380v${FLOOR * 4}h-380z`} />
        <path className="bp-main" d={`M${BX - 24} ${BY}l214 -70l214 70`} />
        <path className="bp-sub" d={`M${BX - 60} ${BY + FLOOR * 4}h500`} />
        <path className="bp-fill" d={`M${BX} ${BY + FLOOR}h380v${FLOOR}h-380z`} />
        <IsoBox x={1290} y={880} w={170} d={170} h={40} fill label={t.platform} />
      </Step>
      <Step n={3}>
        <path className="bp-main" d={`M${BX} ${BY + FLOOR}h380M${BX} ${BY + FLOOR * 2}h380M${BX} ${BY + FLOOR * 3}h380`} />
        {[0, 1, 2, 3].map((f) => (
          <path key={f} className="bp-sub" d={furniture(BX, BY + f * FLOOR, f % 3)} />
        ))}
        {/* 窗 */}
        {[0, 1, 2, 3].map((f) => (
          <path key={f} className="bp-sub" d={`M${BX + 200} ${BY + f * FLOOR + 30}h50v50h-50zM${BX + 225} ${BY + f * FLOOR + 30}v50`} />
        ))}
        {/* 角色：頭＋肩 */}
        {ROLE_Y.map((y, i) => (
          <g key={y}>
            <circle className={i === 0 ? 'bp-main' : 'bp-sub'} cx="170" cy={y - 26} r="22" />
            <path className={i === 0 ? 'bp-main' : 'bp-sub'} d={`M126 ${y + 44}a44 44 0 0 1 88 0`} />
          </g>
        ))}
        {/* 平台上的三張卡 */}
        <path className="bp-main" d={chamfer(1080, 220, 170, 210)} />
        <path className="bp-sub" d="M1104 270h122M1104 300h122M1104 330h80M1104 394q20 -24 40 0t40 0" />
        <path className="bp-main" d={chamfer(1280, 300, 170, 210)} />
        <path className="bp-sub" d="M1304 350h122M1304 390h122M1304 430h122M1304 470h122" />
        <path className="bp-main" d={chamfer(1050, 480, 210, 130)} />
        <path className="bp-sub" d="M1050 520h210M1074 570h60" />
      </Step>
      <Step n={4}>
        {t.roles.map((r, i) => (
          <Label key={r} x={170} y={ROLE_Y[i] + 80} anchor="middle" kind={i === 0 ? 'strong' : undefined}>
            {r}
          </Label>
        ))}
        <Leader x={BX + 10} y={BY + FLOOR * 1.5} tx={420} ty={BY + FLOOR * 1.5 - 60} label="3F-A" anchor="end" />
        <Label x={1165} y={204} anchor="middle" kind="small">
          {t.cards[0]}
        </Label>
        <Label x={1365} y={284} anchor="middle" kind="small">
          {t.cards[1]}
        </Label>
        <Label x={1200} y={578} anchor="middle" kind="small">
          {t.cards[2]}
        </Label>
        <Label x={1420} y={376} anchor="end" kind="dim">
          18,500
        </Label>
        <Label x={1420} y={416} anchor="end" kind="dim">
          1,200
        </Label>
        <Label x={1420} y={456} anchor="end" kind="dim">
          640
        </Label>
        <Label x={300} y={250} kind="small">
          {`① ${t.steps[0]}`}
        </Label>
        <Label x={960} y={190} kind="small">
          {`② ${t.steps[1]}`}
        </Label>
        <Label x={1470} y={560} kind="small">
          {`③ ${t.steps[2]}`}
        </Label>
        <Label x={930} y={610} kind="small">
          {`④ ${t.steps[3]}`}
        </Label>
        <Label x={290} y={640} kind="hot">
          {`⑤ ${t.steps[4]}`}
        </Label>
      </Step>
      <Step n={5}>
        <Flow d={`M214 290C320 270 420 330 ${BX} ${BY + FLOOR * 1.5}`} />
        <Flow d={`M${BX + 380} ${BY + FLOOR * 1.4}C980 380 1000 300 1080 300`} />
        <Flow d="M1250 330h30" />
        <Flow d="M1330 510C1330 545 1300 550 1260 550" />
        <Flow d={`M1050 560C1000 580 960 520 ${BX + 380} ${BY + FLOOR * 1.7}`} />
        <Flow d={`M${BX} ${BY + FLOOR * 1.7}C400 520 320 520 214 510`} tone="hot" />
        <Node x={214} y={510} tone="hot" pulse />
      </Step>
    </Blueprint>
  )
}
