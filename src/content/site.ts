/**
 * 各區域的標題文案、Hero／About／Contact 文字、IRIS 台詞。擁有者：MW-5。
 * 寫法原則：docs/redesign/content-strategy.md（讀者是發案者與面試官；具體、短句、不編數字）。
 * 「7 年」以 104 履歷定稿為準（2026-12-07，見 resume.json profile.years）；「合作型態」待使用者確認（content-todo.md）。
 */
import type { SiteCopy } from './schema'

export const site: SiteCopy = {
  status: 'ready',
  hero: {
    name: 'ROY LIU',
    role: { zh: '資深軟體工程師', en: 'Senior Software Engineer' },
    headline: {
      zh: '把模糊的需求，做成能上線的產品。',
      en: 'I turn fuzzy requirements into software that ships.',
    },
    sub: {
      zh: '7 年全端經驗，近年專注 AI agent 系統與雲端架構。做過製造業 AI 產品、遊戲前端、KYC Web SDK 與跨平台 App；前端、後端到部署，一個人接得起來。',
      en: 'Seven years of full-stack work, now focused on AI agent systems and cloud architecture — manufacturing AI, game front ends, a KYC web SDK and cross-platform apps. Front end, back end and deployment, end to end.',
    },
    cta: { zh: '開始航行', en: 'Begin the voyage' },
  },
  about: {
    paragraphs: [
      {
        zh: '我是劉為（Roy），在台北的全端工程師。2018 年從政府機關的差勤系統起步，之後帶過 5–8 人的前端團隊，做過 KYC 身分驗證 SDK、即時遊戲前端與品牌官網。',
        en: 'I\'m Wei "Roy" Liu, a full-stack engineer in Taipei. I started in 2018 on a government HR system, then led a 5–8 person frontend team and built a KYC identity SDK, real-time game front ends and brand sites.',
      },
      {
        zh: '現在是巴涼科技的主任軟體工程師，負責製造業 AI 產品（CADASU 桌面版與雲端版、桌面 AI 代理 Ghost）的系統架構、AWS 基礎設施與 AI 輔助開發流程。同時以熊熊幹大事的長期技術夥伴身分，交付記帳平台、3D 線上策展與實境解謎等客戶產品。',
        en: 'Today I\'m a lead software engineer at Baliang Technology, owning the system architecture, AWS infrastructure and AI-assisted development workflow of manufacturing AI products — CADASU (desktop and cloud) and Ghost, a desktop AI agent. As a long-term tech partner at bear_dobigthings, I also ship client products — an accounting platform, a 3D exhibition platform and a puzzle-game builder.',
      },
      {
        zh: '我習慣先寫規格、講清楚每一步怎麼驗收，再用 AI 協作把開發、測試與 QA 串成一條線。對發案者，這代表進度看得到、程式交得出去也接得下去；對團隊，這代表決策有紀錄、改動有測試。',
        en: 'I write the spec first, agree on how each step will be accepted, then use AI-assisted workflows to chain development, testing and QA. For clients that means visible progress and code someone else can maintain; for teams it means recorded decisions and tested changes.',
      },
    ],
    facts: [
      { label: { zh: '年資', en: 'Experience' }, value: { zh: '7 年（2018 起）', en: '7 years (since 2018)' } },
      { label: { zh: '所在地', en: 'Based in' }, value: { zh: '台北', en: 'Taipei, Taiwan' } },
      { label: { zh: '專長', en: 'Focus' }, value: { zh: '全端、AI agent、雲端架構', en: 'Full-stack, AI agents, cloud architecture' } },
      { label: { zh: '合作型態', en: 'Open to' }, value: { zh: '全職・專案合作', en: 'Full-time · project work' } },
      { label: { zh: '語言', en: 'Languages' }, value: { zh: '中文（母語）・英文', en: 'Mandarin (native) · English' } },
    ],
  },
  sectors: {
    launch: {
      title: { zh: '啟航', en: 'Launch' },
      lead: {
        zh: '一趟由探測器 IRIS 領航的航程：經歷、技能、作品，最後是聯絡方式。',
        en: 'A voyage guided by the probe IRIS: experience, skills, work — and how to reach me.',
      },
      guideLine: { zh: '系統上線，我是 IRIS。', en: 'Systems online. I am IRIS.' },
    },
    origin: {
      title: { zh: '母星：關於我', en: 'Origin: About' },
      lead: {
        zh: '我是誰、怎麼工作，以及我在意的五件事。',
        en: 'Who I am, how I work, and the five things I care about.',
      },
      guideLine: { zh: '母星到了，一切從這裡出發。', en: 'Home planet. Everything starts here.' },
    },
    trail: {
      title: { zh: '航跡：經歷', en: 'Trail: Experience' },
      lead: {
        zh: '2018 到現在：政府系統、遊戲與金融前端、KYC SDK，到製造業 AI。',
        en: 'From 2018 to now: government systems, gaming and fintech front ends, a KYC SDK, and AI for manufacturing.',
      },
      guideLine: { zh: '沿著航標，看他走過的路。', en: 'Follow the beacons along his path.' },
    },
    constellation: {
      title: { zh: '星座：技能', en: 'Constellation: Skills' },
      lead: {
        zh: '前端、後端、雲端、AI 四個星座；每顆星都在真的專案裡用過。',
        en: 'Four constellations — frontend, backend, cloud and AI. Every star has been used in a real project.',
      },
      guideLine: { zh: '每顆星都是一項實戰技術。', en: 'Every star is a battle-tested skill.' },
    },
    works: {
      title: { zh: '作品星系', en: 'Works' },
      lead: {
        zh: '八顆星球，八個近期作品：問題是什麼、我負責哪一塊、怎麼做、結果如何。',
        en: 'Eight planets, eight recent projects: the problem, my part, the approach, the result.',
      },
      guideLine: { zh: '準備曲速，前方是作品星系。', en: 'Engaging warp. Works galaxy ahead.' },
    },
    belt: {
      title: { zh: '小行星帶：歷年專案', en: 'Archive Belt' },
      lead: {
        zh: '更多做過的東西：接案、個人作品與早期專案，一顆石頭一個。',
        en: 'More of what I\'ve built — client work, side projects and earlier products, one rock each.',
      },
      guideLine: { zh: '減速，這裡每顆石頭都有故事。', en: 'Slowing down. Every rock has a story.' },
    },
    signal: {
      title: { zh: '訊號站：聯絡', en: 'Signal: Contact' },
      lead: {
        zh: '有專案或職缺想聊？留個訊號，通常一兩天內回覆。',
        en: 'Have a project or a role in mind? Send a signal — I usually reply within a day or two.',
      },
      guideLine: { zh: '已靠港，訊號通道開啟。', en: 'Docked. Signal channel open.' },
    },
  },
  contact: {
    headline: {
      zh: '一起把下一個產品做出來。',
      en: 'Let\'s build your next product.',
    },
    note: {
      zh: '可談全職職缺與專案合作（網頁、桌面與行動 App、AI 應用）。來信請附上目標、時程與現況，我會回覆可行的做法與估時。',
      en: 'Open to full-time roles and project work (web, desktop and mobile apps, AI features). Share your goal, timeline and current state, and I\'ll reply with an approach and an estimate.',
    },
  },
}
