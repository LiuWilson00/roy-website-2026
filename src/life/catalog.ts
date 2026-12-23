/**
 * 宇宙生態的清單（LIFE.md §2–§5 的程式來源）：居民、IRIS 零件與塗裝、彩蛋。
 * 擁有者：MW-19（凍結）。MW-20 照 `model` 產資產、MW-21 照 `RESIDENTS` 生居民、MW-22 照 `PARTS`／`PAINTS`／`GLOWS`
 * 做機庫、MW-23 照 `EGGS` 做彩蛋。文案要改先在板上說，由 MW-24 收。
 */
import type {
  CreatureKind,
  EggDef,
  EggId,
  GlowDef,
  IrisAppearance,
  LocalKind,
  PaintDef,
  PartDef,
  PartSlot,
  ResidentDef,
  ResidentKind,
  UnlockId,
} from './types'

const card = (kind: ResidentKind) => `/models/life/cards/${kind}.webp`

/* ───────────────────────── 居民 ───────────────────────── */

export const RESIDENTS: readonly ResidentDef[] = [
  // ── 背景交通
  {
    kind: 'hauler',
    group: 'ship',
    name: { zh: '貨船', en: 'Hauler' },
    blurb: { zh: '拖著一串貨櫃，永遠走最省油的航道。', en: 'Tows a string of containers along the cheapest lane.' },
    sectors: ['origin', 'trail', 'works', 'belt', 'signal'],
    layers: ['far', 'mid'],
    behavior: 'lane',
    cursor: 'none',
    pokeable: true,
    count: { high: 14, mid: 7, low: 2 },
    lines: [
      { zh: '借過，載重中。', en: 'Coming through. Heavy load.' },
      { zh: '下一站：訊號站。', en: 'Next stop: Signal Station.' },
    ],
    model: { pack: 'ships', node: 'Hauler', clips: ['Hauler.cruise', 'Hauler.flash'], maxTris: 8800 },
    card: card('hauler'),
  },
  {
    kind: 'scout',
    group: 'ship',
    name: { zh: '偵察機', en: 'Scout' },
    blurb: { zh: '又小又快，最愛超車，超完還會閃兩下燈。', en: 'Small and quick. Overtakes, then flashes twice.' },
    sectors: ['trail', 'constellation', 'works', 'belt'],
    layers: ['mid', 'near', 'far'],
    behavior: 'lane',
    cursor: 'curious',
    pokeable: true,
    count: { high: 8, mid: 4, low: 1 },
    lines: [
      { zh: '跟得上嗎？', en: 'Keep up?' },
      { zh: '前方航道淨空。', en: 'Lane ahead is clear.' },
    ],
    model: { pack: 'ships', node: 'Scout', clips: ['Scout.cruise', 'Scout.flash', 'Scout.roll'], maxTris: 4000 },
    card: card('scout'),
  },
  {
    kind: 'tender',
    group: 'ship',
    name: { zh: '補給艦', en: 'Tender' },
    blurb: { zh: '圓滾滾的油罐，哪裡有人停靠就往哪裡去。', en: 'A round tanker that follows whoever is docking.' },
    sectors: ['launch', 'origin', 'belt', 'signal'],
    layers: ['mid', 'far'],
    behavior: 'patrol',
    cursor: 'none',
    pokeable: true,
    count: { high: 3, mid: 2, low: 1 },
    lines: [
      { zh: '要加滿嗎？', en: 'Fill her up?' },
      { zh: '補給完成，一路順風。', en: 'Topped up. Safe travels.' },
    ],
    model: { pack: 'ships', node: 'Tender', clips: ['Tender.cruise', 'Tender.flash'], maxTris: 9400 },
    card: card('tender'),
  },
  {
    kind: 'ark',
    group: 'ship',
    name: { zh: '殖民船', en: 'Ark' },
    blurb: { zh: '很遠、很大、很慢。船身的窗一格一格亮著。', en: 'Far, huge and slow. Its windows glow row by row.' },
    sectors: ['origin', 'constellation', 'signal'],
    layers: ['far'],
    behavior: 'lane',
    cursor: 'none',
    pokeable: false,
    count: { high: 1, mid: 1, low: 1 },
    model: { pack: 'ships', node: 'Ark', clips: ['Ark.cruise'], maxTris: 6400 },
    card: card('ark'),
  },

  // ── 外星生物
  {
    kind: 'whale',
    group: 'creature',
    name: { zh: '星鯨', en: 'Star Whale' },
    blurb: { zh: '住在星雲裡，游過時星座會跟著亮一下。', en: 'Lives in the nebula. Constellations brighten as it passes.' },
    sectors: ['constellation'],
    layers: ['mid'],
    behavior: 'drift',
    cursor: 'curious',
    pokeable: true,
    count: { high: 1, mid: 1, low: 1 },
    model: { pack: 'creatures', node: 'Whale', clips: ['Whale.swim', 'Whale.sing', 'Whale.turn'], maxTris: 7000 },
    card: card('whale'),
  },
  {
    kind: 'jelly',
    group: 'creature',
    name: { zh: '光水母', en: 'Glow Jelly' },
    blurb: { zh: '一張一縮地漂，游標靠太近會嚇到縮起來。', en: 'Pulses along. Shrinks away if the cursor gets too close.' },
    sectors: ['origin', 'constellation', 'belt'],
    layers: ['mid', 'far'],
    behavior: 'drift',
    cursor: 'flee',
    pokeable: true,
    count: { high: 12, mid: 6, low: 2 },
    model: { pack: 'creatures', node: 'Jelly', clips: ['Jelly.pulse', 'Jelly.startle'], maxTris: 1600 },
    card: card('jelly'),
  },
  {
    kind: 'plankton',
    group: 'creature',
    name: { zh: '螢游群', en: 'Glow Plankton' },
    blurb: { zh: '幾百顆會發光的小點，喜歡追著游標跑。', en: 'Hundreds of glowing specks that chase the cursor.' },
    sectors: ['trail', 'belt', 'signal'],
    layers: ['mid'],
    behavior: 'swarm',
    cursor: 'attract',
    pokeable: true,
    // 這裡的數量是「群」；每群的顆數見 LIFE.md §2.3（high 220／mid 120／low 60）
    count: { high: 3, mid: 2, low: 1 },
    model: null,
    card: card('plankton'),
  },
  {
    kind: 'pip',
    group: 'creature',
    name: { zh: '皮普', en: 'Pip' },
    blurb: { zh: '好奇的小傢伙，會偷偷跟在 IRIS 後面。別嚇牠。', en: 'A curious little thing that tails IRIS. Do not scare it.' },
    sectors: ['trail', 'constellation', 'works', 'belt'],
    layers: ['near'],
    behavior: 'tag-along',
    cursor: 'curious',
    pokeable: true,
    count: { high: 1, mid: 1, low: 1 },
    lines: [{ zh: '（嗶？）', en: '(beep?)' }],
    model: { pack: 'creatures', node: 'Pip', clips: ['Pip.hover', 'Pip.peek', 'Pip.dash'], maxTris: 1400 },
    card: card('pip'),
  },

  // ── 在地居民：作品星球
  {
    kind: 'survey-drone',
    group: 'local',
    name: { zh: '測繪無人機', en: 'Survey Drone' },
    blurb: { zh: '繞著藍圖行星量尺寸，量完一圈再量一圈。', en: 'Measures the blueprint planet, lap after lap.' },
    sectors: ['works'],
    body: 'planet-cadasu-pro',
    layers: ['mid'],
    behavior: 'orbit',
    cursor: 'curious',
    pokeable: true,
    count: { high: 3, mid: 2, low: 1 },
    lines: [
      { zh: '公差 ±0.02，合格。', en: 'Tolerance ±0.02. Pass.' },
      { zh: '這張圖我找得到。', en: 'I can find that drawing.' },
    ],
    model: { pack: 'locals', node: 'SurveyDrone', clips: ['SurveyDrone.scan'], maxTris: 1400 },
    card: card('survey-drone'),
  },
  {
    kind: 'sync-shuttle',
    group: 'local',
    name: { zh: '同步梭', en: 'Sync Shuttle' },
    blurb: { zh: '在雙星之間來回，把資料從這顆搬到那顆。', en: 'Shuttles data back and forth between the twin planets.' },
    sectors: ['works'],
    body: 'planet-cadasu-saas',
    layers: ['mid'],
    behavior: 'shuttle',
    cursor: 'none',
    pokeable: true,
    count: { high: 2, mid: 1, low: 1 },
    lines: [
      { zh: '同步完成，零衝突。', en: 'Synced. Zero conflicts.' },
      { zh: '雲端那邊收到了。', en: 'The cloud has it.' },
    ],
    model: { pack: 'locals', node: 'SyncShuttle', clips: [], maxTris: 1200 },
    card: card('sync-shuttle'),
  },
  {
    kind: 'wisp',
    group: 'local',
    name: { zh: '幽靈光點', en: 'Wisp' },
    blurb: { zh: '霧裡忽明忽暗的光。你一靠近它就躲，走開又回來。', en: 'Lights in the mist. They hide when you look, then return.' },
    sectors: ['works'],
    body: 'planet-ghost',
    layers: ['mid'],
    behavior: 'flicker',
    cursor: 'flee',
    pokeable: true,
    count: { high: 9, mid: 5, low: 2 },
    lines: [
      { zh: '我一直都在，只是透明。', en: 'Always here. Just transparent.' },
      { zh: '需要幫忙就叫我。', en: 'Call me when you need a hand.' },
    ],
    model: null,
    card: card('wisp'),
  },
  {
    kind: 'lantern-ferry',
    group: 'local',
    name: { zh: '燈籠接駁艇', en: 'Lantern Ferry' },
    blurb: { zh: '掛著暖燈的小艇，一戶一戶接送住戶。', en: 'A warm-lit ferry carrying residents door to door.' },
    sectors: ['works'],
    body: 'planet-ceg-community',
    layers: ['mid'],
    behavior: 'orbit',
    cursor: 'none',
    pokeable: true,
    count: { high: 4, mid: 2, low: 1 },
    lines: [
      { zh: '包裹到了，請簽收。', en: 'Parcel arrived. Please sign.' },
      { zh: '今晚社區有公告喔。', en: 'There is a notice tonight.' },
    ],
    model: { pack: 'locals', node: 'LanternFerry', clips: [], maxTris: 1400 },
    card: card('lantern-ferry'),
  },
  {
    kind: 'ring-butler',
    group: 'local',
    name: { zh: '環帶管家', en: 'Ring Butler' },
    blurb: { zh: '沿著金色行星環滑行，把每一粒冰晶擦亮。', en: 'Skates the golden ring, polishing every ice grain.' },
    sectors: ['works'],
    body: 'planet-shangliu',
    layers: ['mid'],
    behavior: 'orbit',
    cursor: 'none',
    pokeable: true,
    count: { high: 2, mid: 1, low: 1 },
    lines: [
      { zh: '已為您預約完成。', en: 'Your booking is confirmed.' },
      { zh: '這一圈，一塵不染。', en: 'This ring is spotless.' },
    ],
    model: { pack: 'locals', node: 'RingButler', clips: [], maxTris: 1200 },
    card: card('ring-butler'),
  },
  {
    kind: 'ledger-freighter',
    group: 'local',
    name: { zh: '帳本運輸艦', en: 'Ledger Freighter' },
    blurb: { zh: '後面拖著一長串單據，每一張都對過帳。', en: 'Trails a long ribbon of receipts, every one reconciled.' },
    sectors: ['works'],
    body: 'planet-laushu',
    layers: ['mid'],
    behavior: 'orbit',
    cursor: 'none',
    pokeable: true,
    count: { high: 1, mid: 1, low: 1 },
    lines: [
      { zh: '借貸平衡，可以出航。', en: 'Books balanced. Cleared to sail.' },
      { zh: '這張單，我對過了。', en: 'That slip is reconciled.' },
    ],
    model: { pack: 'locals', node: 'LedgerFreighter', clips: [], maxTris: 1600 },
    card: card('ledger-freighter'),
  },
  {
    kind: 'exhibit-buoy',
    group: 'local',
    name: { zh: '展覽浮標', en: 'Exhibit Buoy' },
    blurb: { zh: '漂在展間行星外的導覽浮標，點了會轉過來介紹。', en: 'Guide buoys outside the gallery planet. Tap one for a tour.' },
    sectors: ['works'],
    body: 'planet-virsody',
    layers: ['mid'],
    behavior: 'moor',
    cursor: 'curious',
    pokeable: true,
    count: { high: 5, mid: 3, low: 1 },
    lines: [
      { zh: '下一個展間，請往這走。', en: 'Next room, this way.' },
      { zh: '請勿觸摸展品。我除外。', en: 'Do not touch the exhibits. Except me.' },
    ],
    model: { pack: 'locals', node: 'ExhibitBuoy', clips: ['ExhibitBuoy.turn'], maxTris: 1000 },
    card: card('exhibit-buoy'),
  },
  {
    kind: 'link-courier',
    group: 'local',
    name: { zh: '節點信使', en: 'Link Courier' },
    blurb: { zh: '在節點之間跳來跳去，一跳就是一次點擊。', en: 'Hops from node to node. Every hop is a click.' },
    sectors: ['works'],
    body: 'planet-hypelink',
    layers: ['mid'],
    behavior: 'hop',
    cursor: 'attract',
    pokeable: true,
    count: { high: 6, mid: 3, low: 1 },
    lines: [
      { zh: '連結已送達。', en: 'Link delivered.' },
      { zh: '點我，我就跳。', en: 'Click me and I hop.' },
    ],
    model: null,
    card: card('link-courier'),
  },
  {
    kind: 'seat-lantern',
    group: 'local',
    name: { zh: '座艙燈', en: 'Seat Lantern' },
    blurb: { zh: '舷窗行星外的一圈小燈，有人在工作的座位就亮著。', en: 'A ring of lights around the porthole planet. A seat with someone working stays lit.' },
    sectors: ['works'],
    body: 'planet-window-seat',
    layers: ['mid'],
    behavior: 'moor',
    cursor: 'curious',
    pokeable: true,
    count: { high: 8, mid: 5, low: 1 },
    lines: [
      { zh: '這一棒做完了，交給下一位。', en: 'Leg done. Passing it on.' },
      { zh: '沒有 PASS，門不會開。', en: 'No PASS, no gate.' },
    ],
    model: null,
    card: card('seat-lantern'),
  },

  // ── 在地居民：其他區域
  {
    kind: 'pad-tug',
    group: 'local',
    name: { zh: '地勤拖車', en: 'Pad Tug' },
    blurb: { zh: '發射平台上忙進忙出的小拖車。', en: 'A tiny tug bustling around the launch pad.' },
    sectors: ['launch'],
    body: 'launchpad',
    layers: ['mid'],
    behavior: 'patrol',
    cursor: 'none',
    pokeable: true,
    count: { high: 2, mid: 1, low: 0 },
    lines: [{ zh: '發射許可，確認。', en: 'Launch clearance confirmed.' }],
    // 開場就要用，所以放在最先載的 ships pack（LIFE.md §3.1）
    model: { pack: 'ships', node: 'PadTug', clips: [], maxTris: 5600 },
    card: card('pad-tug'),
  },
  {
    kind: 'rock-miner',
    group: 'local',
    name: { zh: '採礦機', en: 'Rock Miner' },
    blurb: { zh: '趴在小行星上鑽孔，偶爾噴出一小撮火花。', en: 'Clings to an asteroid, drilling out the odd spark.' },
    sectors: ['belt'],
    body: 'asteroid-belt',
    layers: ['mid'],
    behavior: 'moor',
    cursor: 'none',
    pokeable: true,
    count: { high: 4, mid: 2, low: 1 },
    lines: [{ zh: '這顆石頭裡有舊程式碼。', en: 'There is legacy code in this rock.' }],
    model: { pack: 'locals', node: 'RockMiner', clips: ['RockMiner.drill'], maxTris: 1400 },
    card: card('rock-miner'),
  },
  {
    kind: 'dock-hand',
    group: 'local',
    name: { zh: '泊位引導員', en: 'Dock Hand' },
    blurb: { zh: '揮著兩支發光棒，把每艘船引進訊號站。', en: 'Waves two light wands, guiding ships into the station.' },
    sectors: ['signal'],
    body: 'signal-station',
    layers: ['mid'],
    behavior: 'patrol',
    cursor: 'curious',
    pokeable: true,
    count: { high: 2, mid: 1, low: 1 },
    lines: [{ zh: '泊位三號，歡迎靠港。', en: 'Berth three. Welcome aboard.' }],
    model: { pack: 'locals', node: 'DockHand', clips: ['DockHand.wave'], maxTris: 5700 },
    card: card('dock-hand'),
  },
] as const

export const getResident = (kind: ResidentKind): ResidentDef => {
  const def = RESIDENTS.find((r) => r.kind === kind)
  if (!def) throw new Error(`unknown resident: ${kind}`)
  return def
}

/** 「找齊外星生物」要的四種 */
export const CREATURE_KINDS: readonly CreatureKind[] = ['whale', 'jelly', 'plankton', 'pip']
/** 「找齊在地居民」要的九種（作品星球的；其他區域的三種是加分，不算在內） */
export const PLANET_LOCAL_KINDS: readonly LocalKind[] = [
  'survey-drone',
  'sync-shuttle',
  'wisp',
  'lantern-ferry',
  'ring-butler',
  'ledger-freighter',
  'exhibit-buoy',
  'link-courier',
  'seat-lantern',
]

/* ───────────────────────── IRIS 零件與塗裝 ───────────────────────── */

export const PART_SLOTS: readonly PartSlot[] = ['thruster', 'antenna', 'wing', 'charm']

export const PARTS: readonly PartDef[] = [
  { slot: 'thruster', id: 'std', name: { zh: '標準推進器', en: 'Standard' }, node: null, paired: true, unlockedBy: null },
  { slot: 'thruster', id: 'ion-twin', name: { zh: '雙離子', en: 'Twin Ion' }, node: 'Part_thruster_ion-twin', paired: true, unlockedBy: null },
  { slot: 'thruster', id: 'ramjet', name: { zh: '衝壓引擎', en: 'Ramjet' }, node: 'Part_thruster_ramjet', paired: true, unlockedBy: 'all-locals' },
  { slot: 'thruster', id: 'warp-coil', name: { zh: '曲速線圈', en: 'Warp Coil' }, node: 'Part_thruster_warp-coil', paired: true, unlockedBy: 'hidden-lane' },

  { slot: 'antenna', id: 'std', name: { zh: '標準天線', en: 'Standard' }, node: null, paired: false, unlockedBy: null },
  { slot: 'antenna', id: 'dish', name: { zh: '碟型天線', en: 'Dish' }, node: 'Part_antenna_dish', paired: false, unlockedBy: null },
  { slot: 'antenna', id: 'twin-whip', name: { zh: '雙鞭天線', en: 'Twin Whip' }, node: 'Part_antenna_twin-whip', paired: false, unlockedBy: 'wave-back' },
  { slot: 'antenna', id: 'halo', name: { zh: '光環', en: 'Halo' }, node: 'Part_antenna_halo', paired: false, unlockedBy: 'whale-song' },

  { slot: 'wing', id: 'std', name: { zh: '標準翼板', en: 'Standard' }, node: null, paired: true, unlockedBy: null },
  { slot: 'wing', id: 'delta', name: { zh: '三角翼', en: 'Delta' }, node: 'Part_wing_delta', paired: true, unlockedBy: null },
  { slot: 'wing', id: 'solar', name: { zh: '太陽能板', en: 'Solar Panel' }, node: 'Part_wing_solar', paired: true, unlockedBy: 'lullaby' },
  { slot: 'wing', id: 'fin', name: { zh: '鯨鰭', en: 'Whale Fin' }, node: 'Part_wing_fin', paired: true, unlockedBy: 'all-creatures' },

  { slot: 'charm', id: 'none', name: { zh: '不裝', en: 'None' }, node: null, paired: false, unlockedBy: null },
  { slot: 'charm', id: 'flag', name: { zh: '小旗', en: 'Pennant' }, node: 'Part_charm_flag', paired: false, unlockedBy: 'dizzy' },
  { slot: 'charm', id: 'pip', name: { zh: '搭便車的皮普', en: 'Pip on Board' }, node: 'Part_charm_pip', paired: false, unlockedBy: 'pip-friend' },
  { slot: 'charm', id: 'crown', name: { zh: '船長冠', en: "Captain's Crown" }, node: 'Part_charm_crown', paired: false, unlockedBy: 'all-eggs' },
] as const

export const PAINTS: readonly PaintDef[] = [
  { id: 'factory', name: { zh: '出廠白', en: 'Factory White' }, hull: '#E6EBF2', nacelle: '#9AA5B8', wing: '#24459A', dark: '#232B3D', finish: 'solid', unlockedBy: null },
  { id: 'midnight', name: { zh: '午夜藍', en: 'Midnight' }, hull: '#1B2540', nacelle: '#3A4868', wing: '#3DE8FF', dark: '#0A0F1E', finish: 'solid', unlockedBy: null },
  { id: 'sunrise', name: { zh: '晨曦橘', en: 'Sunrise' }, hull: '#F2E3CF', nacelle: '#C98A4B', wing: '#FFB547', dark: '#3A2A1E', finish: 'solid', unlockedBy: null },
  { id: 'orchid', name: { zh: '蘭紫', en: 'Orchid' }, hull: '#E9DDF7', nacelle: '#8E79C9', wing: '#FF4FD8', dark: '#261B3D', finish: 'solid', unlockedBy: null },
  { id: 'blueprint', name: { zh: '藍圖線框', en: 'Blueprint' }, hull: '#0A1B33', nacelle: '#12305A', wing: '#3DE8FF', dark: '#061024', finish: 'blueprint', unlockedBy: 'planet-knock' },
  { id: 'aurora', name: { zh: '極光', en: 'Aurora' }, hull: '#12332F', nacelle: '#2E7F6B', wing: '#9B7BFF', dark: '#081917', finish: 'ghost', unlockedBy: 'night-sky' },
  { id: 'terminal', name: { zh: '終端機綠', en: 'Terminal' }, hull: '#0B140E', nacelle: '#173322', wing: '#5CFFB0', dark: '#050A07', finish: 'blueprint', unlockedBy: 'console' },
  { id: 'gold', name: { zh: '遠航金', en: 'Voyager Gold' }, hull: '#E8C98A', nacelle: '#A8873F', wing: '#FFF1CF', dark: '#3A2E14', finish: 'metal', unlockedBy: 'full-voyage' },
] as const

/** 發光件與尾跡共用的顏色（都是 DESIGN.md §6.1／§4.1 的 token 色）；rainbow 只給尾跡 */
export const GLOWS: readonly GlowDef[] = [
  { id: 'cyan', name: { zh: '青', en: 'Cyan' }, color: '#3DE8FF', unlockedBy: null },
  { id: 'magenta', name: { zh: '品紅', en: 'Magenta' }, color: '#FF4FD8', unlockedBy: null },
  { id: 'amber', name: { zh: '琥珀', en: 'Amber' }, color: '#FFB547', unlockedBy: null },
  { id: 'signal', name: { zh: '訊號綠', en: 'Signal' }, color: '#5CFFB0', unlockedBy: null },
  { id: 'violet', name: { zh: '星雲紫', en: 'Violet' }, color: '#9B7BFF', unlockedBy: null },
  { id: 'ice', name: { zh: '冰藍', en: 'Ice' }, color: '#7AA8FF', unlockedBy: null },
  { id: 'rainbow', name: { zh: '彩虹', en: 'Rainbow' }, color: '#FF4FD8', unlockedBy: 'konami' },
] as const

export const NAME_MAX = 12

export const DEFAULT_APPEARANCE: IrisAppearance = {
  name: 'IRIS',
  paint: 'factory',
  glow: 'cyan',
  trail: 'cyan',
  parts: { thruster: 'std', antenna: 'std', wing: 'std', charm: 'none' },
}

/* ───────────────────────── 彩蛋 ───────────────────────── */

export const EGGS: readonly EggDef[] = [
  {
    id: 'konami',
    name: { zh: '作弊碼', en: 'Cheat Code' },
    hint: { zh: '上上下下，老玩家都記得。', en: 'Up, up, down, down. Old players remember.' },
    found: { zh: '輸入 ↑↑↓↓←→←→ B A。', en: 'Entered ↑↑↓↓←→←→ B A.' },
    line: { zh: '作弊碼已接受。', en: 'Cheat code accepted.' },
    unlocks: ['trail:rainbow'],
    worksInStatic: true,
    touch: { zh: '連點左上角的 ROY.DEV 字標 7 下。', en: 'Tap the ROY.DEV wordmark 7 times.' },
  },
  {
    id: 'dizzy',
    name: { zh: '頭好暈', en: 'Dizzy' },
    hint: { zh: '機庫裡的轉盤，轉太快會怎樣？', en: 'What if the hangar turntable spins too fast?' },
    found: { zh: '在機庫一口氣把 IRIS 轉了三圈。', en: 'Spun IRIS three full turns in the hangar.' },
    line: { zh: '停、停一下，我暈了。', en: 'Stop. I am dizzy.' },
    unlocks: ['charm:flag'],
    worksInStatic: false,
  },
  {
    id: 'planet-knock',
    name: { zh: '有人在家嗎', en: 'Anybody Home?' },
    hint: { zh: '星球也會被敲門敲到受不了。', en: 'Even a planet gets tired of knocking.' },
    found: { zh: '連敲同一顆星球 7 下。', en: 'Knocked on the same planet 7 times.' },
    line: { zh: '它說：有，別敲了。', en: 'It says: yes, stop knocking.' },
    unlocks: ['paint:blueprint'],
    worksInStatic: false,
    // 到站後星球在卡片後面：手機要在飛近的途中敲（MW-24）
    touch: { zh: '飛向星球的途中（卡片還沒出現）連點它 7 下。', en: 'On the way to a planet, before its card appears, tap it 7 times.' },
  },
  {
    id: 'whale-song',
    name: { zh: '鯨歌', en: 'Whale Song' },
    hint: { zh: '星雲裡最大的那位，喜歡被靜靜看著。', en: 'The biggest one in the nebula likes to be watched.' },
    found: { zh: '游標停在星鯨身上 3 秒，牠唱了一首歌。', en: 'Held the cursor on the Star Whale for 3 seconds.' },
    line: { zh: '收到一段 52 赫茲的訊號。', en: 'Receiving a 52-hertz signal.' },
    unlocks: ['antenna:halo'],
    worksInStatic: false,
    touch: { zh: '長按星鯨 3 秒。', en: 'Long-press the Star Whale for 3 seconds.' },
  },
  {
    id: 'all-creatures',
    name: { zh: '生物學家', en: 'Xenobiologist' },
    hint: { zh: '這片宇宙住著四種生物，都打過招呼了嗎？', en: 'Four kinds of creatures live here. Met them all?' },
    found: { zh: '遇過星鯨、光水母、螢游群和皮普。', en: 'Met the whale, jellies, plankton and Pip.' },
    line: { zh: '生物圖鑑：四種，齊了。', en: 'Field guide: four of four.' },
    unlocks: ['wing:fin'],
    worksInStatic: false,
  },
  {
    id: 'all-locals',
    name: { zh: '在地通', en: 'Local Guide' },
    hint: { zh: '每顆作品星球旁邊都有人在忙。', en: 'Someone is busy beside every planet.' },
    found: { zh: '跟九顆作品星球的在地居民都打過招呼。', en: 'Greeted the locals of all nine planets.' },
    line: { zh: '九顆星球，都有熟人了。', en: 'Friends on all nine planets.' },
    unlocks: ['thruster:ramjet'],
    worksInStatic: false,
  },
  {
    id: 'wave-back',
    name: { zh: '禮尚往來', en: 'Wave Back' },
    hint: { zh: '有船對你閃燈的時候，別裝沒看到。', en: 'When a ship flashes at you, do not ignore it.' },
    found: { zh: '在 2 秒內回應了對你閃燈的船。', en: 'Answered a flashing ship within 2 seconds.' },
    line: { zh: '對方回了兩短一長。', en: 'They replied: two short, one long.' },
    unlocks: ['antenna:twin-whip'],
    worksInStatic: false,
    touch: { zh: '船閃燈時點它，或按畫面上的「打招呼」。', en: 'Tap the ship, or the Greet button, when it flashes.' },
  },
  {
    id: 'pip-friend',
    name: { zh: '小跟班', en: 'Tag-Along' },
    hint: { zh: '後面好像有東西在跟。別回頭嚇牠。', en: 'Something is following. Do not startle it.' },
    found: { zh: '讓皮普連續跟了 3 站沒被嚇跑。', en: 'Let Pip follow for 3 stations without scaring it.' },
    line: { zh: '牠決定搭便車了。', en: 'It has decided to hitch a ride.' },
    unlocks: ['charm:pip'],
    worksInStatic: false,
  },
  {
    id: 'night-sky',
    name: { zh: '夜貓航班', en: 'Red-Eye Flight' },
    hint: { zh: '有些天空，只有睡不著的人看得到。', en: 'Some skies only show for those who cannot sleep.' },
    found: { zh: '在當地時間 00:00–04:59 來訪，看到了極光。', en: 'Visited between 00:00 and 04:59 and saw the aurora.' },
    line: { zh: '這麼晚還在看作品集？', en: 'Still reading portfolios this late?' },
    unlocks: ['paint:aurora'],
    worksInStatic: true,
  },
  {
    id: 'console',
    name: { zh: '同行', en: 'Fellow Engineer' },
    hint: { zh: '工程師習慣先按 F12。', en: 'Engineers press F12 first.' },
    found: { zh: '在 console 輸入了 iris.hello()。', en: 'Typed iris.hello() in the console.' },
    line: { zh: '你也是寫程式的吧。', en: 'You write code too, right?' },
    unlocks: ['paint:terminal'],
    worksInStatic: true,
    touch: { zh: '在機庫把 IRIS 命名為 SUDO。', en: 'Name IRIS “SUDO” in the hangar.' },
  },
  {
    id: 'hidden-lane',
    name: { zh: '未登記航線', en: 'Uncharted Lane' },
    hint: { zh: '訊號站不是盡頭，再往前一點。', en: 'The station is not the end. Push a little further.' },
    found: { zh: '在訊號站繼續往前，發現了深空信箱。', en: 'Kept going past the station and found the Deep Field mailbox.' },
    line: { zh: '星圖上沒有這條路。', en: 'This lane is not on the chart.' },
    unlocks: ['thruster:warp-coil'],
    worksInStatic: true,
  },
  {
    id: 'full-voyage',
    name: { zh: '全程航行', en: 'Full Voyage' },
    hint: { zh: '一站都不跳，從頭飛到尾。', en: 'Fly it end to end. Skip nothing.' },
    found: { zh: '同一趟造訪了全部 14 站並抵達訊號站。', en: 'Visited all 14 stations in one trip and docked.' },
    line: { zh: '航程 100%，感謝搭乘。', en: 'Voyage 100%. Thanks for flying.' },
    unlocks: ['paint:gold'],
    worksInStatic: true,
  },
  {
    id: 'captain-name',
    name: { zh: '船長的名字', en: "Captain's Name" },
    hint: { zh: '幫探測器取名時，試試這個網站主人的名字。', en: 'Try naming the probe after the owner of this site.' },
    found: { zh: '把 IRIS 命名為 ROY。', en: 'Named IRIS “ROY”.' },
    line: { zh: '那是船長的名字。', en: 'That is the captain’s name.' },
    unlocks: [],
    worksInStatic: true,
  },
  {
    id: 'lullaby',
    name: { zh: '充電中', en: 'Recharging' },
    hint: { zh: '什麼都不做，有時候也會發生事情。', en: 'Sometimes doing nothing makes things happen.' },
    found: { zh: '讓 IRIS 睡滿 40 秒，再把它叫醒。', en: 'Let IRIS sleep for 40 seconds, then woke it.' },
    line: { zh: '嗯…充飽了，繼續出發。', en: 'Mm. Recharged. Onward.' },
    unlocks: ['wing:solar'],
    worksInStatic: false,
  },
] as const

export const getEgg = (id: EggId): EggDef => {
  const def = EGGS.find((e) => e.id === id)
  if (!def) throw new Error(`unknown egg: ${id}`)
  return def
}

/** 全部彩蛋都找到時額外解鎖的東西（PartDef.unlockedBy === 'all-eggs'） */
export const ALL_EGGS_REWARD: readonly UnlockId[] = ['charm:crown']

/** 一開始就有的東西（unlockedBy === null） */
export const DEFAULT_UNLOCKED: readonly UnlockId[] = [
  ...PAINTS.filter((p) => p.unlockedBy === null).map((p): UnlockId => `paint:${p.id}`),
  ...GLOWS.filter((g) => g.unlockedBy === null).map((g): UnlockId => `trail:${g.id}`),
  ...PARTS.filter((p) => p.unlockedBy === null).map((p): UnlockId => `${p.slot}:${p.id}`),
]

/** 所有合法的 UnlockId（存檔清洗用） */
export const ALL_UNLOCK_IDS: readonly UnlockId[] = [
  ...PAINTS.map((p): UnlockId => `paint:${p.id}`),
  ...GLOWS.map((g): UnlockId => `trail:${g.id}`),
  ...PARTS.map((p): UnlockId => `${p.slot}:${p.id}`),
]
