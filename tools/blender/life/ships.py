"""背景太空船 pack（LIFE.md §3.2）：Hauler／Scout／Tender／Ark ＋各自的 _LOD1，另外放 PadTug。

    blender -b -P tools/blender/life/ships.py -- <輸出資料夾>      → ships.raw.glb

機頭朝 Blender +Y（＝glTF −Z）。clip 名稱＝<Node>.<clip>，跟 src/life/catalog.ts 的 RESIDENTS[].model.clips 一字不差。
"""
import math
import os
import random
import sys

import bmesh

sys.path.insert(0, os.path.dirname(__file__))
from kit import (mark, AXIS_X, AXIS_Y, CYAN, DARK, FPS, GREY, HULL, TAU, WING, Anim, Model, begin, box, cyl, export,  # noqa: E402
                 loft, plate, pulse2, sphere, torus, trs, wave)
from mathutils import Matrix  # noqa: E402

clips = begin()


def name(base, lod):
    return base + ("_LOD1" if lod else "")


def flash_clip(anim, lamp, peak=2.4):
    """<Node>.flash：頭燈兩閃，1 秒。燈是發光件，clip 只能動變換，所以用放大表示「亮」。"""
    for f in range(0, FPS + 1):
        k = 1 + (peak - 1) * pulse2(f, 5, 14, 4)
        anim.key("flash", lamp, f, scale=(k, k, k))


# ───────────────────────── Hauler：貨船，長 3.2 ─────────────────────────
def hauler(lod=False):
    m = Model(name("Hauler", lod), merged=lod)
    n = 6 if lod else 14
    bm = bmesh.new()  # 駕駛艙
    loft(bm, [(1.6, 0.06, 0.05, 0.02), (1.48, 0.2, 0.15, 0.02), (1.22, 0.27, 0.21, 0.03), (0.98, 0.27, 0.21, 0.03), (0.9, 0.16, 0.14, 0.02)], n, power=3.0)
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 龍骨＋擋風玻璃＋引擎座
    box(bm, (0.14, 2.3, 0.1), trs((0, -0.2, -0.02)))
    box(bm, (0.5, 0.36, 0.4), trs((0, -1.3, 0)))
    if not lod:
        box(bm, (0.42, 0.2, 0.05), trs((0, 1.36, 0.17), (-0.42, 0, 0)))
        for y in (0.82, 0.27, -0.28, -0.83):
            box(bm, (0.56, 0.04, 0.06), trs((0, y - 0.275, -0.02)))
    m.mesh(bm, DARK, smooth=False)
    bm = bmesh.new()  # 大噴口外殼
    cyl(bm, 0.2, 0.3, 0.3, 6 if lod else 16, trs((0, -1.5, 0)) @ AXIS_Y, caps=False)
    m.mesh(bm, GREY)

    crates = []
    for i, (y, color) in enumerate(zip((0.82, 0.27, -0.28, -0.83), ("#5A70A8", "#B0607A", "#3F9A8E", "#7A80C8"))):
        p = m.pivot(f"Crate{i + 1}Pivot", (0, y - 0.275, 0.03))
        crates.append(p)
        bm = bmesh.new()
        box(bm, (0.5, 0.48, 0.42), trs((0, y - 0.275, 0.03)))
        if not lod:
            for dx in (-0.253, 0.253):  # 側面的加強肋
                for dy in (-0.14, 0.0, 0.14):
                    box(bm, (0.012, 0.03, 0.38), trs((dx, y - 0.275 + dy, 0.03)))
        m.mesh(bm, color, parent=p, smooth=False)

    engine = m.pivot("EnginePivot", (0, -1.4, 0))
    bm = bmesh.new()
    cyl(bm, 0.05, 0.22, 0.24, 6 if lod else 14, trs((0, -1.52, 0)) @ AXIS_Y)
    if not lod:  # 尾燈
        for dx in (-0.2, 0.2):
            box(bm, (0.05, 0.03, 0.05), trs((dx, -1.49, 0.16)))
    m.mesh(bm, CYAN, glow=True, parent=engine)
    lamp = m.pivot("LampPivot", (0, 1.5, 0.0))
    bm = bmesh.new()
    for dx in (-0.13, 0.13):
        if lod:
            box(bm, (0.06, 0.05, 0.05), trs((dx, 1.5, -0.02)))
        else:
            sphere(bm, 0.035, 8, 6, trs((dx, 1.5, -0.02)))
    m.mesh(bm, "#FFF1CF", glow=True, parent=lamp)
    m.finish(360 if lod else 1800)
    if lod:
        return
    a = Anim(clips, m)
    N = 4 * FPS
    for f in range(0, N + 1, 2):
        for i, c in enumerate(crates):
            a.key("cruise", c, f, rotation=(0, 0.035 * wave(f, N, 1, i * 0.21), 0.012 * wave(f, N, 2, i * 0.13)))
        k = 1 + 0.14 * wave(f, N, 2)
        a.key("cruise", engine, f, scale=(k, 1 + 0.3 * wave(f, N, 2), k))
    flash_clip(a, lamp)
    a.commit()


# ───────────────────────── Scout：偵察機，長 1.1 ─────────────────────────
def scout(lod=False):
    m = Model(name("Scout", lod), merged=lod)
    n = 6 if lod else 14
    bm = bmesh.new()
    loft(bm, [(0.55, 0.012, 0.012), (0.36, 0.065, 0.05), (0.08, 0.125, 0.08, 0.01), (-0.28, 0.15, 0.09, 0.01), (-0.44, 0.115, 0.07)], n, power=2.5)
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 座艙罩＋垂直尾翼
    if not lod:
        loft(bm, [(0.3, 0.02, 0.01, 0.055), (0.16, 0.055, 0.04, 0.075), (-0.02, 0.06, 0.045, 0.085), (-0.16, 0.03, 0.02, 0.085)], 8)
    plate(bm, [(-0.2, 0.07), (-0.42, 0.07), (-0.52, 0.27), (-0.44, 0.27)], 0.016, axis="x")
    m.mesh(bm, DARK, smooth=False)
    pivots = {}
    for tag, side in (("L", -1), ("R", 1)):  # 後掠翼
        p = m.pivot(f"Wing{tag}Pivot", (side * 0.1, -0.15, 0.0))
        pivots[tag] = p
        bm = bmesh.new()
        pts = [(side * 0.1, 0.08), (side * 0.5, -0.38), (side * 0.5, -0.5), (side * 0.1, -0.36)]
        plate(bm, pts if side > 0 else list(reversed(pts)), 0.02)
        if not lod:
            box(bm, (0.02, 0.2, 0.05), trs((side * 0.5, -0.43, 0.0)))  # 翼尖小翼
        m.mesh(bm, WING, parent=p, smooth=False)
    bm = bmesh.new()  # 雙噴口
    for dx in (-0.07, 0.07):
        cyl(bm, 0.04, 0.052, 0.1, 6 if lod else 12, trs((dx, -0.47, 0.0)) @ AXIS_Y, caps=False)
    m.mesh(bm, GREY)
    engine = m.pivot("EnginePivot", (0, -0.44, 0))
    bm = bmesh.new()
    for dx in (-0.07, 0.07):
        cyl(bm, 0.012, 0.038, 0.08, 5 if lod else 10, trs((dx, -0.48, 0.0)) @ AXIS_Y)
    m.mesh(bm, CYAN, glow=True, parent=engine)
    lamp = m.pivot("LampPivot", (0, 0.4, 0.06))
    bm = bmesh.new()
    if lod:
        box(bm, (0.05, 0.05, 0.04), trs((0, 0.4, 0.06)))
    else:
        sphere(bm, 0.032, 10, 6, trs((0, 0.4, 0.06)))
    m.mesh(bm, CYAN, glow=True, parent=lamp)
    m.finish(240 if lod else 1200)
    if lod:
        return
    a = Anim(clips, m)
    N = FPS

    def pose(clip, f, roll=0.0, pitch=0.0, flex=0.0, jet=1.0):
        a.key(clip, m.rig, f, rotation=(pitch, roll, 0))
        a.key(clip, pivots["R"], f, rotation=(0, flex, 0))
        a.key(clip, pivots["L"], f, rotation=(0, -flex, 0))
        a.key(clip, engine, f, scale=(1, jet, 1))

    for f in range(0, N + 1):
        pose("cruise", f, roll=0.05 * wave(f, N, 1), pitch=0.015 * wave(f, N, 2), flex=0.04 * wave(f, N, 2, 0.2), jet=1.5 + 0.25 * wave(f, N, 4))
    R = 19  # 0.8 秒桶滾（ease-in-out）
    for f in range(0, R + 1):
        t = f / R
        e = t * t * (3 - 2 * t)
        pose("roll", f, roll=TAU * e, flex=-0.12 * math.sin(math.pi * t), jet=1.5 + 1.2 * math.sin(math.pi * t))
    flash_clip(a, lamp)
    a.commit()


# ───────────────────────── Tender：補給艦，長 1.8 ─────────────────────────
def tender(lod=False):
    m = Model(name("Tender", lod), merged=lod)
    bm = bmesh.new()  # 球形油罐
    sphere(bm, 0.55, 8 if lod else 20, 5 if lod else 12, trs((0, -0.15, 0)))
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 駕駛艙
    loft(bm, [(0.9, 0.05, 0.04), (0.78, 0.17, 0.13), (0.5, 0.22, 0.17), (0.3, 0.2, 0.16)], 6 if lod else 12, power=3.0)
    m.mesh(bm, GREY)
    bm = bmesh.new()  # 油罐腰帶、後段、四個小噴口、加油臂外管
    if not lod:
        torus(bm, 0.555, 0.03, 24, 6, trs((0, -0.15, 0)) @ AXIS_Y)
        box(bm, (0.3, 0.12, 0.05), trs((0, 0.72, 0.13), (-0.45, 0, 0)))
    cyl(bm, 0.3, 0.22, 0.26, 5 if lod else 12, trs((0, -0.72, 0)) @ AXIS_Y)
    for i in range(4):
        a_ = TAU * (i + 0.5) / 4
        cyl(bm, 0.05, 0.065, 0.12, 4 if lod else 8, trs((0.19 * math.cos(a_), -0.86, 0.19 * math.sin(a_))) @ AXIS_Y, caps=False)
    cyl(bm, 0.045, 0.045, 0.56, 4 if lod else 8, trs((0.5, 0.2, 0.2)) @ AXIS_Y)
    box(bm, (0.2, 0.1, 0.08), trs((0.42, 0.0, 0.17)))
    m.mesh(bm, DARK)
    arm = m.pivot("ArmSlide", (0.5, 0.2, 0.2))  # 加油臂內管（clip 沿 +Y 伸縮）
    bm = bmesh.new()
    cyl(bm, 0.028, 0.028, 0.5, 4 if lod else 8, trs((0.5, 0.42, 0.2)) @ AXIS_Y)
    if not lod:
        cyl(bm, 0.05, 0.035, 0.06, 8, trs((0.5, 0.68, 0.2)) @ AXIS_Y)
    m.mesh(bm, GREY, parent=arm)
    bm = bmesh.new()
    if lod:
        box(bm, (0.05, 0.04, 0.05), trs((0.5, 0.72, 0.2)))
    else:
        sphere(bm, 0.03, 8, 5, trs((0.5, 0.72, 0.2)))
    m.mesh(bm, "#FFB547", glow=True, parent=arm)
    engine = m.pivot("EnginePivot", (0, -0.86, 0))
    bm = bmesh.new()
    for i in range(4):
        a_ = TAU * (i + 0.5) / 4
        cyl(bm, 0.012, 0.05, 0.08, 4 if lod else 8, trs((0.19 * math.cos(a_), -0.9, 0.19 * math.sin(a_))) @ AXIS_Y)
    m.mesh(bm, CYAN, glow=True, parent=engine)
    lamp = m.pivot("LampPivot", (0, 0.86, 0.02))
    bm = bmesh.new()
    if lod:
        box(bm, (0.08, 0.05, 0.05), trs((0, 0.86, 0.0)))
    else:
        for dx in (-0.07, 0.07):
            sphere(bm, 0.03, 8, 5, trs((dx, 0.84, 0.0)))
    m.mesh(bm, "#FFF1CF", glow=True, parent=lamp)
    m.finish(280 if lod else 1400)
    if lod:
        return
    a = Anim(clips, m)
    N = 6 * FPS
    for f in range(0, N + 1, 2):
        ext = 0.13 + 0.13 * wave(f, N, 1, -0.25)
        a.key("cruise", arm, f, location=(0.5, 0.2 + ext, 0.2))
        a.key("cruise", m.rig, f, rotation=(0.012 * wave(f, N, 2), 0.02 * wave(f, N, 1), 0))
        a.key("cruise", engine, f, scale=(1, 1 + 0.25 * wave(f, N, 3), 1))
    flash_clip(a, lamp)
    a.commit()


# ───────────────────────── Ark：殖民船，長 14（只在遠景） ─────────────────────────
def ark(lod=False):
    m = Model(name("Ark", lod), merged=lod)
    rnd = random.Random(7)
    n = 8 if lod else 20
    bm = bmesh.new()  # 主船體
    loft(bm, [(7.0, 0.25, 0.25), (6.5, 0.7, 0.7), (5.4, 0.95, 0.95), (-4.6, 0.95, 0.95), (-5.6, 0.7, 0.7), (-6.2, 0.75, 0.75)], n)
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 引擎鐘、環的輪轂、船腹的貨艙
    cyl(bm, 0.5, 1.15, 0.9, n, trs((0, -6.6, 0)) @ AXIS_Y, caps=False)
    if not lod:
        cyl(bm, 1.12, 1.12, 0.9, n, trs((0, 1.2, 0)) @ AXIS_Y)
        for y in (-2.2, -3.4):
            for i in range(4):
                a_ = TAU * i / 4
                box(bm, (0.7, 0.9, 0.5), trs((1.05 * math.cos(a_), y, 1.05 * math.sin(a_)), (0, -a_ + 1.5708, 0)))
        cyl(bm, 0.5, 0.75, 0.5, 12, trs((0, 6.3, 0.55)) @ AXIS_Y)
    m.mesh(bm, DARK)
    ring = m.pivot("RingPivot", (0, 1.2, 0))  # 居住環（clip 繞 Y 轉；六重對稱，轉 60° 就接得起來）
    bm = bmesh.new()
    torus(bm, 2.7, 0.34, 14 if lod else 36, 4 if lod else 8, trs((0, 1.2, 0)) @ AXIS_Y)
    m.mesh(bm, GREY, parent=ring)
    bm = bmesh.new()
    for i in range(6):
        a_ = TAU * i / 6
        box(bm, (0.16, 0.2, 1.55), trs((0, 1.2, 0)) @ Matrix.Rotation(a_, 4, "Y") @ trs((0, 0, 1.75)))
    m.mesh(bm, DARK, parent=ring, smooth=False)
    bm = bmesh.new()  # 環外緣的窗：一個 60° 扇區的樣式重複六次
    per = 1 if lod else 5
    lit = [rnd.random() < 0.72 for _ in range(per)]
    for s in range(6):
        for k in range(per):
            if not lit[k] and not lod:
                continue
            a_ = TAU * (s + (k + 0.5) / per) / 6
            w = 1.2 if lod else 0.2
            box(bm, (w, 0.16, 0.03), trs((0, 1.2, 0)) @ Matrix.Rotation(a_, 4, "Y") @ trs((0, 0, 3.045)))
    m.mesh(bm, "#FFD27A", glow=True, parent=ring, smooth=False)
    bm = bmesh.new()  # 船身的窗（一格一格亮著）
    rows, cols = (2, 3) if lod else (6, 22)
    for r in range(rows):
        a_ = TAU * (r + 0.5) / rows + 0.3
        for c in range(cols):
            if not lod and rnd.random() < 0.38:
                continue
            y = 5.0 - c * (9.2 / cols) - (0.0 if lod else 0.1)
            if not lod and -3.9 < y < -1.7:
                continue
            ln = 2.2 if lod else 0.2
            box(bm, (0.5 if lod else 0.1, ln, 0.03), trs((0.96 * math.cos(a_), y, 0.96 * math.sin(a_)), (0, -a_ + 1.5708, 0)))
    m.mesh(bm, "#FFD27A", glow=True, smooth=False)
    engine = m.pivot("EnginePivot", (0, -6.7, 0))
    bm = bmesh.new()
    cyl(bm, 0.2, 0.95, 0.5, n, trs((0, -6.75, 0)) @ AXIS_Y)
    m.mesh(bm, "#7AA8FF", glow=True, parent=engine)
    m.finish(480 if lod else 2400)
    if lod:
        return
    a = Anim(clips, m)
    N = 4 * FPS
    for f in range(0, N + 1, 2):
        a.key("cruise", ring, f, rotation=(0, TAU / 6 * f / N, 0))
        k = 1 + 0.06 * wave(f, N, 1)
        a.key("cruise", engine, f, scale=(k, 1 + 0.2 * wave(f, N, 1), k))
    a.commit()


# ───────────────────────── PadTug：發射平台的地勤拖車，0.5（沒有 clip，合併網格） ─────────────────────────
def pad_tug():
    m = Model("PadTug", merged=True)
    bm = bmesh.new()
    loft(bm, [(0.25, 0.13, 0.03, 0.06), (0.2, 0.16, 0.05, 0.065), (-0.2, 0.16, 0.05, 0.065), (-0.25, 0.14, 0.04, 0.06)], 10, power=4.0)
    box(bm, (0.2, 0.16, 0.07), trs((0, 0.06, 0.14)))  # 小駕駛台
    m.mesh(bm, HULL, smooth=False)
    bm = bmesh.new()
    for dx in (-0.15, 0.15):
        for dy in (-0.15, 0.15):
            cyl(bm, 0.045, 0.045, 0.05, 8, trs((dx, dy, 0.035)) @ AXIS_X)
    box(bm, (0.34, 0.03, 0.03), trs((0, 0.26, 0.05)))  # 前保桿
    box(bm, (0.05, 0.12, 0.03), trs((0, -0.3, 0.06)))  # 拖鉤
    box(bm, (0.02, 0.02, 0.1), trs((0, -0.08, 0.2)))  # 警示燈桿
    m.mesh(bm, DARK, smooth=False)
    bm = bmesh.new()
    sphere(bm, 0.035, 8, 5, trs((0, -0.08, 0.27)))
    box(bm, (0.18, 0.012, 0.03), trs((0, 0.262, 0.1)))  # 車頭燈條
    m.mesh(bm, "#FFB547", glow=True)
    m.finish(400)


for lod in (False, True):
    hauler(lod)
    scout(lod)
    tender(lod)
    ark(lod)
pad_tug()
export(clips, "ships")
