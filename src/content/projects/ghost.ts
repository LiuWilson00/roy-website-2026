/**
 * Ghost（第一代 Ghost Desktop → 第二代宿主平台 Agar）。事實來源：docs/redesign/projects/ghost/facts.md。
 * 地雷：使用者是「貢獻者」不是主要作者；產品規則不對外講架構細節、模型與供應商，
 * 所以這裡不寫模型／供應商名稱與內部模組代號（Petri／Culture）；客戶 PoC 只寫「某製造業客戶」；
 * 加工分析 app（shifu）不是他寫的，只當背景。
 */
import type { Project } from '../schema'

const FACTS = 'docs/redesign/projects/ghost/facts.md'

export const ghost: Project = {
  slug: 'ghost',
  tier: 'featured',
  order: 30,
  status: 'ready',
  title: { zh: 'Ghost 桌面 AI 代理', en: 'Ghost Desktop AI Agent' },
  tagline: {
    zh: '住在桌面角落的 AI 代理，交代一句話，交回真的檔案',
    en: 'An AI agent in the corner of your desktop: ask in a sentence, get real files back',
  },
  category: 'ai',
  period: { start: '2026-11', end: 'present' },
  experienceId: 'cadasu',
  audience: {
    zh: '在 macOS／Windows 上處理報價、工程圖與文件的辦公室人員',
    en: 'Office staff on macOS/Windows who handle quotes, drawings and documents',
  },
  role: {
    zh: '團隊成員（功能貢獻者）：擴充平台的執行環境與開發者工具',
    en: 'Team member (feature contributor): extension runtime and developer tooling',
  },
  responsibilities: [
    {
      zh: '擴充套件（add-on）的原生執行檔 runtime：從架構決策紀錄起草到實作、簽章與平台檢查',
      en: 'Native-binary runtime for add-ons: from drafting the architecture decision record to implementation, signing and platform checks',
    },
    {
      zh: '套件開發者工具鏈：開發版連結模式、檢查、每平台打包與發版腳本、Rust SDK',
      en: 'Add-on developer toolchain: dev link mode, checks, per-platform packaging and release scripts, a Rust SDK',
    },
    {
      zh: '本機雲端替身與一鍵開發環境：雲端 worker、帳號、模型閘道都能在本機跑',
      en: 'Local cloud stand-ins and a one-command dev environment: cloud workers, accounts and the model gateway all run locally',
    },
    {
      zh: '第一代上的展場互動 app 與一個製造業客戶的 PoC 整條 demo',
      en: 'On the first generation: an expo interactive app and an end-to-end PoC demo for a manufacturing client',
    },
  ],
  stack: ['Electron', 'React', 'TypeScript', 'Rust', 'MCP', 'Docker', 'AWS'],
  metrics: [
    {
      value: '13',
      numeric: 13,
      label: { zh: '合併進產品的 PR', en: 'PRs merged into the product' },
      source: `${FACTS}「我的角色」git log --author=royliu1992 --merges`,
      confirmed: true,
    },
    {
      value: '+8,144',
      numeric: 8144,
      label: { zh: '我在平台 repo 新增的程式行數', en: 'Lines I added to the platform repo' },
      source: `${FACTS}「規模數字」git log --shortstat 加總`,
      confirmed: true,
    },
    {
      value: '',
      label: { zh: '安裝數／使用者數', en: 'Installs / users' },
      source: `${FACTS}「規模數字」：待確認`,
      confirmed: false,
    },
  ],
  story: {
    problem: {
      zh: '辦公室的人整天在 email、工程圖、資料夾、ERP 之間搬資料；一般聊天式 AI 要你把東西貼過去再貼回來。Ghost 讓人在原本的工作環境裡交代一句話，成果是可編輯的文件與實際檔案。產品長大後，專業功能拆成各自發版的擴充套件，平台要確保套件拿不到使用者其他的檔案。',
      en: 'Office workers shuttle data between email, drawings, folders and the ERP all day, and chat-style AI makes them copy things in and out. Ghost takes one sentence in the place you already work and hands back editable documents and real files. As the product grew, specialist features became separately released add-ons, and the platform had to guarantee an add-on can\'t touch the user\'s other files.',
    },
    approach: [
      {
        title: { zh: '同一個產品的兩代', en: 'Two generations of one product' },
        body: {
          zh: '第一代是單一桌面 app：滑過小鬼就能打字、雙擊用說的，它看當下的視窗、自己選工具做完。第二代改成「宿主平台＋可獨立發版的擴充套件」，背景同時處理多件工作，會改東西的動作一律先問人。我在兩代都有提交，主力在第二代的平台層。',
          en: 'Gen 1 was a single desktop app: hover the ghost to type, double-click to talk; it reads the current window and picks its own tools. Gen 2 became a host platform plus independently released add-ons, running several jobs in the background and always asking before anything that changes data. I contributed to both, mostly to Gen 2\'s platform layer.',
        },
        mediaId: 'desk-ghost',
      },
      {
        title: { zh: '讓擴充套件也能是原生執行檔', en: 'Native binaries as first-class add-ons' },
        body: {
          zh: '原本套件只能跑 Node。我起草並推到定案一份架構決策紀錄，讓套件也能是原生執行檔，並做出 runtime 試作：版本底線、macOS 隔離屬性檢查、Windows 簽章政策都納入，套件一樣是簽章壓縮包、在作業系統沙盒裡跑。',
          en: 'Add-ons could only run on Node. I drafted and drove to acceptance an architecture decision record for add-ons shipped as native binaries, then prototyped the runtime — with minimum versions, macOS quarantine checks and a Windows code-signing policy — still as signed packages running inside the OS sandbox.',
        },
        mediaId: 'toolbox',
      },
      {
        title: { zh: '給套件開發者的工具鏈', en: 'A toolchain for add-on developers' },
        body: {
          zh: '開發版連結模式與一鍵啟動、檢查原生執行檔、每平台打一顆壓縮包、發版腳本支援 Cargo；Rust SDK 的型別從共用契約產生，契約過期 CI 就擋。',
          en: 'Dev link mode with one-command startup, native-binary checks, one package per platform, release scripts that understand Cargo; the Rust SDK\'s types are generated from shared contracts and CI fails when they drift.',
        },
        mediaId: 'settings-permissions',
      },
      {
        title: { zh: '整套雲端都能在本機跑', en: 'The whole cloud, running locally' },
        body: {
          zh: '雲端 worker 改跑本機 docker 容器、帳號接本機資料庫、模型閘道可選來源，新人一個指令就有完整開發環境，不用碰正式雲端。',
          en: 'Cloud workers run as local Docker containers, accounts use a local database, and the model gateway can switch sources — one command gives a new developer the full stack without touching production.',
        },
        mediaId: 'panel-chat',
      },
    ],
    outcome: [
      {
        zh: '原生執行檔套件的架構決策定案，runtime 試作、簽章與打包流程到位',
        en: 'The native-binary add-on decision was accepted, with a working runtime prototype plus signing and packaging in place',
      },
      {
        zh: '套件從開發、檢查、打包到發版有一條完整的工具鏈',
        en: 'Add-ons now have one toolchain from development and checks to packaging and release',
      },
      {
        zh: '本機開發環境不依賴正式雲端，降低開發與測試門檻',
        en: 'Local development no longer depends on the production cloud',
      },
    ],
    architecture: {
      zh: '四格：桌面介面（Electron，拿不到模型金鑰）→ Agent 工作迴圈（背景工作、操作確認）→ 套件管理器（多個簽章套件，各自在 OS 沙盒裡，經 MCP stdio 接上）→ 雲端閘道（帳號、模型轉接、計量）。我負責的部分標亮：套件管理器裡的原生 runtime 與打包流程、本機版的雲端閘道與 worker。',
      en: 'Four boxes: desktop interface (Electron, never sees model keys) → agent loop (background jobs, action approvals) → add-on manager (several signed add-ons, each in an OS sandbox, connected over MCP stdio) → cloud gateway (accounts, model routing, metering). Highlight my parts: the native runtime and packaging inside the add-on manager, and the local stand-ins for the gateway and workers.',
    },
  },
  highlights: [
    { zh: '原生執行檔擴充套件 runtime', en: 'Native-binary add-on runtime' },
    { zh: '套件開發、打包、發版工具鏈', en: 'Add-on dev, packaging and release toolchain' },
    { zh: '一鍵本機雲端開發環境', en: 'One-command local cloud dev environment' },
  ],
  links: [],
  disclosure: 'masked',
  body: 'planet-ghost',
  accent: '#C9B8FF',
}
