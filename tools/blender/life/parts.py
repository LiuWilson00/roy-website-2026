"""IRIS 改造零件 pack（LIFE.md §3.3）：12 個可換零件，推進器與翼板左右各一個網格（共 18 個節點）。

    blender -b -P tools/blender/life/parts.py -- <輸出資料夾>      → iris-parts.raw.glb

每個零件以**掛點的 local 原點**建模（座標跟 tools/blender/iris.py 裡那個樞紐底下的原廠網格一樣）：
    thruster → ThrusterLMount／ThrusterRMount   原點在噴口前緣，往 −Y 是後面（clip 會把掛點沿 Y 拉長）
    antenna  → AntennaPivot                     原點在機背上的底座，+Z 往上
    wing     → WingLPivot／WingRPivot           原點在翼根，往 ±X 伸出去
    charm    → CharmMount                       原點在機背（天線後方），+Z 往上
執行期：把原廠網格 visible=false，把零件節點 clone() 後掛到同一個樞紐底下。**不要重設零件節點自己的 position／scale**
（Meshopt 量化的還原變換就放在那個節點上）。

材質照 IRIS 本體：Hull／Nacelle／Wing／Gunmetal（塗裝一起換）＋ Glow*（發光色一起換）。推進器、天線各有自己獨立的 Glow 材質
（引擎要單獨調亮度）；一個零件一個網格、每個材質一個 primitive（three 載進來是 Group 包幾個 Mesh）。零件不帶動畫。
"""
import math
import os
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(__file__))
from kit import AXIS_Y, CYAN, REPORT, begin, box, cyl, export, loft, mat, plate, sphere, torus, tris, trs, xform  # noqa: E402
from mathutils import Matrix  # noqa: E402

clips = begin()
LIMIT = 900


def hull():
    return mat("Hull", "#E6EBF2", metallic=0.2, roughness=0.42)


def dark():
    return mat("Gunmetal", "#232B3D", metallic=0.3, roughness=0.4)


def grey():
    return mat("Nacelle", "#9AA5B8", metallic=0.3, roughness=0.42)


def wing():
    return mat("Wing", "#24459A", metallic=0.2, roughness=0.3, emissive="#16327A", strength=0.3)


def glow(name, color=CYAN, strength=0.9):
    return mat(name, "#0B1622", metallic=0.2, roughness=0.4, emissive=color, strength=strength)


def part(name, pieces):
    """pieces＝[(bmesh, 材質, smooth)]；合併成一個網格，每個材質一個 primitive。"""
    total, mats, count = bmesh.new(), [], 0
    for bm, material, smooth in pieces:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        count += tris(bm)
        if material not in mats:
            mats.append(material)
        for f in bm.faces:
            f.material_index = mats.index(material)
            f.smooth = smooth
        tmp = bpy.data.meshes.new("tmp")
        bm.to_mesh(tmp)
        bm.free()
        total.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
    mesh = bpy.data.meshes.new(name)
    total.to_mesh(mesh)
    total.free()
    for m in mats:
        mesh.materials.append(m)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    REPORT.append((name, count, LIMIT, len(mats)))
    if count > LIMIT:
        raise SystemExit(f"[mw20] {name} {count} 三角面，超過上限 {LIMIT}")


def new():
    return bmesh.new()


SIDES = (("L", -1), ("R", 1))

# ───────────────────────── thruster ─────────────────────────
for tag, side in SIDES:
    # ion-twin：每側上下兩個細長噴口
    g = glow(f"GlowThruster_ion-twin_{tag}", strength=0.9 + 0.01 * (side > 0))
    a, b, c = new(), new(), new()
    cyl(a, 0.1, 0.1, 0.03, 16, trs((0, -0.012, 0)) @ AXIS_Y)
    box(a, (0.03, 0.12, 0.05), trs((0, -0.07, 0)))
    for z in (-0.052, 0.052):
        cyl(b, 0.041, 0.031, 0.15, 12, trs((0, -0.095, z)) @ AXIS_Y, caps=False)
        cyl(b, 0.044, 0.044, 0.012, 12, trs((0, -0.165, z)) @ AXIS_Y, caps=False)
        cyl(c, 0.014, 0.028, 0.12, 10, trs((0, -0.105, z)) @ AXIS_Y)
    part(f"Part_thruster_ion-twin_{tag}", [(a, dark(), True), (b, grey(), True), (c, g, True)])

    # ramjet：進氣口外擴的粗短引擎
    g = glow(f"GlowThruster_ramjet_{tag}", "#3DE8FF", 1.0 + 0.01 * (side > 0))
    a, b, c = new(), new(), new()
    loft(a, [(-0.18, 0.082, 0.082), (-0.11, 0.115, 0.115), (0.0, 0.126, 0.126), (0.06, 0.118, 0.118)], 18, caps=(False, False))
    torus(b, 0.119, 0.011, 18, 5, trs((0, 0.06, 0)) @ AXIS_Y)
    cyl(b, 0.07, 0.1, 0.05, 14, trs((0, -0.03, 0)) @ AXIS_Y)
    for i in range(4):
        box(b, (0.012, 0.1, 0.03), Matrix.Rotation(math.tau * (i + 0.5) / 4, 4, "Y") @ trs((0, 0.0, 0.11)))
    cyl(c, 0.02, 0.072, 0.11, 14, trs((0, -0.125, 0)) @ AXIS_Y)
    part(f"Part_thruster_ramjet_{tag}", [(a, hull(), True), (b, dark(), True), (c, g, True)])

    # warp-coil：噴口外套三圈發光線圈
    g = glow(f"GlowThruster_warp-coil_{tag}", "#3DE8FF", 1.2 + 0.01 * (side > 0))
    a, b, c = new(), new(), new()
    cyl(a, 0.06, 0.086, 0.13, 16, trs((0, -0.065, 0)) @ AXIS_Y, caps=False)
    for z in (-0.103, 0.103):
        box(b, (0.016, 0.12, 0.012), trs((0, -0.065, z)))
    for y in (-0.025, -0.065, -0.105):
        torus(c, 0.1, 0.0095, 16, 5, trs((0, y, 0)) @ AXIS_Y)
    cyl(c, 0.016, 0.052, 0.1, 12, trs((0, -0.06, 0)) @ AXIS_Y)
    part(f"Part_thruster_warp-coil_{tag}", [(a, grey(), True), (b, dark(), False), (c, g, True)])

# ───────────────────────── antenna ─────────────────────────
# dish：小碟型天線（呼應訊號站）
a, b, c = new(), new(), new()
cyl(a, 0.024, 0.016, 0.03, 12, trs((0, 0, 0.015)))
cyl(a, 0.007, 0.006, 0.1, 8, trs((0, 0, 0.08)))
tilt = trs((0, 0, 0.14), (0.6, 0, 0))
xform(b, cyl(b, 0.014, 0.09, 0.034, 20, caps=False), tilt @ trs((0, 0, 0.017)))
xform(a, cyl(a, 0.004, 0.004, 0.06, 6), tilt @ trs((0, 0, 0.04)))
xform(c, sphere(c, 0.015, 10, 6), tilt @ trs((0, 0, 0.075)))
xform(c, torus(c, 0.09, 0.005, 20, 4), tilt @ trs((0, 0, 0.034)))
part("Part_antenna_dish", [(a, dark(), True), (b, hull(), True), (c, glow("GlowAntenna_dish", strength=0.6), True)])

# twin-whip：兩根外張的鞭型天線
a, b, c = new(), new(), new()
box(a, (0.07, 0.03, 0.02), trs((0, 0, 0.008)))
for s in (-1, 1):
    m = trs((s * 0.022, 0, 0.012), (-0.25, s * 0.4, 0))
    xform(b, cyl(b, 0.006, 0.0035, 0.3, 6), m @ trs((0, 0, 0.15)))
    xform(c, sphere(c, 0.014, 8, 5), m @ trs((0, 0, 0.31)))
    xform(c, cyl(c, 0.0075, 0.0075, 0.02, 6), m @ trs((0, 0, 0.14)))
part("Part_antenna_twin-whip", [(a, dark(), False), (b, hull(), True), (c, glow("GlowAntenna_twin-whip", strength=0.7), True)])

# halo：一圈浮在機背上方的光環（不接觸機身）
c = new()
torus(c, 0.105, 0.011, 28, 8, trs((0, 0, 0.17)))
part("Part_antenna_halo", [(c, glow("GlowAntenna_halo", "#FFF1CF", 1.4), True)])

# ───────────────────────── wing ─────────────────────────
for tag, side in SIDES:
    def flip(pts):
        return [(side * x, y) for x, y in pts]

    # delta：後掠三角翼
    a, b = new(), new()
    plate(a, flip([(0.02, 0.17), (0.46, -0.2), (0.46, -0.28), (0.02, -0.15)]), 0.014)
    box(b, (0.06, 0.06, 0.03), trs((side * 0.02, 0, 0)))
    for i in range(2):
        box(b, (0.005, 0.2 - 0.1 * i, 0.018), trs((side * (0.16 + 0.14 * i), -0.05 - 0.1 * i, 0)))
    part(f"Part_wing_delta_{tag}", [(a, wing(), False), (b, dark(), False)])

    # solar：兩折的太陽能板（格線）
    a, b, c = new(), new(), new()
    fold = trs((side * 0.2, 0, 0), (0, -side * 0.5, 0))
    box(a, (0.17, 0.27, 0.008), trs((side * 0.11, 0, 0)))
    xform(a, box(a, (0.18, 0.27, 0.008)), fold @ trs((side * 0.095, 0, 0)))
    box(b, (0.05, 0.05, 0.028), trs((side * 0.02, 0, 0)))
    box(b, (0.016, 0.28, 0.016), trs((side * 0.2, 0, 0)))
    for y in (-0.068, 0.0, 0.068):
        box(c, (0.16, 0.004, 0.011), trs((side * 0.11, y, 0)))
        xform(c, box(c, (0.17, 0.004, 0.011)), fold @ trs((side * 0.095, y, 0)))
    for x in (0.07, 0.15):
        box(c, (0.004, 0.26, 0.011), trs((side * x, 0, 0)))
        xform(c, box(c, (0.004, 0.26, 0.011)), fold @ trs((side * (x - 0.02), 0, 0)))
    part(f"Part_wing_solar_{tag}", [(a, wing(), False), (b, dark(), False), (c, hull(), False)])

    # fin：星鯨胸鰭的形狀
    a, b = new(), new()
    pts = [(0.0, 0.1), (0.14, 0.115), (0.3, 0.03), (0.42, -0.13), (0.47, -0.27), (0.43, -0.31), (0.3, -0.2), (0.15, -0.1), (0.0, -0.08)]
    xform(a, plate(a, flip(pts), 0.02), trs((0, 0, 0), (0, side * 0.12, 0)))
    box(b, (0.06, 0.06, 0.03), trs((side * 0.02, 0, 0)))
    part(f"Part_wing_fin_{tag}", [(a, wing(), False), (b, dark(), False)])

# ───────────────────────── charm ─────────────────────────
# flag：一根短桿＋三角小旗
a, b, c = new(), new(), new()
lean = trs((0, 0, 0), (0.18, 0, 0))
xform(a, cyl(a, 0.006, 0.004, 0.14, 6), lean @ trs((0, 0, 0.07)))
cyl(a, 0.016, 0.012, 0.012, 8, trs((0, 0, 0.004)))
xform(b, plate(b, [(0.0, 0.135), (-0.11, 0.108), (0.0, 0.08)], 0.004, axis="x"), lean)
xform(c, sphere(c, 0.009, 8, 5), lean @ trs((0, 0, 0.145)))
part("Part_charm_flag", [(a, dark(), True), (b, wing(), False), (c, glow("GlowCharm_flag", strength=0.8), True)])

# pip：坐在機背上的皮普（靜態姿勢）
a, b, c = new(), new(), new()
sphere(a, 0.062, 14, 9, trs((0, 0, 0.052), scale=(1, 1.05, 0.92)))
for s in (-1, 1):
    m = trs((s * 0.024, 0.008, 0.1), (0, s * 0.4, 0))
    xform(b, cyl(b, 0.003, 0.004, 0.045, 5), m @ trs((0, 0, 0.022)))
    xform(c, sphere(c, 0.008, 6, 4), m @ trs((0, 0, 0.048)))
cyl(b, 0.005, 0.016, 0.04, 6, trs((0, -0.075, 0.03)) @ AXIS_Y)
sphere(b, 0.02, 8, 4, trs((0, 0.063, 0.058), scale=(1, 0.35, 1)))  # 瞳孔
sphere(c, 0.036, 10, 5, trs((0, 0.052, 0.058), scale=(1, 0.42, 1)))  # 大眼睛
sphere(c, 0.009, 6, 4, trs((0, -0.1, 0.03)))  # 尾光
part("Part_charm_pip", [(a, mat("PipSkin", "#E9DDF7", roughness=0.6), True), (b, dark(), True),
                        (c, glow("GlowCharm_pip", strength=1.2), True)])

# crown：一頂小皇冠
a, c = new(), new()
cyl(a, 0.05, 0.046, 0.012, 14, trs((0, 0, 0.004)), caps=False)
cyl(c, 0.047, 0.05, 0.03, 14, trs((0, 0, 0.024)), caps=False)
for i in range(5):
    r = Matrix.Rotation(math.tau * i / 5, 4, "Z")
    xform(c, cyl(c, 0.014, 0.001, 0.04, 6), r @ trs((0.047, 0, 0.058)))
    xform(c, sphere(c, 0.007, 6, 4), r @ trs((0.047, 0, 0.082)))
part("Part_charm_crown", [(a, dark(), True), (c, glow("GlowCrown", "#FFD27A", 1.6), True)])

export(clips, "iris-parts", animations=False)
