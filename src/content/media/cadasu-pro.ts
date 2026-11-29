/**
 * 範例素材清單（MW-1 寫的格式示範）。MW-2 換成真的素材。
 * 檔案放 public/media/projects/cadasu-pro/，規格見 docs/redesign/DESIGN.md §8。
 */
import type { ProjectMedia } from '../schema'

export const cadasuProMedia: ProjectMedia = {
  slug: 'cadasu-pro',
  coverId: 'placeholder',
  items: [
    {
      id: 'placeholder',
      kind: 'illustration',
      src: '/media/projects/cadasu-pro/placeholder.svg',
      width: 1600,
      height: 1000,
      frame: 'desktop',
      alt: { zh: '佔位插圖：工程圖線框', en: 'Placeholder illustration: engineering drawing wireframe' },
      demoData: true,
    },
  ],
  needsIllustration: true,
  illustrationBrief: '（示範）工程圖線框被掃描、標註尺寸逐一亮起的描線動畫。MW-2 依實際畫面改寫。',
}
