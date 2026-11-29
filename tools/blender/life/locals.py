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
from kit import (mark, AXIS_X, AXIS_Y, CYAN, DARK, FPS, GREY, HULL, TAU, WING, Anim, Model, begin, box, capsule, cyl,  # noqa: E402
                 export, loft, paint, plate, sphere, torus, trs, wave, xform)
from mathutils import Matrix  # noqa: E402

clips = begin()
AMBER, GOLD, CORAL, LIME, MAGENTA, BLUE = "#FFB547", "#E8C98A", "#FF8A7A", "#B6F35A", "#FF4FD8", "#5B8CFF"


def spin(i, n, off=0.0):
    return Matrix.Rotation(TAU * (i + off) / n, 4, "Z")


# ───────────────────────── SurveyDrone：測繪無人機（CADASU Pro），0.5 ─────────────────────────
def survey_drone():
    m = Model("SurveyDrone")
    bm = bmesh.new()
    loft(bm, [(0.11, 0.03, 0.025), (0.07, 0.075, 0.045), (-0.07, 0.075, 0.045), (-0.11, 0.04, 0.03)], 8, power=3.0)
    s = mark(bm)
    for i in range(4):  # 四支機臂＋環形涵道
        r = spin(i, 4, 0.5)
        box(bm, (0.12, 0.022, 0.014), r @ trs((0.11, 0, 0.0)))
        torus(bm, 0.07, 0.014, 8, 4, r @ trs((0.2, 0, 0.0)))
    paint(bm, s, DARK)
    s = mark(bm)
    for i in range(4):  # 旋翼（發光的圓盤）
        cyl(bm, 0.052, 0.052, 0.006, 6, spin(i, 4, 0.5) @ trs((0.2, 0, 0.0)))
    box(bm, (0.05, 0.012, 0.012), trs((0, 0.105, 0.012)))
    paint(bm, s, CYAN, glow=True)
    m.mesh(bm, HULL)
    gimbal = m.pivot("GimbalPivot", (0, 0.02, -0.05))
    bm = bmesh.new()
    box(bm, (0.075, 0.02, 0.05), trs((0, 0.02, -0.065)))
    box(bm, (0.055, 0.075, 0.05), trs((0, 0.03, -0.1)))
    m.mesh(bm, DARK, parent=gimbal, smooth=False)
    lens = m.pivot("LensPivot", (0, 0.07, -0.1), parent=gimbal)
    bm = bmesh.new()
    sphere(bm, 0.022, 6, 4, trs((0, 0.07, -0.1), scale=(1, 0.6, 1)))
    m.mesh(bm, AMBER, parent=lens, glow=True)
    m.finish(600)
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
    capsule(bm, 0.105, 0.6, 10, rings=3)
    s = mark(bm)
    box(bm, (0.15, 0.1, 0.03), trs((0, 0.12, 0.085)))  # 舷窗帶
    for i in range(3):  # 尾翼
        xform(bm, plate(bm, [(-0.12, 0.1), (-0.27, 0.19), (-0.3, 0.19), (-0.26, 0.1)], 0.012, axis="x"), Matrix.Rotation(TAU * i / 3, 4, "Y"))
    paint(bm, s, DARK)
    s = mark(bm)
    for y in (-0.2, 0.2):  # 兩端的發光環
        torus(bm, 0.112, 0.016, 12, 4, trs((0, y, 0)) @ AXIS_Y)
    paint(bm, s, BLUE, glow=True)
    m.mesh(bm, HULL)
    m.finish(500)


# ───────────────────────── LanternFerry：燈籠接駁艇（全社區），0.6 ─────────────────────────
def lantern_ferry():
    m = Model("LanternFerry", merged=True)
    bm = bmesh.new()  # 平底船身
    loft(bm, [(0.3, 0.02, 0.025, 0.02), (0.17, 0.12, 0.05, 0.0), (-0.18, 0.14, 0.05, 0.0), (-0.3, 0.1, 0.04, 0.01)], 8, power=4.0)
    m.mesh(bm, "#C98A4B")
    bm = bmesh.new()  # 船舷、四根柱子的棚、船尾燈桿
    box(bm, (0.24, 0.34, 0.012), trs((0, -0.01, 0.052)))
    for dx in (-0.09, 0.09):
        for dy in (-0.1, 0.08):
            box(bm, (0.014, 0.014, 0.11), trs((dx, dy, 0.105)))
    box(bm, (0.014, 0.014, 0.2), trs((0, -0.27, 0.14)))
    box(bm, (0.014, 0.07, 0.014), trs((0, -0.3, 0.235)))
    m.mesh(bm, "#3A2A1E", smooth=False)
    bm = bmesh.new()  # 棚頂
    xform(bm, plate(bm, [(-0.13, -0.14), (0.13, -0.14), (0.11, 0.12), (-0.11, 0.12)], 0.016), trs((0, 0, 0.165)))
    m.mesh(bm, "#F2E3CF", smooth=False)
    bm = bmesh.new()  # 燈籠（暖色）＋船頭小燈
    sphere(bm, 0.05, 8, 6, trs((0, -0.33, 0.17), scale=(1, 1, 1.2)))
    box(bm, (0.03, 0.02, 0.02), trs((0, 0.27, 0.05)))
    m.mesh(bm, AMBER, glow=True)
    bm = bmesh.new()
    cyl(bm, 0.03, 0.03, 0.012, 6, trs((0, -0.33, 0.235)))
    cyl(bm, 0.03, 0.03, 0.012, 6, trs((0, -0.33, 0.105)))
    m.mesh(bm, "#3A2A1E")
    m.finish(500)


# ───────────────────────── RingButler：環帶管家（上流物業），高 0.5 ─────────────────────────
def ring_butler():
    m = Model("RingButler", merged=True)
    bm = bmesh.new()  # 滑板
    loft(bm, [(0.17, 0.05, 0.012, -0.235), (0.12, 0.085, 0.016, -0.235), (-0.12, 0.085, 0.016, -0.235), (-0.17, 0.05, 0.012, -0.235)], 8, power=3.0)
    m.mesh(bm, DARK)
    bm = bmesh.new()  # 身體（燕尾服的深色）＋頭
    sphere(bm, 0.1, 10, 6, trs((0, 0, -0.08), scale=(0.85, 0.75, 1.35)))
    m.mesh(bm, "#2A2F45")
    bm = bmesh.new()
    sphere(bm, 0.075, 8, 5, trs((0, 0, 0.14)))
    box(bm, (0.05, 0.02, 0.1), trs((0, 0.07, -0.06)))  # 襯衫前襟
    box(bm, (0.035, 0.035, 0.16), trs((0.105, 0.03, -0.03), (0.5, 0, 0)))  # 手臂
    box(bm, (0.012, 0.012, 0.2), trs((0.105, 0.14, -0.12), (1.1, 0, 0)))  # 刮刀柄
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 金色：領結、刮刀、滑板底的光
    box(bm, (0.06, 0.012, 0.025), trs((0, 0.08, 0.04)))
    box(bm, (0.13, 0.012, 0.03), trs((0.105, 0.225, -0.165), (0.5, 0, 0)))
    box(bm, (0.1, 0.2, 0.008), trs((0, 0, -0.255)))
    box(bm, (0.085, 0.012, 0.022), trs((0, 0.068, 0.15)))  # 眼罩
    m.mesh(bm, GOLD, glow=True, smooth=False)
    m.finish(500)


# ───────────────────────── LedgerFreighter：帳本運輸艦（Laushu），1.4 ─────────────────────────
def ledger_freighter():
    m = Model("LedgerFreighter", merged=True)
    bm = bmesh.new()  # 方正的貨艙
    box(bm, (0.5, 0.86, 0.42), trs((0, -0.1, 0)))
    m.mesh(bm, "#E6D9CF", smooth=False)
    bm = bmesh.new()  # 駕駛艙
    loft(bm, [(0.7, 0.06, 0.05, -0.04), (0.6, 0.17, 0.12, -0.03), (0.4, 0.2, 0.15, -0.02), (0.3, 0.2, 0.15, -0.02)], 8, power=3.5)
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 加強肋、擋風玻璃、出單口的框、兩側引擎
    for y in (-0.42, -0.1, 0.22):
        box(bm, (0.53, 0.035, 0.45), trs((0, y, 0)))
    box(bm, (0.26, 0.08, 0.05), trs((0, 0.56, 0.06), (-0.5, 0, 0)))
    box(bm, (0.36, 0.08, 0.12), trs((0, -0.56, -0.02)))
    for dx in (-0.31, 0.31):
        cyl(bm, 0.07, 0.085, 0.36, 8, trs((dx, -0.36, -0.1)) @ AXIS_Y)
    box(bm, (0.012, 0.012, 0.18), trs((0.14, 0.1, 0.3)))
    m.mesh(bm, DARK, smooth=False)
    bm = bmesh.new()  # 發光：出單口的細縫、帳本的橫線、噴口、天線頭
    box(bm, (0.3, 0.02, 0.025), trs((0, -0.605, -0.02)))
    for z in (-0.1, 0.0, 0.1):
        for dx in (-0.253, 0.253):
            box(bm, (0.006, 0.24, 0.014), trs((dx, 0.06, z)))
            box(bm, (0.006, 0.24, 0.014), trs((dx, -0.26, z)))
    for dx in (-0.31, 0.31):
        cyl(bm, 0.02, 0.07, 0.06, 6, trs((dx, -0.56, -0.1)) @ AXIS_Y)
    box(bm, (0.03, 0.03, 0.03), trs((0.14, 0.1, 0.4)))
    m.mesh(bm, CORAL, glow=True, smooth=False)
    m.finish(900)


# ───────────────────────── ExhibitBuoy：展覽浮標（Virsody），高 0.7 ─────────────────────────
def exhibit_buoy():
    m = Model("ExhibitBuoy")
    bm = bmesh.new()  # 浮筒
    cyl(bm, 0.03, 0.17, 0.22, 10, trs((0, 0, -0.22)))
    cyl(bm, 0.17, 0.14, 0.1, 10, trs((0, 0, -0.06)))
    s = mark(bm)
    torus(bm, 0.172, 0.018, 10, 4, trs((0, 0, -0.11)))
    cyl(bm, 0.05, 0.05, 0.08, 6, trs((0, 0, 0.03)))
    paint(bm, s, DARK)
    m.mesh(bm, HULL)
    turret = m.pivot("TurretPivot", (0, 0, 0.07))
    bm = bmesh.new()  # 會轉的上半部：鏡頭座＋頂燈桿
    sphere(bm, 0.085, 8, 5, trs((0, 0, 0.13), scale=(1, 1.1, 0.9)))
    s = mark(bm)
    cyl(bm, 0.045, 0.05, 0.05, 8, trs((0, 0.1, 0.13)) @ AXIS_Y)
    box(bm, (0.012, 0.012, 0.11), trs((0, -0.02, 0.25)))
    paint(bm, s, DARK)
    s = mark(bm)
    sphere(bm, 0.036, 6, 4, trs((0, 0.125, 0.13), scale=(1, 0.5, 1)))  # 鏡頭
    sphere(bm, 0.03, 6, 4, trs((0, -0.02, 0.32)))  # 頂燈
    paint(bm, s, LIME, glow=True)
    m.mesh(bm, HULL, parent=turret)
    m.finish(400)
    a = Anim(clips, m)
    N = 3 * FPS  # turn：上半部轉 360°
    for f in range(0, N + 1, 2):
        t = f / N
        a.key("turn", turret, f, rotation=(0, 0, TAU * t * t * (3 - 2 * t)))


# ───────────────────────── RockMiner：採礦機（小行星帶），0.6 ─────────────────────────
def rock_miner():
    m = Model("RockMiner")
    bm = bmesh.new()
    cyl(bm, 0.13, 0.11, 0.1, 8, trs((0, 0, 0.02)))
    sphere(bm, 0.11, 8, 4, trs((0, 0, 0.07), scale=(1, 1, 0.6)))
    s = mark(bm)
    for i in range(3):  # 三腳爪
        r = spin(i, 3, 0.25)
        box(bm, (0.2, 0.04, 0.035), r @ trs((0.19, 0, 0.02), (0, -0.35, 0)))
        box(bm, (0.035, 0.035, 0.24), r @ trs((0.29, 0, -0.1), (0, -0.25, 0)))
        box(bm, (0.07, 0.06, 0.02), r @ trs((0.32, 0, -0.22)))
    paint(bm, s, DARK)
    s = mark(bm)
    box(bm, (0.1, 0.012, 0.025), trs((0, 0.125, 0.035)))  # 眼
    sphere(bm, 0.022, 6, 4, trs((0, 0, 0.145)))  # 頂燈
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
    m.mesh(bm, GREY, parent=drill, smooth=False)
    m.finish(500)
    a = Anim(clips, m)
    N = FPS  # drill：1 秒循環，鑽頭轉一圈（三重對稱 → 看起來是三圈）＋機身震
    for f in range(0, N + 1):
        a.key("drill", drill, f, rotation=(0, 0, TAU * f / N))
        a.key("drill", m.rig, f, location=(0.004 * wave(f, N, 6), 0.004 * wave(f, N, 5, 0.3), 0.006 * wave(f, N, 8)),
              rotation=(0.012 * wave(f, N, 4), 0.012 * wave(f, N, 3, 0.2), 0))


# ───────────────────────── DockHand：泊位引導員（訊號站），高 0.6 ─────────────────────────
def dock_hand():
    m = Model("DockHand")
    bm = bmesh.new()
    sphere(bm, 0.11, 10, 6, trs((0, 0, -0.02), scale=(0.95, 0.85, 1.3)))
    s = mark(bm)
    sphere(bm, 0.08, 8, 5, trs((0, 0, 0.21)))
    paint(bm, s, HULL)
    s = mark(bm)
    cyl(bm, 0.03, 0.09, 0.1, 8, trs((0, 0, -0.2)))  # 懸浮底座
    box(bm, (0.26, 0.05, 0.05), trs((0, 0, 0.1)))  # 肩
    paint(bm, s, DARK)
    s = mark(bm)
    box(bm, (0.1, 0.012, 0.03), trs((0, 0.072, 0.22)))  # 眼罩
    torus(bm, 0.07, 0.012, 8, 3, trs((0, 0, -0.27)))  # 底座的光環
    box(bm, (0.012, 0.012, 0.12), trs((0, 0.095, 0.0)))  # 反光背心的直條
    paint(bm, s, "#5CFFB0", glow=True)
    m.mesh(bm, "#FF8A3D")
    arms = {}
    for tag, side in (("L", -1), ("R", 1)):
        arms[tag] = m.pivot(f"Arm{tag}Pivot", (side * 0.14, 0, 0.1))
        bm = bmesh.new()
        box(bm, (0.035, 0.035, 0.14), trs((side * 0.14, 0, 0.17)))
        s = mark(bm)
        cyl(bm, 0.014, 0.018, 0.22, 6, trs((side * 0.14, 0, 0.35)))  # 發光棒
        paint(bm, s, "#5CFFB0", glow=True)
        m.mesh(bm, HULL, parent=arms[tag])
    m.finish(500)
    a = Anim(clips, m)
    N = 38  # wave：1.6 秒循環，兩支發光棒在頭上交叉揮
    for f in range(0, N + 1):
        w = wave(f, N, 1)
        a.key("wave", arms["R"], f, rotation=(0.12 * wave(f, N, 2), 0.15 - 0.75 * w, 0))
        a.key("wave", arms["L"], f, rotation=(0.12 * wave(f, N, 2), -0.15 + 0.75 * w, 0))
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
