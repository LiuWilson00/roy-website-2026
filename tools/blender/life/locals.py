"""在地居民 pack（LIFE.md §2.2、§3.2）：SurveyDrone／SyncShuttle／LanternFerry／RingButler／LedgerFreighter／ExhibitBuoy／RockMiner／DockHand。

    blender -b -P tools/blender/life/locals.py -- <輸出資料夾>      → locals.raw.glb

沒有 clip 的四種（SyncShuttle／LanternFerry／RingButler／LedgerFreighter）整隻合併成一個網格，直接 instancing。
「前面」朝 Blender +Y；站著的（RingButler／ExhibitBuoy／DockHand／RockMiner）+Z 是上，原點在身體中心。
"""
import math
import os
import sys

import bmesh

sys.path.insert(0, os.path.dirname(__file__))
from kit import (mark, AXIS_X, AXIS_Y, CYAN, DARK, FPS, GREY, HULL, TAU, WING, Anim, Model, band, begin, box, capsule, cbox, cyl,  # noqa: E402
                 dish, export, face, grille, hazard, hull_boxes, ico, ink, label, lathe, loft, nozzle, paint, pipe, plate, rect, ribbon, slab, soften,
                 sphere, strut, torus, trs, wave, xform)
from mathutils import Matrix, Vector  # noqa: E402

clips = begin(weighted=True)
AMBER, GOLD, CORAL, LIME, MAGENTA, BLUE = "#FFB547", "#E8C98A", "#FF8A7A", "#B6F35A", "#FF4FD8", "#5B8CFF"
GLASS, RED, WARM = "#0E1B33", "#FF5A5A", "#FFF1CF"
# 三角面上限（＝src/life/catalog.ts 的 maxTris）
LIMITS = dict(SurveyDrone=1400, SyncShuttle=1200, LanternFerry=1400, RingButler=1200, LedgerFreighter=1600, ExhibitBuoy=1000, RockMiner=1400, DockHand=5700)


def spin(i, n, off=0.0):
    return Matrix.Rotation(TAU * (i + off) / n, 4, "Z")


# ───────────────────────── SurveyDrone：測繪無人機（CADASU Pro），0.5 ─────────────────────────
def survey_drone():
    m = Model("SurveyDrone")
    bm = bmesh.new()
    loft(bm, [(0.13, 0.02, 0.018), (0.1, 0.06, 0.04), (0.04, 0.08, 0.05), (-0.07, 0.08, 0.05), (-0.12, 0.045, 0.032)], 12, power=3.0)
    s = mark(bm)
    band(bm, 0.04, 0.08, 0.05, 0.008, 0.003, 12, 3.0)
    for i in range(4):  # 四支機臂＋環形涵道＋馬達座
        r = spin(i, 4, 0.5)
        box(bm, (0.12, 0.022, 0.014), r @ trs((0.11, 0, 0.0)))
        torus(bm, 0.074, 0.013, 12, 5, r @ trs((0.2, 0, 0.0)))
        cyl(bm, 0.018, 0.022, 0.035, 6, r @ trs((0.2, 0, -0.005)))
        box(bm, (0.14, 0.006, 0.006), r @ trs((0.2, 0, 0.0)))
    for dx in (-0.06, 0.06):  # 起落架
        strut(bm, (dx, 0.05, -0.04), (dx * 1.5, 0.07, -0.13), 0.006)
        strut(bm, (dx, -0.05, -0.04), (dx * 1.5, -0.07, -0.13), 0.006)
        strut(bm, (dx * 1.5, 0.1, -0.13), (dx * 1.5, -0.1, -0.13), 0.007)
    strut(bm, (0, -0.06, 0.045), (0, -0.09, 0.14), 0.005)  # 天線
    cyl(bm, 0.03, 0.03, 0.012, 8, trs((0, 0.0, 0.056)))  # GPS 圓盤
    paint(bm, s, DARK)
    s = mark(bm)
    box(bm, (0.07, 0.03, 0.02), trs((0, 0.085, 0.035), (-0.45, 0, 0)))  # 前鏡頭罩
    paint(bm, s, GLASS)
    s = mark(bm)
    for i in range(4):  # 旋翼（發光的圓盤）
        cyl(bm, 0.056, 0.056, 0.005, 10, spin(i, 4, 0.5) @ trs((0.2, 0, 0.004)))
    box(bm, (0.06, 0.012, 0.012), trs((0, 0.118, 0.0)))
    ico(bm, 0.012, 1, trs((0, -0.09, 0.145)))
    paint(bm, s, CYAN, glow=True)
    s = mark(bm)
    box(bm, (0.02, 0.012, 0.012), trs((0, -0.122, 0.01)))
    paint(bm, s, RED, glow=True)
    m.mesh(bm, HULL)
    gimbal = m.pivot("GimbalPivot", (0, 0.02, -0.05))
    bm = bmesh.new()
    box(bm, (0.075, 0.02, 0.05), trs((0, 0.02, -0.065)))
    box(bm, (0.055, 0.075, 0.05), trs((0, 0.03, -0.1)))
    cyl(bm, 0.028, 0.03, 0.03, 8, trs((0, 0.075, -0.1)) @ AXIS_Y)
    for dx in (-0.045, 0.045):
        box(bm, (0.012, 0.03, 0.06), trs((dx, 0.02, -0.085)))
    m.mesh(bm, DARK, parent=gimbal)
    lens = m.pivot("LensPivot", (0, 0.07, -0.1), parent=gimbal)
    bm = bmesh.new()
    sphere(bm, 0.022, 6, 4, trs((0, 0.07, -0.1), scale=(1, 0.6, 1)))
    m.mesh(bm, AMBER, parent=lens, glow=True)
    m.finish(LIMITS[m.name])
    a = Anim(clips, m)
    N = 2 * FPS  # scan：雲台下擺、左右掃、鏡頭閃
    for f in range(0, N + 1, 2):
        t = f / N
        down = math.sin(math.pi * t) ** 0.6 if 0 < t < 1 else 0.0
        a.key("scan", gimbal, f, rotation=(-0.9 * down, 0, 0.35 * down * wave(f, N, 2)))
        k = 1 + 1.3 * max(0.0, wave(f, N, 4)) * down
        a.key("scan", lens, f, scale=(k, k, k))
        a.key("scan", m.rig, f, rotation=(0.05 * down, 0.03 * wave(f, N, 2), 0))


# ───────────────────────── SyncShuttle：同步梭（CADASU SaaS），0.6 ─────────────────────────
def sync_shuttle():
    m = Model("SyncShuttle", merged=True)
    bm = bmesh.new()
    capsule(bm, 0.105, 0.6, 14, rings=4)
    s = mark(bm)
    loft(bm, [(0.24, 0.07, 0.035, 0.07), (0.16, 0.085, 0.045, 0.085), (0.06, 0.07, 0.03, 0.09)], 8, power=2.4)  # 座艙罩
    paint(bm, s, GLASS)
    s = mark(bm)
    for i in range(3):  # 尾翼
        xform(bm, plate(bm, [(-0.1, 0.1), (-0.27, 0.2), (-0.31, 0.2), (-0.27, 0.1)], 0.012, axis="x"), Matrix.Rotation(TAU * i / 3, 4, "Y"))
    band(bm, 0.0, 0.105, 0.105, 0.012, 0.003, 14)
    band(bm, -0.12, 0.105, 0.105, 0.012, 0.003, 14)
    nozzle(bm, 0.06, 0.07, (0, -0.35, 0), 10, 1.2, 1)
    strut(bm, (0, -0.05, -0.1), (0, -0.05, -0.19), 0.006)  # 機腹的資料天線
    dish(bm, 0.05, (0, -0.05, -0.19), (3.14159, 0, 0), 8)
    paint(bm, s, DARK)
    s = mark(bm)
    for y in (-0.2, 0.2):  # 兩端的發光環
        torus(bm, 0.112, 0.016, 14, 5, trs((0, y, 0)) @ AXIS_Y)
    for y in (0.1, 0.05, -0.05, -0.1):  # 舷窗（一格一格的資料燈）
        hull_boxes(bm, y, 0.107, 0.107, (0.0, 3.14159), (0.03, 0.026, 0.008))
    cyl(bm, 0.012, 0.045, 0.05, 8, trs((0, -0.33, 0)) @ AXIS_Y)
    paint(bm, s, BLUE, glow=True)
    m.mesh(bm, HULL)
    m.finish(LIMITS[m.name])


# ───────────────────────── LanternFerry：燈籠接駁艇（全社區），0.6 ─────────────────────────
def lantern_ferry():
    m = Model("LanternFerry", merged=True)
    wood, dark_wood = "#C98A4B", "#3A2A1E"
    bm = bmesh.new()  # 船身：翹起的船頭、平底
    loft(bm, [(0.34, 0.012, 0.02, 0.09), (0.28, 0.05, 0.035, 0.04), (0.17, 0.12, 0.05, 0.0), (-0.18, 0.14, 0.05, 0.0), (-0.28, 0.11, 0.045, 0.01), (-0.32, 0.06, 0.035, 0.03)],
         10, power=4.0)
    s = mark(bm)  # 船舷的飾條、甲板、棚柱、船尾燈桿、舵
    for y, rx in ((0.17, 0.12), (0.0, 0.132), (-0.18, 0.14)):
        band(bm, y, rx, 0.05, 0.012, 0.004, 10, 4.0)
    box(bm, (0.24, 0.36, 0.012), trs((0, -0.02, 0.052)))
    for dx in (-0.095, 0.095):
        for dy in (-0.12, 0.08):
            box(bm, (0.014, 0.014, 0.12), trs((dx, dy, 0.11)))
        strut(bm, (dx, -0.12, 0.09), (dx, 0.08, 0.09), 0.005)  # 欄杆
    strut(bm, (0, -0.29, 0.05), (0, -0.29, 0.27), 0.008)
    strut(bm, (0, -0.29, 0.26), (0, -0.36, 0.25), 0.006)
    xform(bm, plate(bm, [(-0.3, -0.04), (-0.38, -0.08), (-0.38, 0.0), (-0.3, 0.03)], 0.01, axis="x"), trs((0, 0, 0.0)))  # 舵
    strut(bm, (0.13, 0.05, 0.06), (0.26, -0.2, -0.06), 0.006)  # 槳
    box(bm, (0.012, 0.07, 0.03), trs((0.265, -0.21, -0.065), (0, 0, -0.5)))
    paint(bm, s, dark_wood)
    s = mark(bm)  # 棚頂：兩片斜的（翹簷）
    for side in (-1, 1):
        xform(bm, plate(bm, [(0, -0.16), (0.15, -0.17), (0.14, 0.13), (0, 0.12)], 0.014), trs((0, 0, 0.19), (0, side * 0.32, 0)) @ trs(scale=(side, 1, 1)))
    box(bm, (0.016, 0.3, 0.016), trs((0, -0.02, 0.195)))
    paint(bm, s, "#B8473A")
    s = mark(bm)  # 燈籠（暖色）：船尾一盞大的、棚簷一串小的、船頭一盞
    sphere(bm, 0.052, 10, 6, trs((0, -0.36, 0.18), scale=(1, 1, 1.25)))
    for side in (-1, 1):
        for dy in (-0.13, -0.02, 0.09):
            sphere(bm, 0.02, 6, 4, trs((side * 0.14, dy, 0.125), scale=(1, 1, 1.2)))
    sphere(bm, 0.024, 6, 4, trs((0, 0.33, 0.13)))
    paint(bm, s, AMBER, glow=True)
    s = mark(bm)  # 燈籠的蓋與底
    cyl(bm, 0.03, 0.03, 0.012, 6, trs((0, -0.36, 0.25)))
    cyl(bm, 0.03, 0.03, 0.012, 6, trs((0, -0.36, 0.11)))
    paint(bm, s, dark_wood)
    m.mesh(bm, wood)
    m.finish(LIMITS[m.name])


# ───────────────────────── RingButler：環帶管家（上流物業），高 0.5 ─────────────────────────
def ring_butler():
    m = Model("RingButler", merged=True)
    coat = "#2A2F45"
    bm = bmesh.new()
    sphere(bm, 0.1, 12, 8, trs((0, 0, -0.08), scale=(0.85, 0.75, 1.35)))  # 身體（燕尾服）
    for side in (-1, 1):  # 燕尾
        xform(bm, plate(bm, [(-0.04, -0.1), (-0.11, -0.26), (-0.06, -0.27), (0.0, -0.12)], 0.012, axis="x"), trs((side * 0.035, 0, 0), (0, 0, side * 0.2)))
    cyl(bm, 0.06, 0.06, 0.08, 10, trs((0, 0, 0.255)))  # 高帽
    cyl(bm, 0.09, 0.09, 0.01, 10, trs((0, 0, 0.215)))
    s = mark(bm)  # 滑板
    loft(bm, [(0.19, 0.04, 0.01, -0.235), (0.13, 0.085, 0.016, -0.235), (-0.12, 0.085, 0.016, -0.235), (-0.19, 0.05, 0.012, -0.225)], 10, power=3.0)
    paint(bm, s, DARK)
    s = mark(bm)  # 頭、襯衫前襟、手臂、手套
    sphere(bm, 0.075, 10, 6, trs((0, 0, 0.14)))
    box(bm, (0.05, 0.02, 0.1), trs((0, 0.07, -0.06)))
    for side in (-1, 1):
        sphere(bm, 0.022, 6, 4, trs((side * 0.105, 0.09 if side > 0 else 0.02, -0.07 if side > 0 else -0.1)))
    paint(bm, s, HULL)
    s = mark(bm)
    strut(bm, (0.09, 0.0, 0.02), (0.105, 0.09, -0.07), 0.016, 5)  # 右臂往前伸（拿刮刀）
    strut(bm, (-0.09, 0.0, 0.02), (-0.105, 0.02, -0.1), 0.016, 5)  # 左臂背在身側
    paint(bm, s, coat)
    s = mark(bm)
    strut(bm, (0.105, 0.09, -0.07), (0.105, 0.2, -0.2), 0.006)  # 刮刀柄
    paint(bm, s, GREY)
    s = mark(bm)  # 金色：領結、刮刀片、滑板底的光、單片眼鏡、帽帶
    for side in (-1, 1):
        xform(bm, plate(bm, [(0, -0.008), (0.035, -0.02), (0.035, 0.02), (0, 0.008)], 0.012), trs((0, 0.082, 0.045), (1.5708, 0, 0)) @ trs(scale=(side, 1, 1)))
    box(bm, (0.085, 0.01, 0.022), trs((0.105, 0.205, -0.207), (0.6, 0, 0)))
    box(bm, (0.1, 0.22, 0.006), trs((0, 0, -0.255)))
    torus(bm, 0.022, 0.005, 8, 3, trs((0.03, 0.073, 0.15)) @ AXIS_Y)
    box(bm, (0.035, 0.01, 0.014), trs((-0.03, 0.07, 0.15)))
    torus(bm, 0.062, 0.006, 10, 3, trs((0, 0, 0.228)))
    paint(bm, s, GOLD, glow=True)
    m.mesh(bm, coat)
    m.finish(LIMITS[m.name])


# ───────────────────────── LedgerFreighter：帳本運輸艦（Laushu），1.4 ─────────────────────────
def ledger_freighter():
    m = Model("LedgerFreighter", merged=True)
    paper = "#E6D9CF"
    bm = bmesh.new()  # 方正的貨艙（像一本厚帳本）
    box(bm, (0.5, 0.86, 0.42), trs((0, -0.1, 0)))
    s = mark(bm)  # 書脊那一面的色帶、頁籤（一排不同顏色的小標籤）
    box(bm, (0.512, 0.86, 0.1), trs((0, -0.1, 0.12)))
    paint(bm, s, "#8A3D2E")
    for i, col in enumerate(("#5B8CFF", "#3F9A8E", "#D99A3A", "#B0607A", "#7A80C8")):
        s = mark(bm)
        box(bm, (0.07, 0.11, 0.03), trs((-0.16 + 0.08 * i, 0.22 - 0.14 * i, 0.222)))
        paint(bm, s, col)
    s = mark(bm)  # 駕駛艙
    loft(bm, [(0.72, 0.05, 0.04, -0.04), (0.64, 0.15, 0.1, -0.03), (0.48, 0.2, 0.15, -0.02), (0.33, 0.21, 0.16, -0.02)], 10, power=3.5)
    paint(bm, s, HULL)
    s = mark(bm)
    loft(bm, [(0.68, 0.07, 0.04, 0.01), (0.6, 0.13, 0.065, 0.04), (0.5, 0.16, 0.07, 0.065), (0.44, 0.15, 0.05, 0.08)], 8, power=2.4)
    paint(bm, s, GLASS)
    s = mark(bm)  # 加強肋、出單口的框、兩側引擎、天線、桁架
    for y in (-0.42, -0.1, 0.22):
        box(bm, (0.53, 0.035, 0.45), trs((0, y, 0)))
    box(bm, (0.36, 0.08, 0.12), trs((0, -0.56, -0.02)))
    for dx in (-0.31, 0.31):
        loft(bm, [(-0.14, 0.05, 0.05, -0.1, dx), (-0.2, 0.08, 0.08, -0.1, dx), (-0.48, 0.08, 0.08, -0.1, dx)], 8)
        nozzle(bm, 0.07, 0.1, (dx, -0.58, -0.1), 8, 1.2, 1)
        box(bm, (0.08, 0.1, 0.04), trs((dx * 0.9, -0.3, -0.1)))
    strut(bm, (0.14, 0.1, 0.21), (0.14, 0.1, 0.4), 0.006)
    strut(bm, (-0.12, 0.26, 0.21), (-0.12, 0.26, 0.3), 0.006)
    dish(bm, 0.07, (-0.12, 0.26, 0.3), (0.5, 0.3, 0), 8)
    paint(bm, s, DARK)
    s = mark(bm)  # 出單口吐出來的一截紙
    xform(bm, plate(bm, [(-0.13, 0), (0.13, 0), (0.13, 0.12), (-0.13, 0.12)], 0.006), trs((0, -0.72, -0.03), (-0.2, 0, 0)))
    paint(bm, s, "#FFFFFF")
    s = mark(bm)  # 發光：出單口的細縫、帳本的橫線、噴口、天線頭、艙內燈
    box(bm, (0.3, 0.02, 0.025), trs((0, -0.605, -0.02)))
    for z in (-0.14, -0.07, 0.0):
        for dx in (-0.253, 0.253):
            box(bm, (0.006, 0.24, 0.014), trs((dx, 0.06, z)))
            box(bm, (0.006, 0.16 + 0.04 * (z < -0.1), 0.014), trs((dx, -0.28, z)))
    for dx in (-0.31, 0.31):
        cyl(bm, 0.02, 0.06, 0.06, 8, trs((dx, -0.55, -0.1)) @ AXIS_Y)
    box(bm, (0.03, 0.03, 0.03), trs((0.14, 0.1, 0.41)))
    for dx in (-0.2, 0.2):
        box(bm, (0.012, 0.05, 0.035), trs((dx, 0.42, -0.0)))
    paint(bm, s, CORAL, glow=True)
    m.mesh(bm, paper)
    m.finish(LIMITS[m.name])


# ───────────────────────── ExhibitBuoy：展覽浮標（Virsody），高 0.7 ─────────────────────────
def exhibit_buoy():
    m = Model("ExhibitBuoy")
    bm = bmesh.new()  # 浮筒
    cyl(bm, 0.03, 0.17, 0.22, 10, trs((0, 0, -0.22)))
    cyl(bm, 0.17, 0.14, 0.1, 10, trs((0, 0, -0.06)))
    s = mark(bm)
    torus(bm, 0.172, 0.018, 12, 4, trs((0, 0, -0.11)))
    cyl(bm, 0.05, 0.05, 0.08, 8, trs((0, 0, 0.03)))
    strut(bm, (0, 0, -0.33), (0, 0, -0.44), 0.006)
    ico(bm, 0.03, 1, trs((0, 0, -0.46), scale=(1, 1, 1.4)))  # 繫留錘
    paint(bm, s, DARK)
    s = mark(bm)  # 三片太陽能花瓣
    for i in range(3):
        xform(bm, plate(bm, [(0.16, -0.05), (0.3, -0.07), (0.33, 0.0), (0.3, 0.07), (0.16, 0.05)], 0.008), spin(i, 3, 0.5) @ trs((0, 0, -0.08), (0, 0.25, 0)))
    paint(bm, s, WING)
    s = mark(bm)
    for i in range(6):  # 浮筒上的一圈展示燈
        box(bm, (0.012, 0.03, 0.02), spin(i, 6) @ trs((0.165, 0, -0.03)))
    paint(bm, s, LIME, glow=True)
    m.mesh(bm, HULL)
    turret = m.pivot("TurretPivot", (0, 0, 0.07))
    bm = bmesh.new()  # 會轉的上半部：鏡頭座＋頂燈桿
    sphere(bm, 0.085, 10, 6, trs((0, 0, 0.13), scale=(1, 1.1, 0.9)))
    s = mark(bm)
    cyl(bm, 0.045, 0.05, 0.05, 8, trs((0, 0.1, 0.13)) @ AXIS_Y)
    box(bm, (0.012, 0.012, 0.11), trs((0, -0.02, 0.25)))
    paint(bm, s, DARK)
    s = mark(bm)
    sphere(bm, 0.036, 8, 5, trs((0, 0.125, 0.13), scale=(1, 0.5, 1)))  # 鏡頭
    sphere(bm, 0.03, 8, 5, trs((0, -0.02, 0.32)))  # 頂燈
    torus(bm, 0.13, 0.007, 16, 3, trs((0, 0, 0.13), (0.5, 0, 0)))  # 投影環（跟著上半部轉）
    paint(bm, s, LIME, glow=True)
    m.mesh(bm, HULL, parent=turret)
    m.finish(LIMITS[m.name])
    a = Anim(clips, m)
    N = 3 * FPS  # turn：上半部轉 360°
    for f in range(0, N + 1, 2):
        t = f / N
        a.key("turn", turret, f, rotation=(0, 0, TAU * t * t * (3 - 2 * t)))


# ───────────────────────── RockMiner：採礦機（小行星帶），0.6 ─────────────────────────
def rock_miner():
    m = Model("RockMiner")
    bm = bmesh.new()
    cyl(bm, 0.13, 0.11, 0.1, 12, trs((0, 0, 0.02)))
    sphere(bm, 0.11, 12, 6, trs((0, 0, 0.07), scale=(1, 1, 0.6)))
    s = mark(bm)
    for i in range(3):  # 三腳爪
        r = spin(i, 3, 0.25)
        box(bm, (0.2, 0.04, 0.035), r @ trs((0.19, 0, 0.02), (0, -0.35, 0)))
        box(bm, (0.035, 0.035, 0.24), r @ trs((0.29, 0, -0.1), (0, -0.25, 0)))
        box(bm, (0.07, 0.06, 0.02), r @ trs((0.32, 0, -0.22)))
        sphere(bm, 0.032, 6, 4, r @ trs((0.28, 0, 0.055)))  # 膝關節
        a0 = r @ Vector((0.12, 0, 0.09))
        a1 = r @ Vector((0.27, 0, -0.06))
        strut(bm, a0, a1, 0.01)  # 液壓桿
    box(bm, (0.14, 0.09, 0.08), trs((0, -0.13, 0.06)))  # 背上的礦斗
    paint(bm, s, DARK)
    s = mark(bm)
    for i in range(3):
        a0 = spin(i, 3, 0.25) @ Vector((0.16, 0, 0.06))
        a1 = spin(i, 3, 0.25) @ Vector((0.24, 0, -0.03))
        strut(bm, a0, a1, 0.006)
    paint(bm, s, HULL)
    s = mark(bm)  # 礦斗裡發光的礦石
    for dx, dz, r_ in ((-0.035, 0.105, 0.028), (0.03, 0.11, 0.024), (0.0, 0.125, 0.02)):
        ico(bm, r_, 1, trs((dx, -0.13, dz)))
    paint(bm, s, CYAN, glow=True)
    s = mark(bm)
    box(bm, (0.1, 0.012, 0.025), trs((0, 0.125, 0.035)))  # 眼
    sphere(bm, 0.022, 6, 4, trs((0, 0, 0.145)))  # 頂燈
    for dx in (-0.07, 0.07):
        box(bm, (0.025, 0.012, 0.025), trs((dx, 0.115, -0.005)))  # 頭燈
    paint(bm, s, AMBER, glow=True)
    m.mesh(bm, "#C7A76A")
    drill = m.pivot("DrillPivot", (0, 0, -0.03))
    bm = bmesh.new()  # 鑽頭（往 −Z）
    cyl(bm, 0.005, 0.075, 0.24, 8, trs((0, 0, -0.15)))
    for i in range(3):
        box(bm, (0.012, 0.09, 0.012), spin(i, 3) @ trs((0.035, 0, -0.1 - 0.035 * i), (0.5, 0, 0.4)))
    s = mark(bm)
    torus(bm, 0.08, 0.012, 8, 3, trs((0, 0, -0.035)))
    paint(bm, s, AMBER, glow=True)
    m.mesh(bm, GREY, parent=drill)
    m.finish(LIMITS[m.name])
    a = Anim(clips, m)
    N = FPS  # drill：1 秒循環，鑽頭轉一圈（三重對稱 → 看起來是三圈）＋機身震
    for f in range(0, N + 1):
        a.key("drill", drill, f, rotation=(0, 0, TAU * f / N))
        a.key("drill", m.rig, f, location=(0.004 * wave(f, N, 6), 0.004 * wave(f, N, 5, 0.3), 0.006 * wave(f, N, 8)),
              rotation=(0.012 * wave(f, N, 4), 0.012 * wave(f, N, 3, 0.2), 0))


# ───────────────────────── DockHand：泊位引導員（訊號站），高 0.8 ─────────────────────────
# 作業機器人：感測頭（面罩＋兩盞頭燈）、反光背心的胸甲、波紋腰、磁力靴的短腿、背包推進器；兩支發光棒的位置與 wave 不變
# （場景的光暈在 (±0.14, 0.42, 0)，見 src/life/scene/residents/locals.ts 的 LOCAL_LAMPS）。
VEST, YELLOW, STEEL, PALE, MINT = "#C4551C", "#D9A032", "#6A7484", "#C9D0D9", "#5CFFB0"


def dock_hand():
    m = Model("DockHand")
    lie = Matrix.Rotation(math.pi / 2, 4, "Y")  # +Z → +X
    fwd = Matrix.Rotation(-math.pi / 2, 4, "X")  # +Z → +Y
    bm = bmesh.new()
    # 軀幹：上寬下窄的胸甲（橘色背心）、深色的腰與骨盆
    with ink(bm, VEST):
        upright = Matrix.Rotation(math.pi / 2, 4, "X")  # 放樣的 +Y → +Z
        xform(bm, loft(bm, [(-0.055, 0.062, 0.05), (-0.045, 0.072, 0.058), (0.05, 0.1, 0.066), (0.095, 0.098, 0.062), (0.112, 0.08, 0.05)], 20, power=4.0), upright)
    with ink(bm, DARK):
        lathe(bm, [(0.05, -0.05), (0.052, -0.058), (0.043, -0.066), (0.05, -0.074), (0.041, -0.082), (0.048, -0.09), (0.04, -0.098), (0.05, -0.108)], 14, Matrix.Identity(4))
        cbox(bm, (0.12, 0.08, 0.05), trs((0, 0, -0.128)), 0.012)
        lathe(bm, [(0.04, 0.105), (0.04, 0.12), (0.031, 0.124), (0.036, 0.132), (0.03, 0.142), (0.034, 0.155)], 12, Matrix.Identity(4), cap=False)  # 頸
    # 反光背心：兩條直的、一條橫的；灰色反光帶中間夾一條微光
    def vest(y_sign):
        for z, w, h, x in ((0.028, 0.02, 0.142, -0.048), (0.028, 0.02, 0.142, 0.048), (-0.02, 0.132, 0.022, 0)):
            k = (z + 0.02) * 0.09
            yield face((x, y_sign * (0.0625 + k), z), (0, y_sign, -0.09), (0, 0, 1)), w, h

    for sgn in (1, -1):
        for f, w, h in vest(sgn):
            with ink(bm, "#D6DCE4"):
                slab(bm, (w, h, 0.005), f, 0.002)
            with ink(bm, MINT, glow=True):
                rect(bm, f @ trs((0, 0, 0.0058)), w * 0.3 if w < h else w * 0.96, h * 0.96 if w < h else h * 0.3)
    label(bm, face((0, 0.0715, 0.07), (0, 1, -0.09), (0, 0, 1)), "06", 0.03, "#F2F5F8")
    with ink(bm, DARK):  # 胸前的狀態盒、肩樑
        cbox(bm, (0.052, 0.02, 0.03), trs((0, 0.076, 0.022)), 0.004)
        cbox(bm, (0.23, 0.042, 0.04), trs((0, -0.006, 0.098)), 0.008)
    with ink(bm, "#FFB547", glow=True):
        for k in range(3):
            slab(bm, (0.008, 0.008, 0.002), face((-0.014 + 0.014 * k, 0.086, 0.026), (0, 1, 0)), 0.001)
    with ink(bm, YELLOW):  # 護肩
        for side in (-1, 1):
            cbox(bm, (0.05, 0.075, 0.014), trs((side * 0.122, 0, 0.128), (0, side * 0.25, 0)), 0.005)
    # 頭：方的感測頭，黃色外殼＋深色面罩（裡面一條光）＋兩側頭燈
    with ink(bm, YELLOW):
        cbox(bm, (0.128, 0.108, 0.078), trs((0, -0.006, 0.204)), 0.016)
        cbox(bm, (0.026, 0.12, 0.012), trs((0, -0.006, 0.245)), 0.004)  # 頂上的加強脊
        cbox(bm, (0.134, 0.03, 0.01), trs((0, 0.052, 0.234), (-0.15, 0, 0)), 0.003)  # 帽簷
    with ink(bm, PALE):
        cbox(bm, (0.092, 0.05, 0.03), trs((0, 0.024, 0.166)), 0.01)  # 下顎
    with ink(bm, GLASS):
        cbox(bm, (0.112, 0.02, 0.044), trs((0, 0.049, 0.203)), 0.008)
    with ink(bm, MINT, glow=True):
        for x in (-0.026, 0.026):  # 兩隻「眼」：短的橫條
            rect(bm, face((x, 0.0597, 0.205), (0, 1, 0)), 0.026, 0.011)
    for side in (-1, 1):
        with ink(bm, DARK):
            soften(bm, lathe(bm, [(0.012, -0.026), (0.017, -0.014), (0.0175, 0.018), (0.013, 0.02), (0.0115, 0.013)], 12, trs((side * 0.079, 0.03, 0.184)) @ fwd))
            lathe(bm, [(0.026, -0.006), (0.026, 0.006), (0.014, 0.01)], 12, trs((side * 0.064, -0.012, 0.194)) @ trs((0, 0, 0), (0, side * math.pi / 2, 0)))
        with ink(bm, WARM, glow=True):
            lathe(bm, [(0.012, 0.014), (0.006, 0.019)], 12, trs((side * 0.079, 0.03, 0.184)) @ fwd)
    with ink(bm, DARK):
        strut(bm, (0.045, -0.04, 0.24), (0.052, -0.05, 0.33), 0.003, 5)
    with ink(bm, "#FFB547", glow=True):
        box(bm, (0.01, 0.01, 0.014), trs((0.052, -0.05, 0.335)))
    # 背包推進器：主箱、兩顆氣瓶、兩具可轉的噴嘴、管線、格柵
    with ink(bm, STEEL):
        cbox(bm, (0.13, 0.05, 0.15), trs((0, -0.096, 0.03)), 0.01)
    grille(bm, face((0, -0.1215, 0.055), (0, -1, 0)), 0.075, 0.06, 5, PALE, t=0.006, frame=0.005)
    hazard(bm, face((0, -0.1215, -0.014), (0, -1, 0)), 0.1, 0.018, 6)
    for side in (-1, 1):
        x = side * 0.092
        with ink(bm, PALE):
            soften(bm, lathe(bm, [(0.004, -0.062), (0.018, -0.052), (0.022, -0.036), (0.022, 0.05), (0.018, 0.066), (0.008, 0.074)], 12, trs((x, -0.105, 0.045))))
        with ink(bm, DARK):
            for z in (0.012, 0.075):
                soften(bm, torus(bm, 0.0225, 0.0035, 12, 4, trs((x, -0.105, z))))
            pipe(bm, [(x, -0.105, 0.115), (x, -0.105, 0.128), (side * 0.06, -0.1, 0.128), (side * 0.045, -0.1, 0.1)], 0.0045, 5)
            strut(bm, (side * 0.05, -0.1, -0.03), (side * 0.085, -0.115, -0.062), 0.012, 6)
            soften(bm, lathe(bm, [(0.012, 0.03), (0.018, 0.012), (0.025, -0.024), (0.021, -0.024), (0.01, 0.0)], 12, trs((side * 0.09, -0.118, -0.068), (-0.25, side * -0.2, 0))))
        with ink(bm, CYAN, glow=True):
            lathe(bm, [(0.018, -0.016), (0.005, -0.034)], 10, trs((side * 0.09, -0.118, -0.068), (-0.25, side * -0.2, 0)))
    # 短腿：髖、大腿、膝、小腿、磁力靴（微微往後彎，漂浮的姿勢）
    for side in (-1, 1):
        x = side * 0.044
        hip, knee, ankle = Vector((x, 0, -0.142)), Vector((x * 1.15, 0.022, -0.208)), Vector((x * 1.2, -0.012, -0.272))
        with ink(bm, DARK):
            for c, r in ((hip, 0.019), (knee, 0.0145), (ankle, 0.0105)):
                soften(bm, lathe(bm, [(0.004, -0.022), (r, -0.021), (r, 0.021), (0.004, 0.022)], 12, trs(c) @ lie))
            strut(bm, hip, knee, 0.012, 6)
            strut(bm, knee, ankle, 0.011, 6)
        with ink(bm, PALE):
            cbox(bm, (0.038, 0.032, 0.052), trs((hip + knee) / 2 + Vector((0, 0.005, 0)), (0.32, 0, 0)), 0.005)
            cbox(bm, (0.036, 0.036, 0.056), trs((knee + ankle) / 2 + Vector((0, 0.003, 0)), (-0.48, 0, 0)), 0.005)
        with ink(bm, STEEL):
            strut(bm, hip + Vector((side * 0.018, -0.02, -0.012)), knee + Vector((side * 0.018, -0.022, 0.012)), 0.0045, 5)
        with ink(bm, YELLOW):
            cbox(bm, (0.044, 0.078, 0.02), trs(ankle + Vector((0, 0.014, -0.018)), (-0.2, 0, 0)), 0.007)
        with ink(bm, DARK):
            cbox(bm, (0.048, 0.084, 0.008), trs(ankle + Vector((0, 0.017, -0.031)), (-0.2, 0, 0)), 0.003)
    with ink(bm, WARM, glow=True):  # 骨盆下的懸浮環（小）
        lathe(bm, [(0.024, -0.153), (0.016, -0.158)], 12, Matrix.Identity(4))
    m.mesh(bm, DARK)
    arms = {}
    for tag, side in (("L", -1), ("R", 1)):
        arms[tag] = m.pivot(f"Arm{tag}Pivot", (side * 0.14, 0, 0.1))
        bm = bmesh.new()
        sh, el, wr = Vector((side * 0.14, 0, 0.1)), Vector((side * 0.178, 0.018, 0.158)), Vector((side * 0.142, 0.004, 0.216))
        with ink(bm, DARK):  # 肩、肘、腕
            sphere(bm, 0.024, 12, 8, trs(sh))
            for c, r in ((el, 0.0145), (wr, 0.0105)):
                lathe(bm, [(0.004, -0.021), (r * 0.75, -0.021), (r, -0.017), (r, 0.017), (r * 0.75, 0.021), (0.004, 0.021)], 12, trs(c) @ fwd)
            strut(bm, sh, el, 0.012, 6)
            strut(bm, el, wr, 0.011, 6)
        with ink(bm, PALE):  # 前臂的護甲
            d = (wr - el).normalized()
            cbox(bm, (0.03, 0.03, 0.05), face(el.lerp(wr, 0.52), d, (0, 1, 0)), 0.0045)
        with ink(bm, VEST):
            d = (el - sh).normalized()
            cbox(bm, (0.032, 0.034, 0.042), face(sh.lerp(el, 0.52), d, (0, 1, 0)), 0.0045)
        with ink(bm, STEEL):  # 油壓桿、夾爪
            strut(bm, sh + Vector((side * 0.012, -0.02, 0.014)), el + Vector((side * 0.012, -0.018, 0.004)), 0.004, 5)
            for k in range(3):
                a_ = TAU * k / 3
                soften(bm, box(bm, (0.009, 0.007, 0.036), trs((side * 0.14 + 0.0205 * math.cos(a_), 0.0205 * math.sin(a_), 0.239), (0, 0, a_))))
        with ink(bm, DARK):  # 發光棒的握把
            lathe(bm, [(0.012, 0.205), (0.016, 0.212), (0.016, 0.252), (0.021, 0.256), (0.021, 0.266), (0.016, 0.268)], 12, trs((side * 0.14, 0, 0)))
        with ink(bm, MINT, glow=True):
            lathe(bm, [(0.0145, 0.266), (0.0155, 0.3), (0.0145, 0.45), (0.01, 0.468), (0.003, 0.474)], 12, trs((side * 0.14, 0, 0)))
        with ink(bm, PALE):  # 棒身的箍
            for z in (0.33, 0.395):
                soften(bm, torus(bm, 0.0158, 0.002, 12, 4, trs((side * 0.14, 0, z))))
        m.mesh(bm, DARK, parent=arms[tag])
    m.finish(LIMITS[m.name])
    a = Anim(clips, m)
    N = 38  # wave：1.6 秒循環，兩支發光棒一起往內收、往外揮（往內最多 0.22：再多手會穿過頭、兩支棒子互相穿過）
    for f in range(0, N + 1):
        w = wave(f, N, 1)
        a.key("wave", arms["R"], f, rotation=(0.12 * wave(f, N, 2), 0.33 - 0.55 * w, 0))
        a.key("wave", arms["L"], f, rotation=(0.12 * wave(f, N, 2), -0.33 + 0.55 * w, 0))
        a.key("wave", m.rig, f, rotation=(0, 0.04 * w, 0))


survey_drone()
sync_shuttle()
lantern_ferry()
ring_butler()
ledger_freighter()
exhibit_buoy()
rock_miner()
dock_hand()
export(clips, "locals")
