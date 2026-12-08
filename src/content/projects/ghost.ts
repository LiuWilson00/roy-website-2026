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
    { zh: '讓擴充套件也能是原生程式：從架構決策到可運作的 runtime', en: 'Native-program add-ons: from the architecture decision to a working runtime' },
    { zh: '套件開發者工具鏈：開發、檢查、打包到發版', en: 'Add-on developer toolchain: develop, check, package and release' },
    { zh: '一鍵本機開發環境：不碰正式雲端也能跑完整服務', en: 'One-command local dev environment that runs the full stack without touching production' },
    { zh: '第一代上的展場互動 app 與製造業客戶的 PoC demo', en: 'On the first generation: an expo interactive app and a PoC demo for a manufacturing client' },
  ],
  stack: ['Electron', 'React', 'TypeScript', 'Rust', 'MCP', 'Docker'],
  metrics: [
    {
      value: '2',
      numeric: 2,
      label: { zh: '代產品：桌面 app → 平台＋擴充套件', en: 'product generations: desktop app → platform + add-ons' },
      source: `${FACTS}「哪些 repo」ghost-desktop 與 Agar`,
      confirmed: true,
    },
    {
      value: '7',
      numeric: 7,
      label: { zh: '週從第一行程式到 1.0 版（團隊）', en: 'weeks from first commit to 1.0 (team)' },
      source: `${FACTS}「規模數字」2026-10-09～11-29，package.json 1.0.70`,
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
          zh: '原本套件只能跑 Node。我起草並推到定案一份架構決策，讓套件也能是原生程式，並做出可運作的 runtime；套件一樣經過簽章、在系統沙盒裡執行。',
          en: 'Add-ons could only run on Node. I drafted and drove to acceptance an architecture decision for native-program add-ons and built a working runtime — still signed and sandboxed by the OS.',
        },
        mediaId: 'toolbox',
      },
      {
        title: { zh: '給套件開發者的工具鏈', en: 'A toolchain for add-on developers' },
        body: {
          zh: '一鍵啟動開發版、自動檢查、每個平台各打一包、發版腳本與 Rust SDK，讓套件從開發到發版一條龍。',
          en: 'One-command dev mode, automatic checks, per-platform packages, release scripts and a Rust SDK take an add-on from development to release.',
        },
        mediaId: 'settings-permissions',
      },
      {
        title: { zh: '整套雲端都能在本機跑', en: 'The whole cloud, running locally' },
        body: {
          zh: '雲端服務都能在本機的容器裡跑，新人一個指令就有完整開發環境，不用碰正式雲端。',
          en: 'The cloud services all run in local containers, so one command gives a new developer the full stack without touching production.',
        },
        mediaId: 'panel-chat',
      },
    ],
    outcome: [
      {
        zh: '原生程式套件的架構決策定案，runtime、簽章與打包流程到位',
        en: 'The native add-on decision was accepted, with the runtime, signing and packaging in place',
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
      zh: '桌面介面 → AI 工作迴圈 → 擴充套件（各自在沙盒裡）；帳號與模型走雲端服務。我負責擴充套件的原生 runtime 與開發工具。',
      en: 'Desktop interface → AI agent loop → add-ons (each sandboxed); accounts and models go through a cloud service. My parts: the native add-on runtime and developer tooling.',
    },
  },
  highlights: [
    { zh: '原生程式擴充套件 runtime', en: 'Native add-on runtime' },
    { zh: '套件開發、打包、發版工具鏈', en: 'Add-on dev, packaging and release toolchain' },
    { zh: '一鍵本機雲端開發環境', en: 'One-command local cloud dev environment' },
  ],
  links: [],
  disclosure: 'masked',
  body: 'planet-ghost',
  accent: '#C9B8FF',
}
