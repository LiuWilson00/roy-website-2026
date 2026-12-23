/**
 * MW-31 彩蛋：經歷航段的第 5 顆航標旁，有一個很小的太空人在修航標。飛到附近時他抬頭揮一次手，然後噴著背包離開；
 * 每次開網頁只出現一次。模型是幾個基本形狀拼的（頂點色、兩個 draw call），不載資產；離得遠不畫。
 */
import { BufferAttribute, CapsuleGeometry, BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type BufferGeometry, type PerspectiveCamera } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BEACONS } from '../../../engine/galaxy'

const AT = BEACONS[Math.min(4, BEACONS.length - 1)]
const POS = new Vector3(AT[0] + 1.15, AT[1] + 0.35, AT[2] + 0.5)
/** 多近才出現／開始揮手（到相機的距離） */
const SHOW = 34
const WAVE = 15
const WAVE_S = 2.6
const LEAVE_S = 3.4
const SCALE = 0.3

const paint = (g: BufferGeometry, hex: string): BufferGeometry => {
  const c = new Color(hex)
  const n = g.attributes.position.count
  const a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new BufferAttribute(a, 3))
  return g
}

/** 高約 1.7（縮放前）；臉朝 +Z */
function build() {
  const suit = '#d9dee8'
  const dark = '#3a4256'
  const body = mergeGeometries([
    paint(new CapsuleGeometry(0.27, 0.36, 4, 12).translate(0, 0, 0), suit),
    paint(new SphereGeometry(0.27, 16, 12).translate(0, 0.58, 0), suit),
    // 面罩：壓扁的球，露在頭盔前面
    paint(new SphereGeometry(0.21, 16, 12).scale(1, 0.82, 0.6).translate(0, 0.59, 0.17), '#c98a2e'),
    // 維生背包與兩側噴口
    paint(new BoxGeometry(0.44, 0.56, 0.2).translate(0, 0.08, -0.32), '#aab3c4'),
    paint(new CylinderGeometry(0.05, 0.07, 0.12, 8).translate(-0.17, -0.25, -0.34), dark),
    paint(new CylinderGeometry(0.05, 0.07, 0.12, 8).translate(0.17, -0.25, -0.34), dark),
    // 胸前控制盒、腰帶
    paint(new BoxGeometry(0.22, 0.13, 0.08).translate(0, 0.06, 0.27), dark),
    paint(new CylinderGeometry(0.275, 0.275, 0.05, 14).translate(0, -0.2, 0), '#e0793a'),
    // 腿微彎（失重）、靴子
    paint(new CapsuleGeometry(0.105, 0.36, 3, 8).rotateX(0.35).translate(-0.14, -0.55, 0.06), suit),
    paint(new CapsuleGeometry(0.105, 0.36, 3, 8).rotateX(-0.12).translate(0.14, -0.57, -0.03), suit),
    paint(new BoxGeometry(0.17, 0.12, 0.27).translate(-0.14, -0.83, 0.0), dark),
    paint(new BoxGeometry(0.17, 0.12, 0.27).translate(0.14, -0.85, 0.03), dark),
    // 左手扶著工具
    paint(new CapsuleGeometry(0.085, 0.4, 3, 8).rotateX(-1).rotateZ(0.25).translate(-0.34, 0.08, 0.2), suit),
    paint(new BoxGeometry(0.06, 0.06, 0.26).translate(-0.38, 0.2, 0.48), '#e0793a'),
  ])
  // 右手臂：原點在肩膀，往上伸
  const arm = mergeGeometries([paint(new CapsuleGeometry(0.085, 0.4, 3, 8).translate(0, 0.28, 0), suit), paint(new SphereGeometry(0.105, 10, 8).translate(0, 0.58, 0), dark)])
  return { body, arm }
}

export function createWalker() {
  const { body, arm } = build()
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 })
  const root = new Group()
  const hand = new Mesh(arm, mat)
  hand.position.set(0.27, 0.24, 0)
  root.add(new Mesh(body, mat), hand)
  root.visible = false
  root.scale.setScalar(SCALE)
  const away = new Vector3()
  let waveAt = -1
  let gone = false

  return {
    root,
    /** 測試用：現在在做什麼 */
    state: () => (gone ? 'gone' : waveAt >= 0 ? 'wave' : root.visible ? 'work' : 'idle'),
    update(camera: PerspectiveCamera, t: number, blocked: boolean) {
      if (gone) return
      const d = camera.position.distanceTo(POS)
      root.visible = !blocked && d < SHOW && (waveAt >= 0 || camera.position.z > POS.z + 2)
      if (!root.visible) {
        // 揮到一半就飛走了：算看過，不再出現
        if (waveAt >= 0) gone = true
        return
      }
      if (waveAt < 0 && d < WAVE) waveAt = t
      const e = waveAt < 0 ? -1 : t - waveAt
      const up = e < 0 ? 0 : Math.min(1, e / 0.5) * Math.min(1, Math.max(0, (WAVE_S - e) / 0.5))
      const out = Math.max(0, e - WAVE_S)
      // 工作時側身對著航標；揮手時轉向你
      const face = Math.atan2(camera.position.x - POS.x, camera.position.z - POS.z)
      const turn = e < 0 ? 0 : Math.min(1, e / 0.6)
      root.rotation.set(0, -1.1 + (face + 1.1) * turn, Math.sin(t * 0.7) * 0.07)
      hand.rotation.z = -2.5 + up * (2.15 + Math.sin(e * 9) * 0.32)
      // 離開：往上、往遠處，越來越快，最後縮到看不見
      away.set(out * out * 0.12, out * out * 0.42, -out * out * 0.5)
      root.position.copy(POS).add(away)
      root.position.y += Math.sin(t * 0.9) * 0.035
      root.scale.setScalar(SCALE * Math.max(0, 1 - Math.max(0, out - LEAVE_S + 0.8) / 0.8))
      if (out > LEAVE_S) {
        gone = true
        root.visible = false
      }
    },
    dispose() {
      body.dispose()
      arm.dispose()
      mat.dispose()
    },
  }
}
