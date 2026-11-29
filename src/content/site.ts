/**
 * 各區域的標題文案、Hero／About／Contact 文字、IRIS 台詞。擁有者：MW-5。
 * 現在是 MW-1 放的佔位字（status: 'draft'），讓區域票有東西可以排版。
 */
import type { SiteCopy } from './schema'

export const site: SiteCopy = {
  status: 'draft',
  hero: {
    name: 'ROY LIU',
    role: { zh: '軟體工程師', en: 'Software Engineer' },
    headline: { zh: '（待 MW-5）主標語', en: '(MW-5) Headline' },
    sub: { zh: '（待 MW-5）副標：能替對方做到什麼', en: '(MW-5) What I can deliver for you' },
    cta: { zh: '開始航行', en: 'Begin the voyage' },
  },
  about: {
    paragraphs: [{ zh: '（待 MW-5）關於我', en: '(MW-5) About me' }],
    facts: [],
  },
  sectors: {
    launch: {
      title: { zh: '啟航', en: 'Launch' },
      lead: { zh: '（待 MW-5）', en: '(MW-5)' },
      guideLine: { zh: '系統上線，我是 IRIS。', en: 'Systems online. I am IRIS.' },
    },
    origin: {
      title: { zh: '母星：關於我', en: 'Origin: About' },
      lead: { zh: '（待 MW-5）', en: '(MW-5)' },
    },
    trail: {
      title: { zh: '航跡：經歷', en: 'Trail: Experience' },
      lead: { zh: '（待 MW-5）', en: '(MW-5)' },
    },
    constellation: {
      title: { zh: '星座：技能', en: 'Constellation: Skills' },
      lead: { zh: '（待 MW-5）', en: '(MW-5)' },
    },
    works: {
      title: { zh: '作品星系', en: 'Works' },
      lead: { zh: '（待 MW-5）', en: '(MW-5)' },
    },
    belt: {
      title: { zh: '小行星帶：歷年專案', en: 'Archive Belt' },
      lead: { zh: '（待 MW-5）', en: '(MW-5)' },
    },
    signal: {
      title: { zh: '訊號站：聯絡', en: 'Signal: Contact' },
      lead: { zh: '（待 MW-5）', en: '(MW-5)' },
    },
  },
  contact: {
    headline: { zh: '（待 MW-5）', en: '(MW-5)' },
    note: { zh: '（待 MW-5）', en: '(MW-5)' },
  },
}
