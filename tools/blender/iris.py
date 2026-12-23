"""導引探測器 IRIS（DESIGN.md §4.6、§8.5；ENGINE.md §7）。

    blender -b -P tools/blender/iris.py -- <輸出資料夾>

輸出 iris.raw.glb（未壓縮；build.sh 再壓成 public/models/guide/iris.glb）。
身長 1 單位、機頭朝 Blender +Y（＝glTF −Z）。節點：Body／LensRing／Lens／ThrusterL／ThrusterR／Antenna（引擎直接操作），
另有 WingL／WingR、Collar、Nacelles、Stripe、Seams（全部深色細節）、Markings（藍色塗裝與編號），以及空的掛點 CharmMount（掛件用）。clip 只動空節點 Rig 與各個樞紐（LensMount、LensSlide、AntennaPivot、
ThrusterLMount／RMount、WingLPivot／RPivot）；有名字的網格本身不上動畫（LensRing 的 rotation.z 留給引擎轉）。
clip：idle／cruise／boost／scan／dock，全部可循環、沒有根節點位移。
"""
import math
import os
import sys

import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "life"))
from common import (FPS, Clips, box, cyl, empty, export_glb, material,  # noqa: E402
                    out_dir, sphere, torus, trs)
from kit import begin, cbox, crisp, face, glyph_runs, lathe, pipe, rect, slab, soften, strut, studs, vanes  # noqa: E402

HALF_PI = math.pi / 2
HULL = (0.30, 0.44, 0.27)
POWER = 2.6
CYAN = "#3DE8FF"

begin(weighted=True)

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

AXIS_Y = Matrix.Rotation(-HALF_PI, 4, "X")  # 把沿 Z 的形狀轉成沿 +Y

# 階層：Rig（空節點，clip 動它）底下全部是「空的樞紐 → 葉子網格」。
# 壓縮時的量化會在網格節點上加一層變換；網格節點如果自己有動畫或子節點，名字就會跑到多出來的父節點上，
# 引擎用名稱找到的就不是 Mesh。所以有名字的網格一律是不帶動畫的葉子。
rig = empty("Rig")


def pivot(name, location):
    return empty(name, parent=rig, location=location)


# 細節照材質收進少數幾個網格（多一個網格就多一個 draw call）：hull→Body、dark→Seams、grey→Nacelles、glow→Stripe、blue→Markings
hull, dark, grey, glow, blue = (bmesh.new() for _ in range(5))


def surf(y, deg, lift=0.0, up=(0, 1, 0)):
    """機身表面上的座標系（+Z＝法線）。deg＝繞機頭軸的角度：0＝右側、90＝背上、180＝左側、270＝腹部。"""
    k = (1.0 - abs(y / HULL[1]) ** POWER) ** (1.0 / POWER)
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    r = (abs(c) ** POWER + abs(s) ** POWER) ** (-1.0 / POWER)
    p = Vector((c * r * HULL[0] * k, y, s * r * HULL[2] * k))
    n = Vector([math.copysign(abs(v / h) ** (POWER - 1) / h, v) for v, h in zip(p, HULL)]).normalized()
    return face(p + n * lift, n, up)


def patch(bm, y0, y1, d0, d1, lift, ny=2, na=4):
    """服貼在機身上的色塊（弧形的貼花）。"""
    grid = [[bm.verts.new(surf(y0 + (y1 - y0) * i / ny, d0 + (d1 - d0) * k / na, lift).translation) for k in range(na + 1)] for i in range(ny + 1)]
    layer = bm.faces.layers.int.get("decal") or bm.faces.layers.int.new("decal")
    for i in range(ny):
        for k in range(na):
            bm.faces.new((grid[i][k], grid[i][k + 1], grid[i + 1][k + 1], grid[i + 1][k]))[layer] = 1


# ── Body：圓角機身。環沿機頭軸切（船殼材質的縫照這個方向走）；船尾不收成一點，切平之後往內凹成引擎艙
N = 48
RINGS = (0.42, 0.395, 0.36, 0.315, 0.262, 0.19, 0.17, 0.095, 0.02, -0.03, -0.09, -0.155, -0.22, -0.27, -0.318, -0.365, -0.392)
grid = [[hull.verts.new(surf(y, 360 * i / N).translation) for i in range(N)] for y in RINGS]
cells = {}
for r in range(len(RINGS) - 1):
    for i in range(N):
        cells[r, i] = hull.faces.new((grid[r][i], grid[r][(i + 1) % N], grid[r + 1][(i + 1) % N], grid[r + 1][i]))
rim = grid[-1]  # 船尾的唇：往外一圈小平面，再往內凹
for scale, y in ((0.95, -0.402), (0.87, -0.402), (0.84, -0.392), (0.84, -0.345)):
    ring = [hull.verts.new((v.co.x * scale, y, v.co.z * scale)) for v in grid[-1]]
    for i in range(N):
        hull.faces.new((rim[i], rim[(i + 1) % N], ring[(i + 1) % N], ring[i]))
    rim = ring


def recess(y_hi, y_lo, seg0, seg1, depth, thickness=0.006):
    """把一塊矩形的面往內壓（真的凹進去，邊緣吃得到光）。seg＝一圈 48 等分的第幾格。"""
    r0, r1 = RINGS.index(y_hi), RINGS.index(y_lo)
    faces = [cells[r, i % N] for r in range(r0, r1) for i in range(seg0, seg1)]
    bmesh.ops.recalc_face_normals(hull, faces=hull.faces[:])
    bmesh.ops.inset_region(hull, faces=faces, thickness=thickness, depth=-depth, use_even_offset=True)


for flip in (False, True):
    def seg(a, b):
        return (24 - b, 24 - a) if flip else (a, b)

    recess(-0.09, -0.22, *seg(5, 9), 0.014)     # 肩上的散熱口
    recess(0.17, 0.02, *seg(6, 11), 0.005)      # 前段上方的維修艙
    recess(0.17, 0.02, *seg(-7, -2), 0.005)     # 前段下方的維修艙
    recess(-0.27, -0.365, *seg(4, 10), 0.005)   # 船尾上緣
    recess(-0.27, -0.365, *seg(-9, -3), 0.005)
recess(-0.09, -0.22, 33, 39, 0.012)             # 腹部的感測器艙


def fins(bm, y0, y1, d0, d1, n, lift, w=0.6, t=0.007):
    """凹口裡的葉片：沿機頭方向排 n 片，每片橫跨 d0…d1。"""
    for k in range(n):
        y = y0 + (y1 - y0) * (k + 0.5) / n
        a, b = surf(y, d0, lift).translation, surf(y, d1, lift).translation
        slab(bm, ((a - b).length, abs(y1 - y0) / n * w, t), surf(y, (d0 + d1) / 2, lift) @ trs((0, 0, 0), (0.45, 0, 0)), 0.0015)


for side in (0, 1):
    def deg(a):
        return 180 - a if side else a

    # 肩上的散熱口：深色葉片＋中間一道灰色的隔板
    patch(dark, -0.216, -0.094, *sorted((deg(39), deg(66))), -0.0128)
    fins(dark, -0.097, -0.213, *sorted((deg(39.5), deg(65.5))), 7, -0.0125)
    # 維修艙：門板、把手、四角螺栓
    for d, w in ((63.5, 0.105), (-33.5, 0.105)):
        m = surf(0.095, deg(d), -0.005)
        slab(hull, (w, 0.108, 0.005), m, 0.004)
        slab(dark, (w * 0.34, 0.011, 0.004), m @ trs((0, -0.03, 0.005)), 0.002)
        slab(dark, (0.018, 0.018, 0.002), m @ trs((w * 0.28, 0.03, 0.005)), 0.004)
        studs(grey, [m @ trs((sx * w * 0.4, sy * 0.042, 0.005)) for sx in (-1, 1) for sy in (-1, 1)], 0.0042, 0.0022)
    # 船尾的檢修板：上面一塊百葉、下面一塊平板＋管線
    fins(grey, -0.28, -0.356, *sorted((deg(41), deg(64))), 4, -0.0035, 0.5, 0.005)
    m = surf(-0.318, deg(-45), -0.005)
    slab(hull, (0.13, 0.055, 0.005), m, 0.004)
    studs(grey, [m @ trs((sx * 0.054, 0, 0.005)) for sx in (-1, 1)], 0.0042, 0.0022)
    # 編號與色塊
    f = surf(0.095, deg(24), 0.0014, up=(0, 0, 1))
    for w, h, x, z in glyph_runs("IRIS", 0.046):
        rect(blue, f, w, h, x, z)
    patch(blue, 0.268, 0.29, *sorted((deg(-28), deg(68))), 0.0012, 1, 12)
    patch(blue, 0.3, 0.305, *sorted((deg(-28), deg(68))), 0.0012, 1, 12)
    for k in range(3):  # 船尾側面的三道斜條
        patch(blue, -0.355 + k * 0.03, -0.341 + k * 0.03, *sorted((deg(0), deg(18))), 0.0012, 1, 2)
    # 機身側面的姿態噴嘴（一組兩個）
    for y in (0.232, -0.236):
        m = surf(y, deg(-64), 0.0)
        cbox(grey, (0.05, 0.026, 0.012), m @ trs((0, 0, 0.004)), 0.004)
        for dx in (-0.012, 0.012):
            soften(dark, lathe(dark, [(0.0085, 0.009), (0.0085, 0.014), (0.004, 0.0105)], 8, m @ trs((dx, 0, 0))))
patch(blue, 0.02, 0.17, 84, 96, 0.0012, 3, 2)  # 背脊的色帶
patch(blue, -0.262, -0.37, 86, 94, 0.0012, 3, 2)

# ── 分件線與鉚釘
def hull_band(bm, y, width, lift=0.004, segments=48):
    """沿機身某個 y 截面貼一圈細帶（機身截面是超橢圓，不是圓）。"""
    patch(bm, y - width / 2, y + width / 2, 0, 360, lift, 1, segments)


hull_band(glow, -0.06, 0.018)
for y, w in ((0.2, 0.012), (-0.245, 0.012)):
    hull_band(dark, y, w, 0.002)
studs(grey, [surf(y, 9 + 18 * k, 0.0) for y in (0.216, -0.257) for k in range(20) if not (y < 0 and k in (4, 5))], 0.004, 0.0024)

# ── 背脊：天線座、資料線；腹部：感測器
lathe(dark, [(0.046, -0.004), (0.046, 0.006), (0.036, 0.011), (0.026, 0.011)], 16, trs((0, -0.16, 0.262)))
studs(grey, [trs((0.041 * math.cos(math.tau * k / 6), -0.16 + 0.041 * math.sin(math.tau * k / 6), 0.2675)) for k in range(6)], 0.0035, 0.002)
pipe(grey, [surf(y, d, h).translation for y, d, h in ((-0.115, 80, 0.0), (-0.1, 79, 0.009), (0.0, 78, 0.009), (0.18, 78, 0.009), (0.196, 78, 0.0))], 0.0055, 6)
for y in (-0.02, 0.06, 0.14):
    cbox(dark, (0.022, 0.012, 0.012), surf(y, 78, 0.006), 0.003)
m = surf(-0.155, 270, -0.012)
slab(dark, (0.16, 0.1, 0.004), m, 0.004)
lathe(grey, [(0.036, 0.0), (0.036, 0.016), (0.03, 0.02), (0.028, 0.014)], 16, m)
lathe(dark, [(0.028, 0.012), (0.02, 0.022), (0.008, 0.027)], 14, m)
for dx in (-0.06, 0.06):
    lathe(grey, [(0.013, 0.0), (0.013, 0.012), (0.009, 0.014)], 10, m @ trs((dx, 0, 0)))

# ── 船尾引擎艙：深色隔艙壁＋主噴口＋一圈光（背對鏡頭時的「另一張臉」）
AFT = Matrix.Rotation(HALF_PI, 4, "X")  # +Z → −Y（開口朝後）
bulk = [Vector((v.co.x * 0.845, -0.348, v.co.z * 0.845)) for v in grid[-1]]
dark.faces.new([dark.verts.new(p) for p in bulk])
lathe(grey, [(0.1, 0.345), (0.1, 0.366), (0.09, 0.372), (0.07, 0.372), (0.066, 0.385), (0.078, 0.418), (0.088, 0.445), (0.093, 0.447), (0.093, 0.455), (0.084, 0.455)], 24, AFT, cap=False)
lathe(dark, [(0.084, 0.455), (0.07, 0.42), (0.056, 0.398), (0.03, 0.396)], 24, AFT)
lathe(glow, [(0.0725, 0.425), (0.066, 0.424), (0.0665, 0.418), (0.0715, 0.42)], 24, AFT, cap=False)
lathe(grey, [(0.024, 0.39), (0.022, 0.414), (0.006, 0.43)], 14, AFT)
vanes(grey, 0.02, 0.066, (0, -0.408, 0), 8, 0.004, 0.018)
for k in range(8):  # 隔艙壁上的加強肋、螺栓；四根推力桿
    a = math.tau * (k + 0.5) / 8
    d = Vector((math.cos(a), 0, math.sin(a) * 0.92))
    if k % 2 == 0:
        strut(grey, d * 0.098 + Vector((0, -0.352, 0)), d * 0.068 + Vector((0, -0.405, 0)), 0.0055, 6)
    slab(grey, (0.012, 0.026, 0.01), face(d * 0.12 + Vector((0, -0.348, 0)), (0, -1, 0), d), 0.003)
for x in (-0.115, 0.115):  # 船尾燈
    lathe(dark, [(0.013, 0.346), (0.013, 0.362), (0.01, 0.362)], 10, trs((x, 0, 0)) @ AFT, cap=False)
    lathe(glow, [(0.01, 0.358), (0.004, 0.364)], 10, trs((x, 0, 0)) @ AFT)

# ── Collar：鏡頭座（深色，兩階＋一圈螺栓＋灰色飾環）
bm = bmesh.new()
lathe(bm, [(0.224, 0.34), (0.226, 0.382), (0.22, 0.388), (0.22, 0.396), (0.226, 0.402), (0.224, 0.436), (0.21, 0.452), (0.206, 0.462), (0.19, 0.466), (0.15, 0.458)], 40, AXIS_Y)
for k in range(12):  # 對焦環的防滑齒
    a = math.tau * (k + 0.5) / 12
    slab(bm, (0.03, 0.022, 0.006), face((0.2245 * math.cos(a), 0.419, 0.2245 * math.sin(a)), (math.cos(a), 0, math.sin(a)), (0, 1, 0)), 0.003)
collar = crisp("Collar", bm, mat_dark, rig)
lathe(grey, [(0.2205, 0.387), (0.2235, 0.389), (0.2235, 0.395), (0.2205, 0.397)], 40, AXIS_Y, cap=False)
studs(grey, [face((0.198 * math.cos(math.tau * k / 16), 0.4635, 0.198 * math.sin(math.tau * k / 16)), (0, 1, 0)) for k in range(16)], 0.0045, 0.0025)

# ── LensMount（clip 縮放）→ LensRing（引擎轉 rotation.z）
mount = empty("LensMount", parent=rig, location=(0, 0.47, 0))
bm = bmesh.new()
torus(bm, 0.172, 0.03, 44, 8, AXIS_Y)
for i in range(8):  # 虹膜葉片：往內斜插的小片
    a = math.tau * i / 8
    m = Matrix.Rotation(a, 4, "Y") @ trs((0.118, 0.0, 0), (0, 0.5, 0), (0.07, 0.014, 0.03))
    box(bm, (1, 1, 1), m)
ring = crisp("LensRing", bm, mat_ring, mount)

# ── Lens：深色玻璃圓頂
bm = bmesh.new()
sphere(bm, 0.128, 28, 14, trs((0, 0, 0), (0, 0, 0), (1, 0.5, 1)))
lens = pivot("LensSlide", (0, 0.455, 0))
crisp("Lens", bm, mat_lens, lens)
# 瞳孔與反光點：引擎會把 Lens 整顆調亮，這兩個不受控制的小件讓它一直有「眼神」
bm = bmesh.new()
sphere(bm, 0.062, 20, 10, trs((0, 0.048, 0), scale=(1, 0.42, 1)))
crisp("Pupil", bm, mat_pupil, lens)
bm = bmesh.new()
sphere(bm, 0.017, 10, 6, trs((-0.04, 0.062, 0.045), scale=(1, 0.5, 1)))
crisp("Glint", bm, mat_glint, lens)

# ── Nacelles：兩側推進器外殼（進氣口、風扇、分件槽、散熱鰭片）＋掛架與管線
for side in (-1, 1):
    pod = trs((side * 0.37, 0, -0.04)) @ AXIS_Y
    lathe(grey, [(0.08, -0.386), (0.096, -0.384), (0.1, -0.374), (0.1, -0.345), (0.094, -0.335), (0.09, -0.16), (0.084, -0.156),
                 (0.084, -0.146), (0.0895, -0.142), (0.086, -0.04), (0.081, 0.0), (0.074, 0.016), (0.066, 0.018), (0.06, 0.008), (0.058, -0.03)], 20, pod, cap=False)
    lathe(dark, [(0.06, -0.02), (0.02, -0.024)], 20, pod)
    lathe(grey, [(0.018, -0.024), (0.016, 0.0), (0.005, 0.014)], 12, pod)
    vanes(grey, 0.014, 0.059, (side * 0.37, -0.008, -0.04), 9, 0.003, 0.018, 0.7)
    for k in range(7):  # 外側的散熱鰭片
        a = math.radians(-54 + 18 * k) if side > 0 else math.radians(126 + 18 * k)
        d = Vector((math.cos(a), 0, math.sin(a)))
        slab(dark, (0.007, 0.13, 0.012), face(Vector((side * 0.37, -0.243, -0.04)) + d * 0.0925, d, (0, 1, 0)), 0.002)
    m = face((side * 0.37, -0.09, 0.0475), (0, 0, 1), (0, 1, 0))  # 上方的檢修門
    slab(dark, (0.05, 0.056, 0.0012), m, 0.0)
    slab(grey, (0.044, 0.05, 0.004), m, 0.003)
    # 掛架：上下兩片＋中間的管
    cbox(grey, (0.1, 0.15, 0.026), trs((side * 0.29, -0.18, -0.04)), 0.006)
    cbox(dark, (0.07, 0.05, 0.04), trs((side * 0.292, -0.18, -0.04)), 0.006)
    pipe(dark, [(side * 0.25, -0.29, -0.02), (side * 0.29, -0.3, 0.0), (side * 0.325, -0.3, 0.015), (side * 0.345, -0.29, 0.04)], 0.007, 6)
    pipe(dark, [(side * 0.25, -0.29, -0.06), (side * 0.29, -0.3, -0.075), (side * 0.325, -0.3, -0.09)], 0.006, 6)

body = crisp("Body", hull, mat_hull, rig)
seams = crisp("Seams", dark, mat_dark, rig)
nacelles = crisp("Nacelles", grey, mat_grey, rig)
stripe = crisp("Stripe", glow, mat_stripe, rig)
markings = crisp("Markings", blue, mat_wing, rig)

# ── ThrusterL／R：噴口（原點在噴口前緣，scale.y 往後拉長）
thrusters = []
for name, side, mat in (("ThrusterL", -1, mat_thr_l), ("ThrusterR", 1, mat_thr_r)):
    bm = bmesh.new()
    lathe(bm, [(0.08, 0.0), (0.09, 0.05), (0.09, 0.058), (0.078, 0.112), (0.07, 0.12), (0.066, 0.112), (0.072, 0.05), (0.05, 0.014)], 20, AFT)
    lathe(bm, [(0.03, 0.02), (0.026, 0.07), (0.006, 0.1)], 12, AFT)  # 內錐（火焰芯）
    vanes(bm, 0.024, 0.07, (0, -0.045, 0), 8, 0.004, 0.022)
    for k in range(10):  # 外圈的可動葉片
        a = math.tau * k / 10
        d = Vector((math.cos(a), 0, math.sin(a)))
        slab(bm, (0.034, 0.05, 0.005), face(d * 0.0838 + Vector((0, -0.086, 0)), d + Vector((0, -0.2, 0)), (0, 1, 0)), 0.004)
    thrusters.append(pivot(name + "Mount", (side * 0.37, -0.38, -0.04)))
    crisp(name, bm, mat, thrusters[-1])

# ── Antenna：背上的天線（原點在底座）
bm = bmesh.new()
cyl(bm, 0.02, 0.014, 0.03, 12, trs((0, 0, 0.015)))
cyl(bm, 0.008, 0.005, 0.3, 8, trs((0, 0, 0.17)))
cyl(bm, 0.002, 0.04, 0.03, 16, trs((0, 0, 0.2)), caps=False)  # 小碟
sphere(bm, 0.02, 12, 8, trs((0, 0, 0.33)))
antenna = pivot("AntennaPivot", (0, -0.16, 0.245))
crisp("Antenna", bm, mat_antenna, antenna)

# ── WingL／R：可收折的小翼板（原點在翼根）
wings = {}
for name, side in (("WingL", -1), ("WingR", 1)):
    bm = bmesh.new()
    cbox(bm, (0.36, 0.26, 0.01), trs((side * 0.2, 0, 0)), 0.003)
    for face_z in (-1, 1):  # 兩面：2×4 的電池片，中間留縫
        for i in range(4):
            for k in range(2):
                m = trs((side * (0.07 + i * 0.087), -0.058 + k * 0.116, face_z * 0.0048), (0 if face_z > 0 else math.pi, 0, 0))
                slab(bm, (0.077, 0.1, 0.003), m, 0.002)
    cbox(bm, (0.012, 0.27, 0.018), trs((side * 0.378, 0, 0)), 0.004)  # 翼尖的收邊
    for v in bm.verts:  # 翼尖收窄、後掠
        t = max(abs(v.co.x) - 0.02, 0) / 0.36
        v.co.y = v.co.y * (1 - 0.45 * t) - 0.07 * t
    cbox(bm, (0.05, 0.16, 0.024), trs((side * 0.02, 0, 0)), 0.006)  # 翼根鉸鏈
    for y in (-0.05, 0.05):
        soften(bm, cyl(bm, 0.016, 0.016, 0.036, 10, trs((side * 0.034, y, 0)) @ AXIS_Y))
    wings[name] = pivot(name + "Pivot", (side * 0.285, -0.02, 0.03))
    crisp(name, bm, mat_wing, wings[name])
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
