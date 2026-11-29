/**
 * Laushu 主題插圖：左邊一疊單據（勞報單、發票、薪資）流進中央的「雲端事務所」（一個 API），
 * 右邊分到四個端；下方一條遷移帶：多個 Vue 站台收斂成一個 React monorepo。
 */
import { Blueprint, Dim, Flow, IsoBox, Label, Node, Step, chamfer, cloud, rounded, type IllustrationProps } from '../kit'

const T = {
  zh: {
    docs: ['勞報單', '電子發票', '薪資'],
    office: '雲端事務所',
    api: '一個 API',
    services: ['金流', '電子發票', 'LINE 通知', 'PDF', '排程'],
    ends: ['事務所', '公司客戶', '工作者', '管理後台'],
    old: 'Vue 3 站台',
    mono: 'React monorepo',
    shared: '共用 UI・表單・HTTP',
    migrate: '逐頁遷移',
    check: '對帳',
  },
  en: {
    docs: ['Labor report', 'E-invoice', 'Payroll'],
    office: 'Cloud office',
    api: 'One API',
    services: ['Payments', 'E-invoice', 'LINE', 'PDF', 'Jobs'],
    ends: ['Firm', 'Client company', 'Worker', 'Admin'],
    old: 'Vue 3 apps',
    mono: 'React monorepo',
    shared: 'shared UI · forms · HTTP',
    migrate: 'page by page',
    check: 'Reconcile',
  },
}

const END_Y = [130, 270, 410, 550]

/** 一張單據：切角紙＋幾行字 */
const sheet = (x: number, y: number) => `M${x + 24} ${y + 56}h112M${x + 24} ${y + 80}h112`

export default function LaushuTheme(props: IllustrationProps) {
  const t = T[props.lang]
  return (
    <Blueprint {...props}>
      <Step n={2}>
        {/* 單據堆 */}
        {[0, 1, 2].map((i) => (
          <path key={i} className={i === 2 ? 'bp-main' : 'bp-sub'} d={chamfer(90 + i * 34, 190 + i * 96, 170, 210)} />
        ))}
        {/* 雲端事務所 */}
        <IsoBox x={760} y={520} w={230} d={230} h={90} fill label={t.api} sub="NestJS" />
        <path className="bp-main" d={cloud(770, 150, 300)} />
        {/* 四個端 */}
        {END_Y.map((y, i) => (
          <path key={y} className={i < 2 ? 'bp-main' : 'bp-sub'} d={rounded(1210, y, 290, 100, 14)} />
        ))}
      </Step>
      <Step n={3}>
        {[0, 1, 2].map((i) => (
          <path key={i} className="bp-sub" d={sheet(90 + i * 34, 190 + i * 96)} />
        ))}
        {/* 印章 */}
        <circle className="bp-dim" cx="290" cy="546" r="22" />
        <path className="bp-dim" d="M278 546l9 9l16 -20" />
        {/* 端的視窗列 */}
        {END_Y.map((y) => (
          <path key={y} className="bp-sub" d={`M1210 ${y + 30}h290M1232 ${y + 16}h8M1250 ${y + 16}h8`} />
        ))}
        {/* 服務晶片 */}
        {t.services.map((_, i) => (
          <path key={i} className="bp-sub" d={chamfer(470 + i * 124, 640, 112, 50, 10)} />
        ))}
        {/* 遷移帶 */}
        {[0, 1, 2, 3].map((i) => (
          <path key={i} className="bp-grey" d={rounded(120 + i * 110, 810, 92, 70, 10)} />
        ))}
        <path className="bp-main" d={chamfer(820, 790, 330, 110)} />
        <path className="bp-fill" d={chamfer(820, 790, 330, 110)} />
        <path className="bp-sub" d="M930 790v110M1040 790v110" />
        <path className="bp-sub" d={chamfer(1220, 810, 280, 70, 10)} />
      </Step>
      <Step n={4}>
        {t.docs.map((d, i) => (
          <Label key={d} x={112 + i * 34} y={224 + i * 96} kind={i === 2 ? 'strong' : 'small'}>
            {d}
          </Label>
        ))}
        <Label x={770} y={166} anchor="middle" kind="strong">
          {t.office}
        </Label>
        {t.ends.map((e, i) => (
          <Label key={e} x={1355} y={END_Y[i] + 74} anchor="middle" kind={i < 2 ? 'strong' : undefined}>
            {e}
          </Label>
        ))}
        {t.services.map((s, i) => (
          <Label key={s} x={526 + i * 124} y={672} anchor="middle" kind="small">
            {s}
          </Label>
        ))}
        <Label x={290} y={604} anchor="middle" kind="dim">
          {t.check}
        </Label>
        <Label x={120} y={790} kind="grey">
          {t.old}
        </Label>
        <Label x={985} y={772} anchor="middle" kind="strong">
          {t.mono}
        </Label>
        <Label x={1360} y={853} anchor="middle" kind="small">
          {t.shared}
        </Label>
        <Dim x1={580} y1={930} x2={800} y2={930} label={t.migrate} offset={-14} />
      </Step>
      <Step n={5}>
        <Flow d="M262 300C420 300 520 380 640 410" />
        <Flow d="M296 400C440 400 540 430 640 440" />
        <Flow d="M330 500C460 500 560 480 640 470" />
        <Flow d="M770 210V300" />
        {END_Y.map((y) => (
          <Flow key={y} d={`M960 430C1060 430 1100 ${y + 50} 1210 ${y + 50}`} />
        ))}
        <Flow d="M560 845H820" tone="hot" />
        <Flow d="M1150 845h70" />
        <Node x={770} y={300} pulse />
        <Node x={820} y={845} tone="hot" pulse />
      </Step>
    </Blueprint>
  )
}
