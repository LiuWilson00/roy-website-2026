/**
 * 架構圖：資料驅動的藍圖線稿（每個 featured 專案一份 ArchSpec，放 src/illustrations/archSpecs.ts）。
 * 我負責的部分（tone 'mine'）用強調色＋淡填；別人做的（'grey'）用灰線。
 */
import type { Lang, Localized } from '../content'
import { Blueprint, Step, chamfer, cloud, type IllustrationProps } from './kit'
import { edgePath, type ArchEdge, type ArchNode, type ArchSpec } from './arch'

const T = {
  mine: { zh: '我負責的部分', en: 'My part' },
  other: { zh: '別人負責', en: 'Not mine' },
  flow: { zh: '資料流', en: 'Data flow' },
}

const text = (v: Localized | string | undefined, lang: Lang) => (v === undefined ? '' : typeof v === 'string' ? v : v[lang])

function NodeShape({ node, lang }: { node: ArchNode; lang: Lang }) {
  const { x, y, w, h, tone = 'normal' } = node
  const cls = tone === 'mine' ? 'bp-main' : tone === 'grey' ? 'bp-grey' : 'bp-sub'
  const d = node.shape === 'cloud' ? cloud(x + w / 2, y + h / 2 + h * 0.12, w * 0.98) : chamfer(x, y, w, h)
  const sub = text(node.sub, lang)
  const cy = y + h / 2
  return (
    <g>
      {tone === 'mine' && <path className="bp-fill" d={d} />}
      <path className={cls} d={d} />
      <text className={`bp-label bp-label--${tone === 'grey' ? 'grey' : 'strong'}`} x={x + w / 2} y={sub ? cy - 4 : cy + 9} textAnchor="middle">
        {text(node.label, lang)}
      </text>
      {sub && (
        <text className="bp-label bp-label--small" x={x + w / 2} y={cy + 26} textAnchor="middle">
          {sub}
        </text>
      )}
    </g>
  )
}

function Edge({ edge, spec, lang }: { edge: ArchEdge; spec: ArchSpec; lang: Lang }) {
  const from = spec.nodes.find((n) => n.id === edge.from)
  const to = spec.nodes.find((n) => n.id === edge.to)
  if (!from || !to) return null
  const { d, mx, my, vertical, ax, ay, angle } = edgePath(from, to)
  const cls = edge.tone === 'grey' ? 'bp-grey' : edge.flow ? 'bp-main' : 'bp-sub'
  const label = text(edge.label, lang)
  return (
    <g>
      <g className={edge.flow ? 'bp-flow' : undefined}>
        <path className={cls} d={d} />
      </g>
      <path className={cls} d="M-12 -6L0 0L-12 6" transform={`translate(${ax} ${ay}) rotate(${angle})`} />
      {label && (
        <text className="bp-label bp-label--small" x={vertical ? mx + 12 : mx} y={vertical ? my + 6 : my - 12} textAnchor={vertical ? 'start' : 'middle'}>
          {label}
        </text>
      )}
    </g>
  )
}

export function ArchDiagram({ spec, ...props }: IllustrationProps & { spec: ArchSpec }) {
  const { lang } = props
  const hasGrey = spec.nodes.some((n) => n.tone === 'grey')
  return (
    <Blueprint {...props}>
      <Step n={2}>
        {spec.groups?.map((g) => (
          <g key={text(g.label, 'en')}>
            <g className="bp-flow bp-flow--still">
              <path className="bp-grey" d={chamfer(g.x, g.y, g.w, g.h, 20)} />
            </g>
            <text className="bp-label bp-label--small" x={g.x + 24} y={g.y + 34}>
              {`// ${text(g.label, lang)}`}
            </text>
          </g>
        ))}
      </Step>
      <Step n={2}>
        {spec.nodes.map((n) => (
          <NodeShape key={n.id} node={n} lang={lang} />
        ))}
      </Step>
      <Step n={3}>
        {spec.edges.map((e) => (
          <Edge key={`${e.from}-${e.to}`} edge={e} spec={spec} lang={lang} />
        ))}
      </Step>
      <Step n={4}>
        <path className="bp-fill bp-fill--strong" d={chamfer(60, 936, 28, 28, 6)} />
        <path className="bp-main" d={chamfer(60, 936, 28, 28, 6)} />
        <text className="bp-label bp-label--small" x={100} y={958}>
          {T.mine[lang]}
        </text>
        {hasGrey && (
          <>
            <path className="bp-grey" d={chamfer(360, 936, 28, 28, 6)} />
            <text className="bp-label bp-label--small" x={400} y={958}>
              {T.other[lang]}
            </text>
          </>
        )}
        <g className="bp-flow">
          <path className="bp-main" d={`M${hasGrey ? 640 : 360} 950h60`} />
        </g>
        <text className="bp-label bp-label--small" x={hasGrey ? 712 : 432} y={958}>
          {T.flow[lang]}
        </text>
      </Step>
    </Blueprint>
  )
}
