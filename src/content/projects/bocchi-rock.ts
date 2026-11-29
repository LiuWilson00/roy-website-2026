/**
 * 用講的做歌 App（archive）。事實來源：docs/redesign/projects/bocchi-rock/facts.md。
 */
import type { Project } from '../schema'

export const bocchiRock: Project = {
  slug: 'bocchi-rock',
  tier: 'archive',
  order: 50,
  status: 'ready',
  title: { zh: "用講的做歌 App", en: "Talk-to-Make-a-Song App" },
  tagline: { zh: "跟語音助理說想 cover 哪首歌，它帶你一段段錄成 demo", en: "Tell a voice assistant which song to cover; it guides you section by section to a demo" },
  category: 'ai',
  period: { start: '2026-10', end: '2026-10' },
  role: { zh: "發想與主要開發者", en: "Creator and lead developer" },
  responsibilities: [
    { zh: "語音 agent、錄音引導、音軌與混音介面", en: "Voice agent, guided recording, tracks and mixer UI" },
    { zh: "規格、評測腳本與打包", en: "Specs, evaluation scripts and packaging" },
  ],
  stack: ['Electron', 'TypeScript', 'React', 'Tone.js'],
  metrics: [],
  highlights: [
    { zh: "語音引導錄音：預備小節、先放前兩小節、節拍器", en: "Voice-guided recording with count-ins, pre-roll and click" },
    { zh: "歌詞＋和弦對齊的段落譜與混音台", en: "Lyric + chord charts aligned by section, with a mixer" },
    { zh: "lo-fi 吉祥物狀態窗", en: "A lo-fi mascot status window" },
  ],
  links: [],
  disclosure: 'masked',
}
