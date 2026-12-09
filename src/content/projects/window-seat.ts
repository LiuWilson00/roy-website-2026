/**
 * Window Seat（MW-30）。事實來源：docs/redesign/projects/window-seat/facts.md；
 * 每個數字的指令：docs/features/MW-30_window-seat/research-window-seat.md。
 * 使用者決定全部可公開（2026-12-09），但 repo 目前私有 → 先不放連結。
 * 地雷：不寫 hub 所在資料夾／公司名（content.test 禁用字）、不寫開發週數（首筆 commit 就有 7,465 行，起點不可考）。
 */
import type { Project } from '../schema'

const RESEARCH = 'docs/features/MW-30_window-seat/research-window-seat.md'

export const windowSeat: Project = {
  slug: 'window-seat',
  tier: 'featured',
  order: 70,
  status: 'ready',
  title: { zh: 'Window Seat', en: 'Window Seat' },
  tagline: {
    zh: '同時指揮多個 AI 開發 session 的本機中控台',
    en: 'A local control tower for running many AI coding sessions in parallel',
  },
  category: 'ai',
  period: { start: '2026-10', end: 'present' },
  audience: {
    zh: '同時跑很多 AI coding agent 的工程師；目前每天用在十多個專案上',
    en: 'Engineers running many AI coding agents in parallel; in daily use across a dozen projects',
  },
  role: {
    zh: '個人專案：設計、開發，每天自己使用',
    en: 'Personal project: designed, built and used daily',
  },
  responsibilities: [
    {
      zh: '常駐服務與 MCP 工具：看板、票號、claim、交接筆記，讓每個 agent 知道別人在做什麼',
      en: 'A resident service with MCP tools — board, ticket numbers, claims, hand-off notes — so every agent knows what the others are doing',
    },
    {
      zh: '分段接棒的 skill 流程：spec → 審設計 → 實作 → QA → review，一棒一個 session',
      en: 'A relay of skills — spec → design review → implement → QA → review — one session per leg',
    },
    {
      zh: 'merge 閘門與 QA 回報：沒有證據就不合',
      en: 'A merge gate and QA reporting: no evidence, no merge',
    },
    {
      zh: '讓機器撐得住：記憶體守門、閒置 session 休眠、密鑰遮罩、Windows 遠端 QA',
      en: 'Keeping the machine alive: memory guard, idle-session parking, secret masking, remote Windows QA',
    },
  ],
  stack: ['Node.js', 'MCP', 'SQLite', 'Claude Code', 'Codex', 'Swift', 'PowerShell', 'Cloudflare Workers', 'R2'],
  metrics: [
    {
      value: '1,804',
      numeric: 1804,
      label: { zh: 'AI 開發 session（2026-10-25～12-09）', en: 'AI coding sessions dispatched (Oct 25 – Dec 9, 2026)' },
      source: `${RESEARCH}「使用紀錄」launches`,
      confirmed: true,
    },
    {
      value: '430+',
      numeric: 433,
      label: { zh: '合併的 PR，其中 367 個由 agent 通過閘門自己合', en: 'PRs merged — 367 of them by agents through the gate' },
      source: `${RESEARCH}「使用紀錄」pr:merged（依 PR 號去重）`,
      confirmed: true,
    },
    {
      value: '4,000+',
      numeric: 4000,
      label: { zh: '測試案例（431 個測試檔）', en: 'Test cases (431 test files)' },
      source: `${RESEARCH}「程式」test`,
      confirmed: true,
    },
  ],
  story: {
    problem: {
      zh: '一個人同時開好幾個 AI 開發 session，產能是上來了，混亂也跟著來：兩個 session 改到同一張票、開票撞號、換手時脈絡丟失、agent 自己把紅燈的 PR 合進去、閒置的 session 把記憶體吃光、密鑰不小心出現在對話紀錄裡。工具不缺，缺的是一套讓這麼多 agent 一起工作還能放心的流程。',
      en: 'Running several AI coding sessions at once multiplies output — and chaos: two sessions edit the same ticket, ticket numbers collide, context is lost at every hand-off, an agent merges its own failing PR, idle sessions eat all the memory, and secrets leak into transcripts. The tools exist; what was missing was a process that lets that many agents work together safely.',
    },
    approach: [
      {
        title: { zh: '一份看板看全部', en: 'One board for everything' },
        body: {
          zh: '常駐在本機的服務把票、worktree、每個 session、PR、測試環境鎖和帳號用量合成一份看板。每個 agent 透過 MCP 工具開工前先看板、登記自己在做哪一段，票號也由它統一發，不會撞號。',
          en: 'A local resident service merges tickets, worktrees, every session, PRs, test-rig locks and account usage into one board. Agents check it over MCP before starting, claim the leg they are working on, and get ticket numbers from it — no collisions.',
        },
        mediaId: 'board',
      },
      {
        title: { zh: '分段接棒，交接寫在檔案裡', en: 'A relay, with hand-offs written down' },
        body: {
          zh: '一張票拆成 spec、審設計、實作、QA、review 幾棒，每棒一個新的 session。上一棒把結論寫進交接檔，看板自動開下一棒；需要人決定的地方變成選擇題，按一下就繼續。每一棒都是新的 session，審查的那一棒不會是自己審自己。',
          en: 'Each ticket is split into legs — spec, design review, implementation, QA, review — each run by a fresh session. A leg writes its conclusions to a hand-off file and the board starts the next one; decisions that need a human become multiple-choice prompts. Because every leg is a new session, no one reviews their own work.',
        },
        mediaId: 'ticket-drawer',
      },
      {
        title: { zh: '閘門，而不是信任', en: 'Gates, not trust' },
        body: {
          zh: 'agent 不能直接 merge。合併前重新向 GitHub 讀一次 PR、釘住檢查過的那個 commit；CI 要全綠，最後一次改程式之後的 smoke 或 QA 報告要寫 PASS，只准合進整合分支，main 永遠留給人。QA 的每個測案、截圖和結論即時回報到看板。',
          en: 'Agents cannot merge directly. The gate re-reads the PR from GitHub and pins the exact commit it checked; CI must be green, a smoke or QA report written after the last code change must say PASS, and only integration branches are allowed — main always stays with a human. QA cases, screenshots and verdicts stream to the board live.',
        },
        mediaId: 'merge-gate',
      },
      {
        title: { zh: '讓機器撐得住', en: 'Keeping the machine alive' },
        body: {
          zh: '記憶體分三級守門：吃緊時先暫停低優先的 session，再不夠就凍結最重的子程序，壓力退了自動解凍；閒置的 session 直接關掉，之後原地 resume。密鑰在指令執行時才注入，輸出裡的值一律遮罩，不會進到對話紀錄。',
          en: 'Memory is guarded in three levels: low-priority sessions pause first, the heaviest child processes are frozen if that is not enough, and everything thaws automatically. Idle sessions are parked and resumed later. Secrets are injected only at execution time and masked in all output, so they never reach a transcript.',
        },
        mediaId: 'guard',
      },
    ],
    outcome: [
      {
        zh: '六週內派出 1,804 次 AI 開發 session、涵蓋 732 張票；合併的 430 多個 PR 裡，367 個是 agent 通過閘門自己合的',
        en: '1,804 AI coding sessions across 732 tickets in six weeks; of 430+ merged PRs, 367 were merged by agents through the gate',
      },
      {
        zh: '這個作品頁本身就是用它跑完的：spec、審設計、實作、QA 到部署',
        en: 'This very case study was built with it — spec, design review, implementation, QA and deploy',
      },
      {
        zh: '流程也用在它自己身上：四千多個測試案例，每次改動一樣要過閘門',
        en: 'It runs on its own process: over 4,000 test cases, and every change passes the same gate',
      },
    ],
    architecture: {
      zh: '左邊是多個 agent session（Claude Code、Codex），透過 MCP 工具連到中間的本機服務：看板、票號與 claim、交接筆記、任務鏈、merge 閘門、QA 回報，狀態存在 SQLite。右邊是外部：GitHub（PR 與 CI）、票務系統、雲端分享（Cloudflare Workers＋R2）、Windows 遠端 QA runner。',
      en: 'On the left, many agent sessions (Claude Code, Codex) connect over MCP to the local service in the middle: board, ticket numbers and claims, hand-off notes, task chains, the merge gate and QA reporting, with state in SQLite. On the right, the outside world: GitHub (PRs and CI), the ticket tracker, cloud sharing (Cloudflare Workers + R2) and a remote Windows QA runner.',
    },
  },
  highlights: [
    { zh: '多個 AI session 共用一份看板，票號與 claim 不撞', en: 'Many AI sessions share one board; tickets and claims never collide' },
    { zh: '沒有 PASS 證據就不能 merge 的閘門', en: 'A merge gate that requires evidence of a PASS' },
    { zh: '記憶體守門與 session 休眠，多個 session 同時跑也撐得住', en: 'Memory guard and session parking keep many parallel sessions alive' },
  ],
  links: [],
  disclosure: 'public',
  body: 'planet-window-seat',
  accent: '#FFE45C',
}
