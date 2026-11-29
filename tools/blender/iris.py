"""導引探測器 IRIS（DESIGN.md §4.6、§8.5；ENGINE.md §7）。

    blender -b -P tools/blender/iris.py -- <輸出資料夾>

輸出 iris.raw.glb（未壓縮；build.sh 再壓成 public/models/guide/iris.glb）。
身長 1 單位、機頭朝 Blender +Y（＝glTF −Z）。節點：Body／LensRing／Lens／ThrusterL／ThrusterR／Antenna（引擎直接操作），
另有 WingL／WingR、Collar、Nacelles、Stripe、Seams，以及空的掛點 CharmMount（掛件用）。clip 只動空節點 Rig 與各個樞紐（LensMount、LensSlide、AntennaPivot、
ThrusterLMount／RMount、WingLPivot／RPivot）；有名字的網格本身不上動畫（LensRing 的 rotation.z 留給引擎轉）。
clip：idle／cruise／boost／scan／dock，全部可循環、沒有根節點位移。
"""
import math
import os
import sys

import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
from common import (FPS, Clips, box, cyl, empty, export_glb, material, obj_from_bmesh,  # noqa: E402
                    out_dir, reset_scene, sphere, superellipsoid, torus, trs)

HALF_PI = math.pi / 2
HULL = (0.30, 0.44, 0.27)
POWER = 2.6
CYAN = "#3DE8FF"

reset_scene()

mat_hull = material("Hull", "#E6EBF2", metallic=0.2, roughness=0.42)
mat_dark = material("Gunmetal", "#232B3D", metallic=0.3, roughness=0.4)
mat_grey = material("Nacelle", "#9AA5B8", metallic=0.3, roughness=0.42)
mat_ring = material("LensRing", "#0B1622", metallic=0.3, roughness=0.3, emissive=CYAN, strength=1.6)
mat_lens = material("Lens", "#05080F", metallic=0.0, roughness=0.08, emissive=CYAN, strength=0.5)
# 左右噴口各自一份材質（引擎分開調 emissive）；數值故意差一點，免得壓縮時被 dedup 合併
mat_thr_l = material("ThrusterL", "#2A3346", metallic=0.5, roughness=0.4, emissive=CYAN, strength=0.40)
mat_thr_r = material("ThrusterR", "#2A3346", metallic=0.5, roughness=0.4, emissive=CYAN, strength=0.41)
mat_antenna = material("Antenna", "#DFE5EE", metallic=0.3, roughness=0.4, emissive=CYAN, strength=0.3)
mat_wing = material("Wing", "#24459A", metallic=0.2, roughness=0.3, emissive="#16327A", strength=0.3)
mat_pupil = material("Pupil", "#03050A", metallic=0.0, roughness=0.05)
mat_glint = material("Glint", "#FFFFFF", roughness=0.2, emissive="#FFFFFF", strength=2.0)
mat_stripe = material("Stripe", "#0B1622", metallic=0.2, roughness=0.4, emissive=CYAN, strength=0.9)

# ── Body：圓角機身
bm = bmesh.new()
superellipsoid(bm, HULL, POWER, u=44, v=26)
# 階層：Rig（空節點，clip 動它）底下全部是「空的樞紐 → 葉子網格」。
# 壓縮時的量化會在網格節點上加一層變換；網格節點如果自己有動畫或子節點，名字就會跑到多出來的父節點上，
# 引擎用名稱找到的就不是 Mesh。所以有名字的網格一律是不帶動畫的葉子。
rig = empty("Rig")
body = obj_from_bmesh("Body", bm, mat_hull, parent=rig)


def pivot(name, location):
    return empty(name, parent=rig, location=location)


def hull_band(bm, y, width, lift=0.004, segments=56):
    """沿機身某個 y 截面貼一圈細帶（機身截面是超橢圓，不是圓）。"""
    rings = []
    for yy in (y - width / 2, y + width / 2):
        k = (1.0 - abs(yy / HULL[1]) ** POWER) ** (1.0 / POWER)
        ring = []
        for i in range(segments):
            a = math.tau * i / segments
            c, s = math.cos(a), math.sin(a)
            r = (abs(c) ** POWER + abs(s) ** POWER) ** (-1.0 / POWER)
            x, z = c * r * HULL[0] * k, s * r * HULL[2] * k
            n = Vector((x / HULL[0] ** 2, 0, z / HULL[2] ** 2)).normalized()
            ring.append(bm.verts.new((x + n.x * lift, yy, z + n.z * lift)))
        rings.append(ring)
    for i in range(segments):
        j = (i + 1) % segments
        bm.faces.new((rings[0][i], rings[0][j], rings[1][j], rings[1][i]))


# ── Stripe：機身上的發光細帶＋一條深色分件線
bm = bmesh.new()
hull_band(bm, -0.06, 0.022)
stripe = obj_from_bmesh("Stripe", bm, mat_stripe, parent=rig)
bm = bmesh.new()
hull_band(bm, 0.2, 0.012, lift=0.002)
hull_band(bm, -0.25, 0.012, lift=0.002)
seams = obj_from_bmesh("Seams", bm, mat_dark, parent=rig)

# ── Collar：鏡頭座（深色）
AXIS_Y = Matrix.Rotation(-HALF_PI, 4, "X")  # 把沿 Z 的形狀轉成沿 +Y
bm = bmesh.new()
cyl(bm, 0.225, 0.2, 0.12, 40, trs((0, 0.405, 0)) @ AXIS_Y)
collar = obj_from_bmesh("Collar", bm, mat_dark, parent=rig)

# ── LensMount（clip 縮放）→ LensRing（引擎轉 rotation.z）
mount = empty("LensMount", parent=rig, location=(0, 0.47, 0))
bm = bmesh.new()
torus(bm, 0.172, 0.03, 48, 10, AXIS_Y)
for i in range(8):  # 虹膜葉片：往內斜插的小片
    a = math.tau * i / 8
    m = Matrix.Rotation(a, 4, "Y") @ trs((0.118, 0.0, 0), (0, 0.5, 0), (0.07, 0.014, 0.03))
    box(bm, (1, 1, 1), m)
ring = obj_from_bmesh("LensRing", bm, mat_ring, parent=mount)

# ── Lens：深色玻璃圓頂
bm = bmesh.new()
sphere(bm, 0.128, 28, 14, trs((0, 0, 0), (0, 0, 0), (1, 0.5, 1)))
lens = pivot("LensSlide", (0, 0.455, 0))
obj_from_bmesh("Lens", bm, mat_lens, parent=lens)
# 瞳孔與反光點：引擎會把 Lens 整顆調亮，這兩個不受控制的小件讓它一直有「眼神」
bm = bmesh.new()
sphere(bm, 0.062, 20, 10, trs((0, 0.048, 0), scale=(1, 0.42, 1)))
obj_from_bmesh("Pupil", bm, mat_pupil, parent=lens)
bm = bmesh.new()
sphere(bm, 0.017, 10, 6, trs((-0.04, 0.062, 0.045), scale=(1, 0.5, 1)))
obj_from_bmesh("Glint", bm, mat_glint, parent=lens)

# ── Nacelles：兩側推進器外殼＋掛架
bm = bmesh.new()
for side in (-1, 1):
    cyl(bm, 0.098, 0.078, 0.36, 20, trs((side * 0.37, -0.2, -0.04)) @ AXIS_Y)
    sphere(bm, 0.078, 16, 8, trs((side * 0.37, -0.02, -0.04), scale=(1, 0.8, 1)))
    box(bm, (0.1, 0.16, 0.03), trs((side * 0.3, -0.18, -0.04)))
nacelles = obj_from_bmesh("Nacelles", bm, mat_grey, parent=rig)

# ── ThrusterL／R：噴口（原點在噴口前緣，scale.y 往後拉長）
thrusters = []
for name, side, mat in (("ThrusterL", -1, mat_thr_l), ("ThrusterR", 1, mat_thr_r)):
    bm = bmesh.new()
    cyl(bm, 0.07, 0.092, 0.12, 20, trs((0, -0.06, 0)) @ AXIS_Y, caps=False)
    cyl(bm, 0.062, 0.02, 0.1, 16, trs((0, -0.05, 0)) @ AXIS_Y)  # 內錐（火焰芯）
    thrusters.append(pivot(name + "Mount", (side * 0.37, -0.38, -0.04)))
    obj_from_bmesh(name, bm, mat, parent=thrusters[-1])

# ── Antenna：背上的天線（原點在底座）
bm = bmesh.new()
cyl(bm, 0.02, 0.014, 0.03, 12, trs((0, 0, 0.015)))
cyl(bm, 0.008, 0.005, 0.3, 8, trs((0, 0, 0.17)))
cyl(bm, 0.002, 0.04, 0.03, 16, trs((0, 0, 0.2)), caps=False)  # 小碟
sphere(bm, 0.02, 12, 8, trs((0, 0, 0.33)))
antenna = pivot("AntennaPivot", (0, -0.16, 0.245))
obj_from_bmesh("Antenna", bm, mat_antenna, parent=antenna)

# ── WingL／R：可收折的小翼板（原點在翼根）
wings = {}
for name, side in (("WingL", -1), ("WingR", 1)):
    bm = bmesh.new()
    verts = box(bm, (0.36, 0.26, 0.012), trs((side * 0.2, 0, 0)))
    for v in verts:  # 翼尖收窄、後掠
        t = abs(v.co.x) / 0.38
        v.co.y = v.co.y * (1 - 0.45 * t) - 0.07 * t
    box(bm, (0.06, 0.05, 0.03), trs((side * 0.02, 0, 0)))  # 翼根鉸鏈
    for i in range(3):  # 面板分格線
        box(bm, (0.004, 0.2 - i * 0.03, 0.016), trs((side * (0.1 + i * 0.09), -0.02 * i, 0)))
    wings[name] = pivot(name + "Pivot", (side * 0.285, -0.02, 0.03))
    obj_from_bmesh(name, bm, mat_wing, smooth=False, parent=wings[name])
# ── CharmMount：機背上的掛件掛點（MW-20，LIFE.md §3.3）。空節點、不上動畫；機庫把 Part_charm_* 掛在這底下
empty("CharmMount", parent=rig, location=(0, -0.3, 0.222))

wing_l, wing_r = wings["WingL"], wings["WingR"]
thr_l, thr_r = thrusters

# ───────────────────────── clips ─────────────────────────
clips = Clips()
S = math.sin


def wave(frame, total, cycles=1.0, phase=0.0):
    return S(math.tau * (frame / total * cycles + phase))


def pose(clip, f, *, pitch=0.0, roll=0.0, yaw=0.0, sweep=0.0, fold=0.0, ant=0.0, ant_len=1.0,
         iris=1.0, blink=1.0, lens_push=0.0, thrust=1.0, thrust_w=1.0):
    """一格的完整姿勢：每個 clip 都把所有會動的節點寫滿，交叉淡入時不會殘留上一個 clip 的值。"""
    clips.key(rig, clip, f, rotation=(pitch, roll, yaw))
    clips.key(wing_r, clip, f, rotation=(0, fold, -sweep))
    clips.key(wing_l, clip, f, rotation=(0, -fold, sweep))
    clips.key(antenna, clip, f, rotation=(ant, 0, 0), scale=(1, 1, ant_len))
    clips.key(mount, clip, f, scale=(iris, iris, iris))
    clips.key(lens, clip, f, scale=(1, 1, blink), location=(0, 0.455 + lens_push, 0))
    for t in (thr_l, thr_r):
        clips.key(t, clip, f, scale=(thrust_w, thrust, thrust_w))


# idle：6 秒。輕輕搖、翼板微微拍、天線晃，第 4 秒眨一下
N = 6 * FPS
for f in range(0, N + 1, 2):
    b = 1.0
    if 94 <= f <= 104:
        b = 0.12 + 0.88 * abs((f - 99) / 5.0)
    pose("idle", f, pitch=0.03 * wave(f, N, 2), roll=0.04 * wave(f, N, 1, 0.1), yaw=0.03 * wave(f, N, 1, 0.3),
         fold=0.07 * wave(f, N, 2, 0.25), ant=0.09 * wave(f, N, 2, 0.5), iris=1.0 + 0.03 * wave(f, N, 2), blink=b)

# cruise：1 秒。前傾、翼板後掠、天線後倒、噴口拉長閃動
N = FPS
for f in range(0, N + 1):
    pose("cruise", f, pitch=-0.13 + 0.012 * wave(f, N, 2), roll=0.02 * wave(f, N, 1), sweep=0.5 + 0.03 * wave(f, N, 2),
         ant=0.45 + 0.06 * wave(f, N, 3), iris=0.94, thrust=1.55 + 0.18 * wave(f, N, 4), thrust_w=1.05)

# boost：0.5 秒。翼板全收、噴口全開、機身高頻抖
N = FPS // 2
for f in range(0, N + 1):
    pose("boost", f, pitch=-0.05, roll=0.025 * wave(f, N, 2), yaw=0.012 * wave(f, N, 3, 0.2), sweep=1.05,
         ant=1.0 + 0.05 * wave(f, N, 3), iris=0.82, thrust=2.7 + 0.45 * wave(f, N, 3), thrust_w=1.18)

# scan：2.5 秒。翼板張開上揚、虹膜放大脈動、鏡頭前推、機身左右掃
N = 60
for f in range(0, N + 1, 2):
    pose("scan", f, pitch=0.06 * wave(f, N, 2), yaw=0.14 * wave(f, N, 1), fold=-0.28 + 0.03 * wave(f, N, 2),
         ant=-0.12 + 0.05 * wave(f, N, 4), iris=1.14 + 0.06 * wave(f, N, 3), lens_push=0.018, thrust=0.8)

# dock：4 秒。翼板下折、天線伸長展開、幾乎不動
N = 4 * FPS
for f in range(0, N + 1, 2):
    pose("dock", f, roll=0.015 * wave(f, N, 1), fold=1.15, ant=-0.2 + 0.03 * wave(f, N, 1), ant_len=1.5,
         iris=1.0 + 0.04 * wave(f, N, 2), thrust=0.55, thrust_w=0.9)

clips.bake()
export_glb(os.path.join(out_dir(), "iris.raw.glb"), animations=True)
