/**
 * Hanaline｜實境解謎／走讀設計系統（archive／小行星帶）的素材清單。事實表：docs/redesign/projects/hanaline/facts.md
 * 截圖來源：本機只起前端、API 全部 mock 的假資料，腳本 tools/capture/projects/hanaline-creator.mjs。
 * （公開登入頁的截圖因為頁尾有真實公司名，沒有收。）
 */
import type { ProjectMedia } from '../schema'

export const hanalineMedia: ProjectMedia = {
  slug: 'hanaline',
  coverId: 'node-graph',
  items: [
    {
      id: 'game-list',
      kind: 'screenshot',
      src: '/media/projects/hanaline/11-game-list.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '創作者後台的遊戲列表', en: 'Creator dashboard listing puzzle games' },
      demoData: true,
    },
    {
      id: 'chapter-flow',
      kind: 'screenshot',
      src: '/media/projects/hanaline/12-chapter-flow.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '以節點圖編排章節順序', en: 'Chapter flow arranged as a node graph' },
      demoData: true,
    },
    {
      id: 'node-graph',
      kind: 'screenshot',
      src: '/media/projects/hanaline/13-node-graph.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '章節內的劇情與答題分支節點圖', en: 'Story and quiz branching graph inside a chapter' },
      demoData: true,
    },
    {
      id: 'story-editor',
      kind: 'screenshot',
      src: '/media/projects/hanaline/14-story-editor.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '劇情編輯器與文字轉語音設定', en: 'Story editor with text-to-speech settings' },
      demoData: true,
    },
    {
      id: 'qa-editor',
      kind: 'screenshot',
      src: '/media/projects/hanaline/15-qa-editor.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: { zh: '答題關卡編輯與手機預覽', en: 'Quiz editor with live phone preview' },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '畫面主體是節點流程圖：5–6 個圓角節點（起點、謎題、地點、語音、終點）用連線串起，其中一個節點展開成手機外框顯示題目；旁邊一個地圖圖釘與聲波圖示，虛線表示玩家在現場的移動路線。',
}
