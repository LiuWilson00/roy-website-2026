/**
 * MW-30：Window Seat 看板的示範資料（全部虛構：專案、票、PR、帳號都是假的）。
 * 不從真實看板複製任何欄位值，只照它的資料形狀從零組；capture.mjs 用 page.route 把 /board 換成這份，其他 API 一律回空。
 */
// 用截圖當下的時間，畫面上的「幾分鐘前」才合理
const NOW = Date.now()
const iso = (minAgo) => new Date(NOW - minAgo * 60000).toISOString()
let uid = 0
/** 看起來像 uuid 的假 id（決定性，跟真實 session 無關） */
const sid = () => {
  const h = (n) => ((Math.imul(++uid * 2654435761, 40503) >>> 0) ^ n).toString(16).padStart(8, '0').slice(0, 8)
  return `${h(1)}-${h(2).slice(0, 4)}-4${h(3).slice(0, 3)}-a${h(4).slice(0, 3)}-${h(5)}${h(6).slice(0, 4)}`
}

const SEATS = [
  { id: 'aurora-web', prefix: 'AW', repo: 'aurora-web' },
  { id: 'ledger-api', prefix: 'LG', repo: 'ledger-api' },
  { id: 'pocket-app', prefix: 'PK', repo: 'pocket-app' },
]
const ACCOUNTS = ['main', 'night', 'codex']

/** [seat, 號碼, 標題, 短名, stage key, stage label, lane, column, session 狀態, PR] */
const ROWS = [
  [0, 214, '結帳頁改用新的金流 adapter', '結帳金流', 'impl', '實作 5/9', 'working', 'dev', 'live', { n: 388, state: 'open', checks: 'pending' }],
  [0, 215, '商品頁圖片改成響應式 srcset', '圖片 srcset', 'qa', 'QA 中', 'working', 'qa', 'live', { n: 391, state: 'open', checks: 'success' }],
  [0, 209, '會員中心加上兩步驟驗證', '兩步驟驗證', 'pr', 'PR review', 'review', 'qa', 'idle', { n: 380, state: 'open', checks: 'success' }],
  [0, 217, '首頁 LCP 降到 2 秒內', '首頁 LCP', 'spec', '寫 spec', 'working', 'planned', 'live', null],
  [0, 201, '訂單匯出 CSV 欄位對齊會計需求', '訂單匯出', 'merged', '已合併', 'done', null, 'ended', { n: 362, state: 'merged', checks: 'success' }],
  [1, 88, '對帳排程改成可重跑、不重複入帳', '對帳可重跑', 'impl', '實作 3/7', 'working', 'dev', 'live', { n: 141, state: 'open', checks: 'failure' }],
  [1, 91, '發票 API 加速：批次查詢', '發票批次查詢', 'design', '審設計', 'working', 'planned', 'live', null],
  [1, 86, 'webhook 簽章驗證與重送', 'webhook 驗章', 'qa', 'QA 中', 'working', 'qa', 'live', { n: 137, state: 'open', checks: 'success' }],
  [1, 84, '帳務報表時區錯一天', '報表時區', 'merged', '已合併', 'done', null, 'ended', { n: 133, state: 'merged', checks: 'success' }],
  [1, 92, '權限：唯讀角色不能匯出', '唯讀不能匯出', 'none', '未開始', 'todo', 'planned', null, null],
  [2, 47, '推播點擊後深連結到訂單頁', '推播深連結', 'impl', '實作 2/6', 'working', 'dev', 'live', { n: 59, state: 'open', checks: 'pending' }],
  [2, 45, 'iOS 安全區域在新機型跑版', 'safe-area', 'prepr', 'PR 前自審', 'review', 'qa', 'idle', { n: 56, state: 'open', checks: 'success' }],
  [2, 49, '離線時保留購物車', '離線購物車', 'none', '未開始', 'todo', 'planned', null, null],
  [2, 43, '登入頁無障礙標籤', '登入無障礙', 'merged', '已合併', 'done', null, 'ended', { n: 52, state: 'merged', checks: 'success' }],
]

const BODIES = {
  impl: '§2 做完，測試 41/41 綠；下一步 §3 串 webhook。',
  qa: 'QA：AC1–AC4 通過，AC5 截圖中。',
  pr: 'bot review 兩則已回覆，CI 全綠，等 merge 閘門。',
  spec: '需求讀完，正在寫 design.md 的方案比較。',
  design: '審設計：2 MAJOR、3 MINOR，等實作方回覆。',
  prepr: '自審完成，修了一個邊界條件，準備開 PR。',
  merged: '已 merge → dev。',
}

function ticket([seat, n, title, short, key, label, lane, column, sess, pr], i) {
  const s = SEATS[seat]
  const gen = `${s.prefix}-${n}`
  const sessions =
    sess === null
      ? []
      : [
          {
            agent: i % 6 === 5 ? 'codex' : 'claude',
            sessionId: sid(),
            pid: sess === 'live' ? 40000 + i : null,
            cwd: `~/Projects/${s.id}/worktrees/${gen.toLowerCase()}`,
            startedAt: iso(180 - i * 7),
            updatedAt: iso(sess === 'live' ? 2 + i : 90 + i),
            restorable: true,
            forkable: true,
            lifecycle: sess === 'live' ? 'running' : sess === 'idle' ? 'idle' : 'ended',
            alive: sess === 'live',
            account: ACCOUNTS[i % ACCOUNTS.length],
            phase: key === 'none' ? null : key,
            lastBody: BODIES[key] ?? '',
            lastSubtitle: sess === 'live' ? 'Working…' : 'Completed',
            title: null,
            pending: null,
          },
        ]
  const prObj = pr && {
    number: pr.n,
    repo: s.repo,
    url: `https://github.com/example/${s.repo}/pull/${pr.n}`,
    state: pr.state,
    mergedAt: pr.state === 'merged' ? iso(300 + i) : null,
    mergeCommit: null,
    checks: pr.checks,
    source: 'local',
  }
  const tracker = {
    gen,
    title,
    status: lane === 'done' ? 'done' : lane === 'todo' ? 'todo' : 'doing',
    stage: key,
    provider: 'local',
    type: 'feature',
    priority: i % 4 === 0 ? 'high' : 'medium',
    repo: s.repo,
    due: null,
    prs: prObj ? [{ number: pr.n, repo: s.repo, url: prObj.url, mergedAt: prObj.mergedAt }] : [],
    related: [],
    tags: [],
    summary: title,
    open: lane !== 'done',
    mine: true,
  }
  return {
    gen,
    tracker,
    notion: null,
    spec:
      key === 'none'
        ? null
        : {
            folder: `docs/features/${gen}_${short}`,
            type: 'features',
            phase: key === 'impl' ? 'implementing' : key,
            tasks: key === 'impl' ? { done: Number(label.match(/(\d+)\//)?.[1] ?? 0), total: Number(label.match(/\/(\d+)/)?.[1] ?? 0) } : null,
            reports: key === 'qa' || key === 'pr' || key === 'merged' ? ['smoke-test-1.md'] : [],
            files: ['README.md', 'requirement.md', 'design.md', 'tasks.md', 'handoff.md'],
            drift: false,
            lastQa: key === 'pr' || key === 'merged' ? { file: 'qa-report-1.md', verdict: 'PASS' } : null,
          },
    docs: [],
    worktrees:
      key === 'none' || key === 'merged'
        ? []
        : [{ task: gen.toLowerCase(), repo: s.repo, path: `~/Projects/${s.id}/worktrees/${gen.toLowerCase()}`, branch: `feat/${gen}`, head: '3ba1510', dirtyFiles: (i * 3) % 7, files: [], note: null, profile: null }],
    workspaces: [],
    sessions,
    pr: prObj,
    rigHeld: null,
    alerts: [],
    last: null,
    lane,
    ws: s.id,
    prs: prObj ? [prObj] : [],
    staged: null,
    track: null,
    next: sess === null ? null : { mode: key === 'merged' ? 'none' : null, summary: BODIES[key] ?? null, status: null, at: NOW - i * 60000, from: 'agent', close: null },
    current: null,
    clash: null,
    problems: [],
    version: null,
    versionGap: null,
    view: 'work',
    column,
    stage: { key, label },
    suggested: null,
    advance: null,
    after: [],
    blocks: [],
    waitingOn: [],
    ready: key !== 'none',
    ship: null,
    short,
    log: [],
  }
}

export function demoBoard() {
  uid = 0
  const tickets = ROWS.map(ticket)
  const live = tickets.flatMap((t) => t.sessions.filter((s) => s.alive).map((s) => ({ ...s, gen: t.gen })))
  return {
    generatedAt: new Date(NOW).toISOString(),
    hub: { name: 'Window Seat', version: '0.1.0', pid: 4242, sources: {} },
    tickets,
    notionLookup: [],
    unbound: [],
    background: [],
    rig: {},
    ports: [],
    newTickets: [],
    stale: [],
    activity: tickets
      .filter((t) => t.sessions.length)
      .slice(0, 10)
      .map((t, i) => ({ id: i + 1, sessionId: t.sessions[0].sessionId, agent: t.sessions[0].agent, gen: t.gen, event: t.lane === 'done' ? 'pr:merged' : 'note', at: iso(i * 4 + 1), body: t.sessions[0].lastBody })),
    accountAuthErrors: [],
    accounts: ACCOUNTS.map((name, i) => ({
      name,
      agent: name === 'codex' ? 'codex' : 'claude',
      session: { pct: [38, 12, 5][i], resetAt: iso(-120) },
      weekly: { pct: [61, 27, 9][i], resetAt: iso(-60 * 24 * 3) },
      models: {},
      rateLimited: false,
      stale: false,
      credits: null,
      email: `${name}@example.com`,
    })),
    accountList: [],
    creditSessions: [],
    accountHosts: [],
    workspaces: SEATS.map((s) => ({
      id: s.id,
      name: s.id,
      root: `~/Projects/${s.id}`,
      home: false,
      kind: null,
      tracker: { type: 'local', prefix: s.prefix, digits: [1, 6] },
      repos: [s.repo],
      modules: {},
      infra: false,
      tickets: tickets.filter((t) => t.ws === s.id).length,
      live: tickets.filter((t) => t.ws === s.id && t.sessions.some((x) => x.alive)).length,
      waiting: 0,
    })),
    workspaceErrors: [],
    remotes: [],
    memory: {
      state: 'warn',
      pressure: 2,
      freePct: 13,
      swapUsedMB: 6300,
      apps: [{ name: 'Chrome', mb: 5400 }, { name: 'Docker', mb: 3900 }, { name: 'Xcode', mb: 2100 }],
      sessions: live.map((s, i) => ({
        sessionId: s.sessionId,
        gen: s.gen,
        title: null,
        agent: s.agent,
        protected: false,
        agentMB: 120 + i * 9,
        childMB: 300 + ((i * 337) % 1400),
        top: [{ pid: 51000 + i, mb: 200 + ((i * 337) % 1200), command: ['node vite', 'node vitest', 'playwright chromium', 'node tsc --watch', 'python pytest', 'expo start', 'node next dev'][i % 7] }],
        score: 1 + (i % 3) * 0.5,
        paused: s.gen === 'LG-91',
      })),
      paused: live.filter((s) => s.gen === 'LG-91').map((s) => ({ sessionId: s.sessionId, gen: s.gen, how: 'soft', reason: '記憶體吃緊，優先度最低（審設計，可以晚點再接）', at: NOW - 6 * 60000 })),
      decisions: [
        { at: NOW - 6 * 60000, level: 'warn', text: '剩 13%：請 LG-91（審設計，優先度低）在這一步告一段落後暫停' },
        { at: NOW - 19 * 60000, level: 'info', text: '收起 2 個閒置超過 40 分鐘的 session（狀態保留，可以原地 resume）' },
        { at: NOW - 47 * 60000, level: 'info', text: 'AW-215 的 playwright 跑完，記憶體回到正常' },
      ],
    },
    emptyWindows: [],
    startupStuck: [],
    chains: [],
    incidents: {},
    shares: {},
    depReady: [],
  }
}
