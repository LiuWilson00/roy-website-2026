/**
 * EduCraft 數位教科書編輯平台 素材清單（MW-2）。
 * 擷取腳本：tools/capture/projects/educraft.mjs（next dev＋Playwright page.route 攔全部 /api，畫面全是為截圖寫的虛構教材）。
 * 事實表：docs/redesign/projects/educraft/facts.md。
 */
import type { ProjectMedia } from '../schema'

export const educraftMedia: ProjectMedia = {
  slug: 'educraft',
  coverId: 'editor-canvas',
  items: [
    {
      id: 'editor-canvas',
      kind: 'screenshot',
      src: '/media/projects/educraft/01-editor-canvas.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: 'EduCraft 畫布編輯器：中央是一頁「月相是怎麼形成的？」的自然課教材，地球被選取並浮出物件工具列，左側是圖案工具的形狀、顏色、邊框與透明度設定，下方是頁面縮圖列',
        en: 'EduCraft canvas editor: a science lesson page on moon phases in the centre with the Earth shape selected and its floating object toolbar, the shape tool drawer (shapes, fill, border, opacity) on the left and the page thumbnail strip below',
      },
      caption: {
        zh: '老師直接在畫布上排課本頁面：選取物件就帶出對應的工具與屬性',
        en: 'Teachers lay out textbook pages directly on a canvas; selecting an object brings up its tools and properties',
      },
      demoData: true,
    },
    {
      id: 'bookshelf',
      kind: 'screenshot',
      src: '/media/projects/educraft/02-bookshelf.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '教科書書櫃頁：上方切換數位教科書、共享教材、自編教材，下方依英語、自然科學等科目分排列出課本封面，每本可閱讀或建立自編版本',
        en: 'Textbook bookshelf: tabs for digital textbooks, shared and self-made materials, with covers grouped in rows by subject (English, Science) and actions to read a book or create a custom copy',
      },
      caption: {
        zh: '書櫃：依科目分組，從現成課本一鍵建立自編教材',
        en: 'Bookshelf grouped by subject; fork any textbook into your own material',
      },
      demoData: true,
    },
    {
      id: 'editor-templates',
      kind: 'screenshot',
      src: '/media/projects/educraft/03-editor-templates.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '編輯器的版型選擇視窗：九種頁面版型（單欄、兩欄、三欄、標題加多欄、格狀）以縮圖排成三乘三',
        en: 'Template picker in the editor: nine page layouts (single, two- and three-column, header plus columns, grids) shown as a three-by-three set of thumbnails',
      },
      caption: {
        zh: '九種版型，每個區塊是一張獨立的畫布',
        en: 'Nine layouts; every region is its own canvas',
      },
      demoData: true,
    },
    {
      id: 'preview',
      kind: 'screenshot',
      src: '/media/projects/educraft/04-preview.webp',
      width: 1920,
      height: 1200,
      frame: 'browser',
      alt: {
        zh: '閱讀模式：同一頁月相教材以唯讀方式滿版呈現，左邊是太陽光照射下月亮繞地球的八個位置，右邊是「想一想」與「觀察任務」',
        en: 'Reading mode: the same moon-phase page rendered read-only and full width, with the eight positions of the Moon around the Earth on the left and the "Think about it" and "Observation tasks" cards on the right',
      },
      caption: {
        zh: '閱讀模式：上課時看到的樣子',
        en: 'Reading mode: what the class sees',
      },
      demoData: true,
    },
    {
      id: 'flow-drag',
      kind: 'video',
      src: '/media/projects/educraft/05-flow-drag.mp4',
      poster: '/media/projects/educraft/05-flow-drag.poster.webp',
      width: 1600,
      height: 1000,
      frame: 'browser',
      alt: {
        zh: '錄影：在畫布編輯器裡按住地球圖形拖曳一圈再放回原位，物件工具列跟著移動',
        en: 'Video: dragging the Earth shape around the canvas and back to its place, with the object toolbar following it',
      },
      caption: {
        zh: '拖曳畫布上的物件',
        en: 'Dragging an object on the canvas',
      },
      demoData: true,
    },
  ],
  needsIllustration: false,
  illustrationBrief:
    '主題插圖（藍圖線稿）：一張 16:9 的「課本頁面」畫布，被虛線切成版型區塊（上方標題列＋下方兩欄）。畫布上有幾個線稿物件：一行標題文字、一個圓（周圍八個小半月沿虛線軌道排列，呼應月相教材）、一張圖片佔位框、一個播放鍵（影片嵌入）。其中一個物件處於選取狀態：八個控制點＋上方一條浮動工具列（五六個小圖示），旁邊拉尺寸標註線與數字。左側一排工具圖示（版型、文字、圖案、畫筆、圖片、影片、聲音、網頁），下方一列頁面縮圖（其中一張高亮）。資料流（data-step 5）：從被選取的物件拉一條虛線到右下角的「自動儲存」節點，再到「閱讀模式」的小螢幕；重點洋紅用在選取框。',
}
