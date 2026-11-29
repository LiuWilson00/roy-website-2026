/** 機庫的介面文案（MW-22）。零件／塗裝／顏色的名稱在 src/life/catalog.ts。 */
import type { Localized, PartSlot } from '../types'
import type { HangarTab } from './reducer'

const L = (zh: string, en: string): Localized => ({ zh, en })

export const S = {
  open: (name: string) => L(`打開 ${name} 的機庫`, `Open ${name}'s hangar`),
  openDefault: L('打開 IRIS 機庫', 'Open the IRIS hangar'),
  title: (name: string) => L(`${name} 的機庫`, `${name}'s Hangar`),
  titleDefault: L('IRIS 機庫', 'IRIS Hangar'),
  nameLabel: L('名字', 'Name'),
  tabs: L('改造項目', 'Customise'),
  tab: {
    paint: L('塗裝', 'Paint'),
    parts: L('零件', 'Parts'),
    glow: L('光色', 'Glow'),
    logbook: L('收集冊', 'Logbook'),
  } satisfies Record<HangarTab, Localized>,
  slot: {
    thruster: L('推進器', 'Thrusters'),
    antenna: L('天線', 'Antenna'),
    wing: L('翼板', 'Wings'),
    charm: L('掛件', 'Charm'),
  } satisfies Record<PartSlot, Localized>,
  glow: L('發光件', 'Glow'),
  trail: L('尾跡', 'Trail'),
  reset: L('還原預設', 'Reset'),
  resetConfirm: L('再按一次確認', 'Press again to confirm'),
  done: L('完成', 'Done'),
  close: L('關閉機庫', 'Close hangar'),
  locked: L('未解鎖', 'Locked'),
  fresh: L('新解鎖', 'New'),
  lockedHint: L('還沒解鎖。', 'Locked.'),
  allEggs: L('把這片宇宙的祕密全部找齊。', 'Find every secret out here.'),
  preview: L('旋轉預覽（左右方向鍵）', 'Rotate preview (left / right arrow keys)'),
  drag: L('拖曳旋轉', 'Drag to rotate'),
  hint: L('想幫我換個塗裝嗎？點我。', 'Fancy a new paint job? Click me.'),
  schematic: L('IRIS 側視線稿', 'IRIS side-view schematic'),
} as const
