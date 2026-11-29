import type { ProjectMedia } from '../schema'

export const bocchiRockMedia: ProjectMedia = {
  slug: 'bocchi-rock',
  items: [],
  needsIllustration: true,
  illustrationBrief:
    '主體是一塊「段落 × 音軌」的編曲板：橫向是 verse／chorus 兩個段落格，縱向四條音軌（鼓、和弦墊、Bass、主唱），每軌左邊有音量與聲相推桿、M／S 小方鈕。主唱軌的格子裡有一段波形，其中一小節上插著一面小旗子（走音標記，用 magenta 脈動）。板子左側是段落譜：和弦 C G Am F 排在兩行歌詞上方。畫面上方一個麥克風圖示發出聲波虛線，流進一個語音助理節點，再分出三條虛線到「找 key」「數拍」「放伴奏」三個背景任務方塊（等角方塊）。右下角一個小視窗裡是戴耳機的 lo-fi 女孩線稿。標註：BPM 92、4/4、-14 LUFS。動畫順序：格線 → 板子輪廓 → 推桿與波形 → 和弦與標註 → 聲波資料流與旗子脈動。',
}
