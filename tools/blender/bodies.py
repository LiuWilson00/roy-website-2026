"""網格天體（DESIGN.md §8.5：真的需要網格的才用 glb）。

    blender -b -P tools/blender/bodies.py -- <輸出資料夾>

輸出 launchpad／beacon／signal-station／asteroids 的 .raw.glb（build.sh 再壓進 public/models/bodies/）。
每個都以原點為中心、半徑約 1 單位（Blender +Z 上 → glTF +Y 上）。
材質名稱以 Glow 開頭的是發光件：元件（src/assets3d/bodies/*.tsx）會把它的 emissive 換成該區的強調色。
"""
import math
import os
import sys

import bmesh
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(__file__))
from common import (box, cyl, empty, export_glb, ico, material, obj_from_bmesh, out_dir,  # noqa: E402
                    reset_scene, rock, sphere, torus, trs)

HALF_PI = math.pi / 2
OUT = out_dir()
ROT_X = Matrix.Rotation(HALF_PI, 4, "X")
ROT_Y = Matrix.Rotation(HALF_PI, 4, "Y")


def spin(i, n):
    return Matrix.Rotation(math.tau * i / n, 4, "Z")


# ───────────────────────── launchpad：發射平台 ─────────────────────────
def launchpad():
    reset_scene()
    deck = material("Deck", "#232D45", metallic=0.25, roughness=0.55)
    struct = material("Struct", "#6A7896", metallic=0.3, roughness=0.45)
    glow = material("Glow", "#0B1622", roughness=0.4, emissive="#3DE8FF", strength=1.4)

    bm = bmesh.new()
    cyl(bm, 1.0, 1.0, 0.06, 48, trs((0, 0, -0.03)))            # 主甲板
    cyl(bm, 0.86, 1.06, 0.12, 48, trs((0, 0, -0.12)))          # 裙邊（下窄上寬）
    cyl(bm, 0.56, 0.56, 0.025, 48, trs((0, 0, 0.012)))         # 中央起降墊
    cyl(bm, 0.3, 0.5, 0.22, 24, trs((0, 0, -0.29)))            # 底座
    cyl(bm, 0.12, 0.2, 0.3, 16, trs((0, 0, -0.52)))            # 龍骨
    root = obj_from_bmesh("Launchpad", bm, deck)

    bm = bmesh.new()
    for i in range(12):                                        # 甲板分格
        box(bm, (0.42, 0.012, 0.012), spin(i, 12) @ trs((0.78, 0, 0.004)))
    for i in range(4):                                         # 四座夾臂塔
        m = spin(i + 0.5, 4)
        box(bm, (0.07, 0.1, 0.5), m @ trs((0.9, 0, 0.22), (0, -0.18, 0)))
        box(bm, (0.22, 0.05, 0.035), m @ trs((0.78, 0, 0.44), (0, 0.25, 0)))
        box(bm, (0.16, 0.16, 0.05), m @ trs((0.93, 0, 0.0)))
    for i in range(3):                                         # 底部桁架
        box(bm, (0.5, 0.03, 0.03), spin(i, 3) @ trs((0.45, 0, -0.3), (0, 0.5, 0)))
    obj_from_bmesh("LaunchpadStruct", bm, struct, smooth=False, parent=root)

    bm = bmesh.new()
    for r in (0.57, 0.8, 1.005):                               # 發光環
        torus(bm, r, 0.007, 96, 6, trs((0, 0, 0.012 if r < 1 else -0.03)))
    for i in range(16):                                        # 跑道燈
        sphere(bm, 0.014, 8, 6, spin(i, 16) @ trs((0.69, 0, 0.012)))
    for i in range(4):                                         # 塔頂燈
        sphere(bm, 0.025, 10, 8, spin(i + 0.5, 4) @ trs((0.86, 0, 0.5)))
    for i in range(4):                                         # 墊上的十字標線
        box(bm, (0.2, 0.01, 0.004), spin(i, 4) @ trs((0.36, 0, 0.026)))
    obj_from_bmesh("LaunchpadGlow", bm, glow, parent=root)
    export_glb(os.path.join(OUT, "launchpad.raw.glb"))


# ───────────────────────── beacon：航標 ─────────────────────────
def beacon():
    reset_scene()
    core_m = material("GlowCore", "#0B1622", roughness=0.3, emissive="#7AA8FF", strength=2.2)
    ring_m = material("GlowRing", "#0B1622", roughness=0.4, emissive="#7AA8FF", strength=1.2)
    frame_m = material("Frame", "#C9D2E0", metallic=0.3, roughness=0.4)

    root = empty("Beacon")
    bm = bmesh.new()
    ico(bm, 0.2, 1, trs(scale=(1, 1, 1.5)))                  # 菱形核心
    obj_from_bmesh("Core", bm, core_m, smooth=False, parent=root)

    bm = bmesh.new()
    torus(bm, 0.5, 0.014, 40, 6)                               # 三圈籠架
    torus(bm, 0.5, 0.014, 40, 6, ROT_X)
    torus(bm, 0.5, 0.014, 40, 6, ROT_Y)
    for z in (-1, 1):                                          # 上下桅杆
        cyl(bm, 0.012, 0.004, 0.42, 6, trs((0, 0, z * 0.7), (0 if z > 0 else math.pi, 0, 0)))
        ico(bm, 0.035, 1, trs((0, 0, z * 0.93)))
    for i in range(4):                                         # 四片小翼
        box(bm, (0.2, 0.008, 0.09), spin(i, 4) @ trs((0.62, 0, 0)))
    obj_from_bmesh("Frame", bm, frame_m, parent=root)

    bm = bmesh.new()
    torus(bm, 0.95, 0.016, 72, 6)
    for i in range(12):                                        # 刻度
        box(bm, (0.06, 0.012, 0.012), spin(i, 12) @ trs((0.9, 0, 0)))
    obj_from_bmesh("Ring", bm, ring_m, parent=root)

    bm = bmesh.new()                                           # 長期合作那顆的第二圈（元件依 double 顯示）
    torus(bm, 1.3, 0.012, 80, 6)
    obj_from_bmesh("RingOuter", bm, ring_m, parent=root)
    export_glb(os.path.join(OUT, "beacon.raw.glb"))


# ───────────────────────── signal-station：訊號站 ─────────────────────────
def signal_station():
    reset_scene()
    hull = material("StationHull", "#C9D2E0", metallic=0.25, roughness=0.45)
    dark = material("StationDark", "#55617C", metallic=0.3, roughness=0.45)
    panel = material("StationPanel", "#1E3F8F", metallic=0.2, roughness=0.3, emissive="#16327A", strength=0.35)
    glow = material("Glow", "#0B1622", roughness=0.4, emissive="#5CFFB0", strength=1.6)
    dish_m = material("Dish", "#DFE5EE", metallic=0.2, roughness=0.45)
    dish_glow = material("GlowDish", "#0B1622", roughness=0.3, emissive="#5CFFB0", strength=2.4)

    bm = bmesh.new()
    cyl(bm, 0.15, 0.15, 0.9, 20)                               # 主軸
    sphere(bm, 0.15, 20, 10, trs((0, 0, 0.45)))
    cyl(bm, 0.2, 0.2, 0.16, 20, trs((0, 0, 0.0)))              # 中段艙
    cyl(bm, 0.11, 0.15, 0.16, 20, trs((0, 0, -0.53)))
    torus(bm, 0.72, 0.065, 64, 12)                             # 居住環
    for i in range(4):                                         # 輻條
        cyl(bm, 0.022, 0.022, 0.55, 8, spin(i + 0.5, 4) @ trs((0.42, 0, 0)) @ ROT_Y)
    root = obj_from_bmesh("Station", bm, hull)

    bm = bmesh.new()
    for i in range(8):                                         # 居住環上的艙段
        box(bm, (0.09, 0.16, 0.15), spin(i, 8) @ trs((0.72, 0, 0)))
    cyl(bm, 0.03, 0.03, 0.7, 8, trs((0, -0.5, -0.25)) @ ROT_X)  # 靠港臂（朝 glTF +Z，面向來船）
    cyl(bm, 0.085, 0.085, 0.05, 16, trs((0, -0.86, -0.25)) @ ROT_X)
    for side in (-1, 1):                                       # 太陽能板的桁架
        cyl(bm, 0.012, 0.012, 0.9, 6, trs((side * 0.5, 0, -0.5)) @ ROT_Y)
    cyl(bm, 0.008, 0.003, 0.4, 6, trs((0, 0, -0.8), (math.pi, 0, 0)))  # 底部桅杆
    obj_from_bmesh("StationDark", bm, dark, smooth=False, parent=root)

    bm = bmesh.new()
    for side in (-1, 1):
        for k in (0.42, 0.78):
            box(bm, (0.3, 0.34, 0.008), trs((side * k, 0, -0.5), (0.35, 0, 0)))
    obj_from_bmesh("StationPanels", bm, panel, smooth=False, parent=root)

    bm = bmesh.new()
    torus(bm, 0.79, 0.008, 96, 6)                              # 環外緣的燈帶
    torus(bm, 0.2, 0.008, 32, 6, trs((0, 0, 0.09)))
    torus(bm, 0.085, 0.012, 24, 6, trs((0, -0.89, -0.25)) @ ROT_X)  # 泊位的對接環
    ico(bm, 0.022, 1, trs((0, 0, -1.0)))
    for i in range(8):                                         # 窗
        box(bm, (0.012, 0.05, 0.02), spin(i + 0.5, 8) @ trs((0.787, 0, 0)))
    obj_from_bmesh("StationGlow", bm, glow, parent=root)

    # 碟型天線：獨立節點（元件讓它慢慢擺動、發脈衝）；原點在關節
    joint = empty("DishJoint", parent=root, location=(0, 0, 0.6))
    joint.rotation_euler = (-0.6, 0.0, 0.5)
    bm = bmesh.new()
    segs, rings = 32, 6                                        # 拋物面
    prev = None
    for j in range(rings + 1):
        r = 0.44 * j / rings
        z = 0.1 + 0.55 * r * r
        ring = [bm.verts.new((r * math.cos(math.tau * i / segs), r * math.sin(math.tau * i / segs), z))
                for i in range(segs)] if j else [bm.verts.new((0, 0, z))]
        if prev is not None:
            for i in range(segs):
                k = (i + 1) % segs
                if len(prev) == 1:
                    bm.faces.new((prev[0], ring[i], ring[k]))
                else:
                    bm.faces.new((prev[i], ring[i], ring[k], prev[k]))
        prev = ring
    cyl(bm, 0.03, 0.02, 0.1, 10, trs((0, 0, 0.05)))
    for i in range(3):                                         # 饋源支架
        cyl(bm, 0.005, 0.005, 0.36, 5, spin(i, 3) @ trs((0.15, 0, 0.27), (0, -0.6, 0)))
    obj_from_bmesh("Dish", bm, dish_m, parent=joint)
    bm = bmesh.new()
    ico(bm, 0.035, 1, trs((0, 0, 0.42)))
    torus(bm, 0.44, 0.006, 48, 5, trs((0, 0, 0.1 + 0.55 * 0.44 * 0.44)))
    obj_from_bmesh("DishFeed", bm, dish_glow, parent=joint)
    export_glb(os.path.join(OUT, "signal-station.raw.glb"))


# ───────────────────────── asteroids：石塊（引擎／元件 instancing） ─────────────────────────
def asteroids():
    reset_scene()
    mat = material("Rock", "#8C7F6A", metallic=0.0, roughness=0.95)
    for i, (seed, subdiv, rough) in enumerate(((11, 3, 0.42), (23, 3, 0.5), (37, 3, 0.34), (58, 3, 0.6), (71, 4, 0.45))):
        bm = bmesh.new()
        rock(bm, seed, 1.0, subdiv, rough)
        obj_from_bmesh(f"Rock{i}", bm, mat)  # 都放原點：元件只拿幾何去 instancing
    export_glb(os.path.join(OUT, "asteroids.raw.glb"))


launchpad()
beacon()
signal_station()
asteroids()
