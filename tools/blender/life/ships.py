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
from kit import (mark, AXIS_X, AXIS_Y, CYAN, DARK, FPS, GREY, HULL, TAU, WING, Anim, Model, band, begin, box, capsule, cyl, dish,  # noqa: E402
                 export, hull_boxes, loft, mix_hex, nozzle, paint, plate, pulse2, sphere, strut, torus, trs, wave, xform)
from mathutils import Matrix, Vector  # noqa: E402

# 三角面上限（＝src/life/catalog.ts 的 maxTris；LOD1 是 1/5）
HAULER, SCOUT, TENDER, ARK, PAD_TUG = 3600, 2400, 3000, 6400, 900

clips = begin()


def name(base, lod):
    return base + ("_LOD1" if lod else "")


def flash_clip(anim, lamp, peak=2.4):
    """<Node>.flash：頭燈兩閃，1 秒。燈是發光件，clip 只能動變換，所以用放大表示「亮」。"""
    for f in range(0, FPS + 1):
        k = 1 + (peak - 1) * pulse2(f, 5, 14, 4)
        anim.key("flash", lamp, f, scale=(k, k, k))


NAVY, GLASS, RED, GREEN, WARM = "#16233F", "#0E1B33", "#FF5A5A", "#5CFFB0", "#FFF1CF"


# ───────────────────────── Hauler：貨船，長 3.2 ─────────────────────────
CRATES = ("#5A70A8", "#B0607A", "#3F9A8E", "#7A80C8")
CRATE_Y = (0.545, -0.005, -0.555, -1.105)


def hauler(lod=False):
    m = Model(name("Hauler", lod), merged=lod)
    n = 8 if lod else 16
    cab = [(1.6, 0.05, 0.04, 0.0), (1.55, 0.13, 0.1, 0.01), (1.44, 0.22, 0.17, 0.02), (1.24, 0.28, 0.22, 0.03), (1.02, 0.29, 0.23, 0.03),
           (0.92, 0.24, 0.2, 0.03), (0.86, 0.14, 0.13, 0.02)]
    bm = bmesh.new()  # 駕駛艙：圓角機身
    loft(bm, cab[::2] if lod else cab, n, power=2.8)
    if not lod:
        s = mark(bm)  # 面板接縫、鼻錐的感測環
        band(bm, 1.24, 0.28, 0.22, 0.014, 0.004, n, 2.8, 0.03)
        band(bm, 1.02, 0.29, 0.23, 0.02, 0.006, n, 2.8, 0.03)
        band(bm, 1.5, 0.175, 0.135, 0.012, 0.004, n, 2.8, 0.015)
        paint(bm, s, GREY)
        s = mark(bm)  # 駕駛艙罩（深色玻璃）＋兩側舷窗
        loft(bm, [(1.5, 0.1, 0.06, 0.1), (1.4, 0.18, 0.1, 0.13), (1.26, 0.215, 0.105, 0.165), (1.16, 0.2, 0.07, 0.19)], 10, power=2.4)
        paint(bm, s, GLASS)
        s = mark(bm)
        band(bm, 1.535, 0.14, 0.105, 0.01, 0.006, n, 2.8, 0.01)  # 鼻錐的燈環
        for y in (1.2, 1.12, 1.04):
            hull_boxes(bm, y, 0.288, 0.225, (0.25, math.pi - 0.25), (0.05, 0.045, 0.012), zo=0.03)
        paint(bm, s, WARM, glow=True)
    m.mesh(bm, HULL)

    bm = bmesh.new()  # 龍骨桁架、貨櫃夾具、引擎座、姿態噴嘴
    box(bm, (0.12, 2.2, 0.09), trs((0, -0.25, -0.2)))
    box(bm, (0.52, 0.42, 0.42), trs((0, -1.32, 0.0)))
    if not lod:
        box(bm, (0.07, 2.2, 0.05), trs((0, -0.25, 0.27)))  # 背脊
        for y in (0.82, 0.27, -0.28, -0.83, -1.1):
            box(bm, (0.58, 0.035, 0.05), trs((0, y, -0.2)))
            for dx in (-0.275, 0.275):
                box(bm, (0.03, 0.035, 0.5), trs((dx, y, 0.03)))
            box(bm, (0.58, 0.035, 0.03), trs((0, y, 0.27)))
        for dx in (-0.3, 0.3):  # 駕駛艙兩側的姿態噴嘴莢艙
            cyl(bm, 0.045, 0.045, 0.2, 8, trs((dx, 1.0, -0.04)) @ AXIS_Y)
            cyl(bm, 0.02, 0.035, 0.05, 6, trs((dx * 1.12, 1.05, -0.04)) @ AXIS_X, caps=False)
        strut(bm, (0.08, 0.98, 0.24), (0.08, 0.98, 0.5), 0.008)  # 天線桿
        strut(bm, (-0.1, 1.05, 0.22), (-0.1, 1.05, 0.36), 0.008)
        d, _ = dish(bm, 0.09, (-0.1, 1.05, 0.36), (0.5, 0.2, 0))
        for i in range(4):  # 引擎座的散熱鰭片
            a_ = TAU * (i + 0.5) / 4
            xform(bm, plate(bm, [(-1.1, 0.24), (-1.5, 0.24), (-1.58, 0.42), (-1.2, 0.36)], 0.014, axis="x"), Matrix.Rotation(a_, 4, "Y"))
    m.mesh(bm, DARK)

    bm = bmesh.new()  # 大噴口外殼＋兩顆燃料球
    if lod:
        cyl(bm, 0.2, 0.3, 0.3, 8, trs((0, -1.5, 0)) @ AXIS_Y, caps=False)
    else:
        nozzle(bm, 0.25, 0.32, (0, -1.66, 0.0), 16, 1.2, 3)
        for dx in (-0.33, 0.33):
            sphere(bm, 0.13, 10, 6, trs((dx, -1.32, 0.0)))
            nozzle(bm, 0.055, 0.12, (dx, -1.6, -0.13), 8, 1.2, 1)
    m.mesh(bm, GREY)

    crates = []
    for i, (y, color) in enumerate(zip(CRATE_Y, CRATES)):
        p = m.pivot(f"Crate{i + 1}Pivot", (0, y, 0.03))
        crates.append(p)
        bm = bmesh.new()
        box(bm, (0.5, 0.5, 0.42), trs((0, y, 0.03)))
        if not lod:
            s = mark(bm)  # 角柱、門縫
            for dx in (-0.252, 0.252):
                for dz in (-0.18, 0.24):
                    box(bm, (0.03, 0.51, 0.03), trs((dx, y, dz)))
                for dy in (-0.16, 0.0, 0.16):
                    box(bm, (0.012, 0.03, 0.38), trs((dx, y + dy, 0.03)))
            box(bm, (0.3, 0.012, 0.012), trs((0, y, 0.243)))
            paint(bm, s, mix_hex(color, "#0A0F1C", 0.55))
            s = mark(bm)  # 貨櫃的識別燈條（每個貨櫃位置不同）
            for dx in (-0.256, 0.256):
                box(bm, (0.008, 0.16, 0.03), trs((dx, y + 0.14 - 0.09 * (i % 3), 0.13)))
                box(bm, (0.008, 0.03, 0.03), trs((dx, y - 0.17, 0.13)))
            paint(bm, s, mix_hex(color, "#FFFFFF", 0.45), glow=True)
        m.mesh(bm, color, parent=p)

    engine = m.pivot("EnginePivot", (0, -1.5, 0))
    bm = bmesh.new()
    cyl(bm, 0.06, 0.24, 0.26, 8 if lod else 14, trs((0, -1.56, 0)) @ AXIS_Y)
    if not lod:
        for dx in (-0.33, 0.33):
            cyl(bm, 0.015, 0.05, 0.1, 8, trs((dx, -1.57, -0.13)) @ AXIS_Y)
    m.mesh(bm, CYAN, glow=True, parent=engine)
    lamp = m.pivot("LampPivot", (0, 1.5, 0.0))
    bm = bmesh.new()
    for dx in (-0.13, 0.13):
        if lod:
            box(bm, (0.07, 0.06, 0.06), trs((dx, 1.5, -0.03)))
        else:
            sphere(bm, 0.035, 8, 6, trs((dx, 1.5, -0.03)))
    m.mesh(bm, WARM, glow=True, parent=lamp)
    bm = bmesh.new()  # 航行燈：左紅右綠、背脊的白色閃燈、貨櫃間的工作燈
    box(bm, (0.03, 0.05, 0.03), trs((-0.3, -1.3, 0.2)))
    paint(bm, None, RED, glow=True)
    s = mark(bm)
    box(bm, (0.03, 0.05, 0.03), trs((0.3, -1.3, 0.2)))
    paint(bm, s, GREEN, glow=True)
    s = mark(bm)
    box(bm, (0.035, 0.035, 0.035), trs((0.08, 0.98, 0.52)))
    if not lod:
        for y in (0.82, 0.27, -0.28, -0.83):
            box(bm, (0.2, 0.012, 0.012), trs((0, y, 0.29)))
    paint(bm, s, WARM, glow=True)
    m.mesh(bm, WARM, glow=True)
    m.finish(HAULER // 5 if lod else HAULER)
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
    n = 8 if lod else 16
    body = [(0.55, 0.01, 0.01, 0.0), (0.47, 0.035, 0.028, 0.0), (0.34, 0.07, 0.052, 0.004), (0.14, 0.115, 0.075, 0.01), (-0.1, 0.145, 0.088, 0.012),
            (-0.3, 0.15, 0.088, 0.01), (-0.42, 0.125, 0.074, 0.006), (-0.46, 0.1, 0.06, 0.004)]
    bm = bmesh.new()
    loft(bm, body[::2] + [body[-1]] if lod else body, n, power=2.5)
    if not lod:
        s = mark(bm)  # 接縫、機鼻的鏡頭環（IRIS 的遠親）
        band(bm, 0.14, 0.115, 0.075, 0.01, 0.003, n, 2.5, 0.01)
        band(bm, -0.3, 0.15, 0.088, 0.012, 0.004, n, 2.5, 0.01)
        torus(bm, 0.04, 0.009, 12, 5, trs((0, 0.42, 0.06), (0.2, 0, 0)) @ AXIS_Y)
        paint(bm, s, GREY)
        s = mark(bm)  # 機腹的進氣口
        for dx in (-0.09, 0.09):
            loft(bm, [(0.1, 0.03, 0.02, -0.07, dx), (-0.05, 0.045, 0.035, -0.085, dx), (-0.3, 0.045, 0.035, -0.08, dx)], 6, power=3.0)
        paint(bm, s, DARK)
        s = mark(bm)  # 機身兩側的色帶
        for side in (-1, 1):
            xform(bm, plate(bm, [(0.3, -0.004), (-0.36, -0.004), (-0.36, 0.014), (0.26, 0.014)], 0.004, axis="x"), trs((side * 0.118, 0, 0.03), (0, 0, side * 0.115)))
        paint(bm, s, WING)
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 座艙罩（深色玻璃）＋雙垂尾
    if not lod:
        loft(bm, [(0.32, 0.018, 0.008, 0.05), (0.2, 0.05, 0.036, 0.07), (0.02, 0.062, 0.05, 0.082), (-0.14, 0.05, 0.036, 0.084), (-0.24, 0.02, 0.012, 0.08)], 10)
        s = mark(bm)
        for side in (-1, 1):
            xform(bm, plate(bm, [(-0.2, 0.06), (-0.44, 0.06), (-0.54, 0.25), (-0.46, 0.25)], 0.014, axis="x"), trs((side * 0.085, 0, 0), (0, side * 0.3, 0)))
        paint(bm, s, WING)
    else:
        plate(bm, [(-0.2, 0.07), (-0.42, 0.07), (-0.52, 0.27), (-0.44, 0.27)], 0.016, axis="x")
    m.mesh(bm, GLASS)
    pivots = {}
    for tag, side in (("L", -1), ("R", 1)):  # 後掠翼＋翼尖莢艙＋前翼
        p = m.pivot(f"Wing{tag}Pivot", (side * 0.1, -0.15, 0.0))
        pivots[tag] = p
        bm = bmesh.new()
        pts = [(side * 0.1, 0.1), (side * 0.3, -0.12), (side * 0.52, -0.38), (side * 0.52, -0.5), (side * 0.3, -0.42), (side * 0.1, -0.36)]
        plate(bm, pts if side > 0 else list(reversed(pts)), 0.022)
        if not lod:
            cv = [(side * 0.06, 0.3), (side * 0.2, 0.2), (side * 0.2, 0.16), (side * 0.06, 0.2)]
            xform(bm, plate(bm, cv if side > 0 else list(reversed(cv)), 0.012), trs((0, 0, 0.012)))
            s = mark(bm)
            loft(bm, [(-0.3, 0.008, 0.008, 0.0, side * 0.52), (-0.36, 0.024, 0.024, 0.0, side * 0.52), (-0.5, 0.024, 0.024, 0.0, side * 0.52),
                      (-0.56, 0.01, 0.01, 0.0, side * 0.52)], 6)  # 翼尖莢艙
            ws = [(side * 0.2, -0.1), (side * 0.46, -0.37), (side * 0.46, -0.4), (side * 0.2, -0.2)]
            xform(bm, plate(bm, ws if side > 0 else list(reversed(ws)), 0.004), trs((0, 0, 0.013)))  # 翼面的面板線
            paint(bm, s, HULL)
            s = mark(bm)
            box(bm, (0.02, 0.03, 0.02), trs((side * 0.52, -0.29, 0.0)))
            paint(bm, s, RED if side < 0 else GREEN, glow=True)
        m.mesh(bm, WING, parent=p)
    bm = bmesh.new()  # 雙噴口
    for dx in (-0.07, 0.07):
        if lod:
            cyl(bm, 0.04, 0.052, 0.1, 6, trs((dx, -0.47, 0.0)) @ AXIS_Y, caps=False)
        else:
            nozzle(bm, 0.045, 0.1, (dx, -0.53, 0.004), 10, 1.2, 2)
    m.mesh(bm, GREY)
    engine = m.pivot("EnginePivot", (0, -0.44, 0))
    bm = bmesh.new()
    for dx in (-0.07, 0.07):
        cyl(bm, 0.012, 0.04, 0.08, 6 if lod else 10, trs((dx, -0.49, 0.004)) @ AXIS_Y)
    m.mesh(bm, CYAN, glow=True, parent=engine)
    lamp = m.pivot("LampPivot", (0, 0.42, 0.06))
    bm = bmesh.new()
    if lod:
        box(bm, (0.05, 0.05, 0.04), trs((0, 0.42, 0.06)))
    else:
        sphere(bm, 0.03, 10, 6, trs((0, 0.42, 0.06)))
    m.mesh(bm, CYAN, glow=True, parent=lamp)
    m.finish(SCOUT // 5 if lod else SCOUT)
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
    n = 8 if lod else 18
    bm = bmesh.new()  # 主油罐（膠囊形）＋駕駛艙
    loft(bm, [(0.36, 0.12, 0.12), (0.3, 0.36, 0.36), (0.12, 0.5, 0.5), (-0.15, 0.54, 0.54), (-0.42, 0.5, 0.5), (-0.6, 0.36, 0.36), (-0.68, 0.2, 0.2)], n)
    if not lod:
        s = mark(bm)  # 油罐的箍、縱向的管路
        for y, r in ((0.12, 0.5), (-0.15, 0.54), (-0.42, 0.5)):
            band(bm, y, r, r, 0.035, 0.012, n)
        for i in range(4):
            a_ = TAU * (i + 0.5) / 4
            strut(bm, (0.5 * math.cos(a_), 0.2, 0.5 * math.sin(a_)), (0.5 * math.cos(a_), -0.5, 0.5 * math.sin(a_)), 0.018, 5)
        paint(bm, s, DARK)
        s = mark(bm)  # 油罐上的警示色帶（琥珀）
        band(bm, -0.02, 0.535, 0.535, 0.05, 0.004, n)
        paint(bm, s, "#D99A3A")
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 駕駛艙
    loft(bm, [(0.92, 0.04, 0.035, 0.02), (0.84, 0.13, 0.1, 0.03), (0.66, 0.2, 0.15, 0.04), (0.46, 0.22, 0.17, 0.04), (0.34, 0.2, 0.16, 0.03)], 8 if lod else 14, power=3.0)
    if not lod:
        s = mark(bm)
        loft(bm, [(0.86, 0.07, 0.05, 0.08), (0.76, 0.14, 0.075, 0.115), (0.64, 0.16, 0.075, 0.145), (0.56, 0.14, 0.05, 0.16)], 8, power=2.4)
        paint(bm, s, GLASS)
        s = mark(bm)
        for y in (0.5, 0.42):
            hull_boxes(bm, y, 0.222, 0.172, (0.3, math.pi - 0.3), (0.04, 0.04, 0.012), zo=0.04)
        paint(bm, s, WARM, glow=True)
    m.mesh(bm, GREY)
    bm = bmesh.new()  # 後段、四個小噴口、加油臂外管、兩顆副油罐的支架
    cyl(bm, 0.3, 0.22, 0.26, 6 if lod else 12, trs((0, -0.76, 0)) @ AXIS_Y)
    for i in range(4):
        a_ = TAU * (i + 0.5) / 4
        at = (0.19 * math.cos(a_), -0.98, 0.19 * math.sin(a_))
        if lod:
            cyl(bm, 0.05, 0.065, 0.12, 5, trs((at[0], -0.9, at[2])) @ AXIS_Y, caps=False)
        else:
            nozzle(bm, 0.055, 0.14, at, 8, 1.2, 1)
    cyl(bm, 0.05, 0.05, 0.6, 5 if lod else 8, trs((0.5, 0.3, 0.3)) @ AXIS_Y)
    box(bm, (0.14, 0.12, 0.2), trs((0.44, 0.1, 0.2)))
    if not lod:
        for side in (-1, 1):
            box(bm, (0.2, 0.06, 0.05), trs((side * 0.6, -0.15, -0.2)))
            box(bm, (0.2, 0.06, 0.05), trs((side * 0.6, -0.45, -0.2)))
        strut(bm, (-0.2, 0.3, 0.33), (-0.2, 0.3, 0.62), 0.01)
        dish(bm, 0.13, (-0.2, 0.3, 0.6), (0.4, -0.3, 0))
        torus(bm, 0.11, 0.022, 12, 5, trs((0, 0.94, 0.02)) @ AXIS_Y)  # 機鼻的對接環
    m.mesh(bm, DARK)
    if not lod:
        bm = bmesh.new()  # 兩側的副油罐
        for side in (-1, 1):
            xform(bm, capsule(bm, 0.14, 0.62, 10, rings=3), trs((side * 0.74, -0.3, -0.2)))
            s = mark(bm)
            band(bm, -0.3, 0.14, 0.14, 0.03, 0.006, 10, zo=-0.2, xo=side * 0.74)
            paint(bm, s, "#D99A3A")
        m.mesh(bm, HULL)
    arm = m.pivot("ArmSlide", (0.5, 0.3, 0.3))  # 加油臂內管（clip 沿 +Y 伸縮）
    bm = bmesh.new()
    cyl(bm, 0.03, 0.03, 0.5, 5 if lod else 8, trs((0.5, 0.52, 0.3)) @ AXIS_Y)
    if not lod:
        cyl(bm, 0.06, 0.035, 0.07, 8, trs((0.5, 0.79, 0.3)) @ AXIS_Y)
        for y in (0.4, 0.55, 0.7):
            torus(bm, 0.034, 0.008, 8, 4, trs((0.5, y, 0.3)) @ AXIS_Y)
    m.mesh(bm, GREY, parent=arm)
    bm = bmesh.new()
    if lod:
        box(bm, (0.06, 0.05, 0.06), trs((0.5, 0.82, 0.3)))
    else:
        sphere(bm, 0.032, 8, 5, trs((0.5, 0.83, 0.3)))
    m.mesh(bm, "#FFB547", glow=True, parent=arm)
    engine = m.pivot("EnginePivot", (0, -0.9, 0))
    bm = bmesh.new()
    for i in range(4):
        a_ = TAU * (i + 0.5) / 4
        cyl(bm, 0.012, 0.05, 0.09, 5 if lod else 8, trs((0.19 * math.cos(a_), -0.94, 0.19 * math.sin(a_))) @ AXIS_Y)
    m.mesh(bm, CYAN, glow=True, parent=engine)
    lamp = m.pivot("LampPivot", (0, 0.86, 0.02))
    bm = bmesh.new()
    if lod:
        box(bm, (0.1, 0.06, 0.06), trs((0, 0.88, 0.0)))
    else:
        for dx in (-0.075, 0.075):
            sphere(bm, 0.03, 8, 5, trs((dx, 0.86, -0.02)))
    m.mesh(bm, WARM, glow=True, parent=lamp)
    bm = bmesh.new()  # 航行燈＋油罐頂的琥珀閃燈
    box(bm, (0.03, 0.04, 0.03), trs((-0.55, -0.15, 0.0)))
    paint(bm, None, RED, glow=True)
    s = mark(bm)
    box(bm, (0.03, 0.04, 0.03), trs((0.55, -0.15, 0.0)))
    paint(bm, s, GREEN, glow=True)
    s = mark(bm)
    box(bm, (0.04, 0.04, 0.04), trs((0, -0.15, 0.56)))
    paint(bm, s, "#FFB547", glow=True)
    m.mesh(bm, WARM, glow=True)
    m.finish(TENDER // 5 if lod else TENDER)
    if lod:
        return
    a = Anim(clips, m)
    N = 6 * FPS
    for f in range(0, N + 1, 2):
        ext = 0.13 + 0.13 * wave(f, N, 1, -0.25)
        a.key("cruise", arm, f, location=(0.5, 0.3 + ext, 0.3))
        a.key("cruise", m.rig, f, rotation=(0.012 * wave(f, N, 2), 0.02 * wave(f, N, 1), 0))
        a.key("cruise", engine, f, scale=(1, 1 + 0.25 * wave(f, N, 3), 1))
    flash_clip(a, lamp)
    a.commit()


# ───────────────────────── Ark：殖民船，長 14（只在遠景） ─────────────────────────
def ark(lod=False):
    m = Model(name("Ark", lod), merged=lod)
    rnd = random.Random(7)
    n = 8 if lod else 20
    bm = bmesh.new()  # 主船體：前段球鼻、中段、收腰、後段
    loft(bm, [(7.0, 0.2, 0.2), (6.7, 0.55, 0.55), (6.0, 0.9, 0.9), (5.0, 1.0, 1.0), (2.2, 1.0, 1.0), (1.9, 0.8, 0.8), (0.5, 0.8, 0.8), (0.2, 1.0, 1.0),
              (-4.4, 1.0, 1.0), (-5.2, 0.8, 0.8), (-5.8, 0.85, 0.85)], n)
    if not lod:
        s = mark(bm)
        for y in (5.0, 3.6, 2.2, 0.2, -1.4, -3.0, -4.4):
            band(bm, y, 1.0, 1.0, 0.07, 0.025, n)
        paint(bm, s, GREY)
        s = mark(bm)  # 船身的色帶
        band(bm, 4.3, 1.0, 1.0, 0.5, 0.012, n)
        band(bm, -3.7, 1.0, 1.0, 0.5, 0.012, n)
        paint(bm, s, WING)
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 引擎座、環的輪轂、船腹的貨艙、艦橋、桁架
    cyl(bm, 0.7, 1.1, 0.7, n, trs((0, -6.1, 0)) @ AXIS_Y)
    if not lod:
        cyl(bm, 0.86, 0.86, 1.3, n, trs((0, 1.2, 0)) @ AXIS_Y)
        for y in (-1.0, -2.2):
            for i in range(4):
                a_ = TAU * i / 4
                box(bm, (0.8, 0.95, 0.42), trs((1.08 * math.cos(a_), y, 1.08 * math.sin(a_)), (0, -a_ + 1.5708, 0)))
        loft(bm, [(6.2, 0.2, 0.12, 0.92), (5.8, 0.42, 0.2, 1.05), (5.0, 0.45, 0.2, 1.12), (4.6, 0.3, 0.1, 1.08)], 10, power=3.0)  # 艦橋
        for side in (-1, 1):  # 兩片大散熱板的支架
            box(bm, (2.4, 0.08, 0.08), trs((side * 2.1, -4.0, 0)))
            box(bm, (0.08, 1.5, 0.05), trs((side * 3.3, -4.0, 0)))
        strut(bm, (0, 6.0, 1.15), (0, 6.0, 2.1), 0.03, 5)
        strut(bm, (0.3, 5.3, 1.2), (0.3, 5.3, 1.8), 0.025, 5)
        dish(bm, 0.5, (-0.4, 5.2, 1.2), (0.6, -0.4, 0), 12)
    m.mesh(bm, DARK)
    if not lod:
        bm = bmesh.new()  # 散熱板（深藍，有格線）＋後段的四顆燃料球
        for side in (-1, 1):
            for dz in (-1, 1):
                box(bm, (2.0, 1.4, 0.03), trs((side * 2.3, -4.0, dz * 0.0)) @ trs((0, 0, 0)))
                break
        s = mark(bm)
        for side in (-1, 1):
            for k in range(5):
                box(bm, (0.03, 1.4, 0.05), trs((side * (1.5 + k * 0.4), -4.0, 0)))
            for k in range(3):
                box(bm, (2.0, 0.03, 0.05), trs((side * 2.3, -4.5 + k * 0.5, 0)))
        paint(bm, s, "#3E66C9")
        s = mark(bm)
        for i in range(4):
            a_ = TAU * (i + 0.5) / 4
            sphere(bm, 0.42, 10, 6, trs((1.12 * math.cos(a_), -5.0, 1.12 * math.sin(a_))))
        paint(bm, s, GREY)
        m.mesh(bm, NAVY)
    bm = bmesh.new()  # 引擎鐘 ×4（LOD 是一個）
    if lod:
        cyl(bm, 0.5, 1.15, 0.9, n, trs((0, -6.7, 0)) @ AXIS_Y, caps=False)
    else:
        for i in range(4):
            a_ = TAU * i / 4
            nozzle(bm, 0.42, 0.75, (0.56 * math.cos(a_), -7.0, 0.56 * math.sin(a_)), 10, 1.25, 2)
    m.mesh(bm, GREY)
    ring = m.pivot("RingPivot", (0, 1.2, 0))  # 居住環（clip 繞 Y 轉；六重對稱，轉 60° 就接得起來）
    bm = bmesh.new()
    torus(bm, 2.7, 0.36, 12 if lod else 36, 4 if lod else 8, trs((0, 1.2, 0), scale=(1, 1.25, 1)) @ AXIS_Y)
    if not lod:
        s = mark(bm)
        for i in range(6):  # 環上的艙段接縫＋六個居住艙
            a_ = TAU * (i + 0.5) / 6
            box(bm, (0.78, 1.0, 0.5), trs((0, 1.2, 0)) @ Matrix.Rotation(a_, 4, "Y") @ trs((0, 0, 2.72)))
        paint(bm, s, HULL)
    m.mesh(bm, GREY, parent=ring)
    bm = bmesh.new()
    for i in range(6):
        a_ = TAU * i / 6
        box(bm, (0.16, 0.22, 1.7), trs((0, 1.2, 0)) @ Matrix.Rotation(a_, 4, "Y") @ trs((0, 0, 1.65)))
        if not lod:
            for d in (-0.35, 0.35):
                strut(bm, Matrix.Rotation(a_, 4, "Y") @ Vector((0, 1.2 + d, 0.86)), Matrix.Rotation(a_, 4, "Y") @ Vector((0, 1.2 + d * 0.3, 2.4)), 0.03, 4)
    m.mesh(bm, DARK, parent=ring)
    bm = bmesh.new()  # 環外緣與側面的窗：一個 60° 扇區的樣式重複六次
    per = 1 if lod else 7
    lit = [rnd.random() < 0.75 for _ in range(per)]
    for s_ in range(6):
        for k in range(per):
            if not lit[k] and not lod:
                continue
            a_ = TAU * (s_ + (k + 0.5) / per) / 6
            w = 1.2 if lod else 0.16
            box(bm, (w, 0.2, 0.03), trs((0, 1.2, 0)) @ Matrix.Rotation(a_, 4, "Y") @ trs((0, 0, 3.075)))
            if not lod and k % 2 == 0:
                box(bm, (w, 0.03, 0.12), trs((0, 1.2, 0)) @ Matrix.Rotation(a_, 4, "Y") @ trs((0, 0.46, 2.72)))
    m.mesh(bm, "#FFD27A", glow=True, parent=ring)
    bm = bmesh.new()  # 船身的窗（一格一格亮著）＋艦橋的窗
    rows, cols = (2, 3) if lod else (8, 26)
    for r in range(rows):
        a_ = TAU * (r + 0.5) / rows + 0.3
        for c in range(cols):
            if not lod and rnd.random() < 0.4:
                continue
            y = 4.8 - c * (9.0 / cols) - (0.0 if lod else 0.1)
            if not lod and (-2.9 < y < -0.3 or 0.3 < y < 2.2):
                continue
            ln = 2.2 if lod else 0.18
            box(bm, (0.5 if lod else 0.09, ln, 0.03), trs((1.0 * math.cos(a_), y, 1.0 * math.sin(a_)), (0, -a_ + 1.5708, 0)))
    if not lod:
        for k in range(5):
            box(bm, (0.1, 0.03, 0.06), trs((-0.3 + k * 0.15, 5.9 - abs(k - 2) * 0.03, 1.12)))
    m.mesh(bm, "#FFD27A", glow=True)
    if not lod:
        bm = bmesh.new()  # 航行燈
        box(bm, (0.12, 0.12, 0.12), trs((-3.35, -4.0, 0)))
        paint(bm, None, RED, glow=True)
        s = mark(bm)
        box(bm, (0.12, 0.12, 0.12), trs((3.35, -4.0, 0)))
        paint(bm, s, GREEN, glow=True)
        s = mark(bm)
        box(bm, (0.1, 0.1, 0.1), trs((0, 6.0, 2.12)))
        paint(bm, s, WARM, glow=True)
        m.mesh(bm, WARM, glow=True)
    engine = m.pivot("EnginePivot", (0, -6.7, 0))
    bm = bmesh.new()
    if lod:
        cyl(bm, 0.2, 0.95, 0.5, n, trs((0, -6.75, 0)) @ AXIS_Y)
    else:
        for i in range(4):
            a_ = TAU * i / 4
            cyl(bm, 0.1, 0.4, 0.5, 10, trs((0.56 * math.cos(a_), -6.8, 0.56 * math.sin(a_))) @ AXIS_Y)
    m.mesh(bm, "#7AA8FF", glow=True, parent=engine)
    m.finish(ARK // 5 if lod else ARK)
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
    bm = bmesh.new()  # 底盤＋駕駛台
    loft(bm, [(0.26, 0.11, 0.03, 0.07), (0.21, 0.16, 0.05, 0.075), (-0.2, 0.16, 0.05, 0.075), (-0.25, 0.14, 0.04, 0.07)], 10, power=4.0)
    loft(bm, [(0.16, 0.08, 0.02, 0.135), (0.1, 0.11, 0.045, 0.16), (-0.03, 0.11, 0.045, 0.16), (-0.06, 0.1, 0.02, 0.135)], 8, power=4.0)
    s = mark(bm)  # 黃黑警示條
    for k in range(5):
        for dx in (-0.162, 0.162):
            box(bm, (0.006, 0.03, 0.05), trs((dx, -0.18 + k * 0.09, 0.075), (0.5, 0, 0)))
    box(bm, (0.2, 0.12, 0.008), trs((0, -0.14, 0.127)))
    paint(bm, s, "#F2B63A")
    s = mark(bm)
    box(bm, (0.2, 0.02, 0.05), trs((0, 0.105, 0.17), (-0.5, 0, 0)))  # 擋風玻璃
    paint(bm, s, GLASS)
    m.mesh(bm, HULL)
    bm = bmesh.new()  # 輪子、保桿、拖鉤、警示燈桿、機械臂
    for dx in (-0.16, 0.16):
        for dy in (-0.15, 0.0, 0.15):
            cyl(bm, 0.048, 0.048, 0.05, 10, trs((dx, dy, 0.04)) @ AXIS_X)
    box(bm, (0.36, 0.03, 0.035), trs((0, 0.27, 0.055)))
    box(bm, (0.05, 0.14, 0.03), trs((0, -0.31, 0.07)))
    torus(bm, 0.03, 0.01, 8, 4, trs((0, -0.4, 0.07)))
    strut(bm, (0.08, -0.08, 0.12), (0.08, -0.08, 0.27), 0.008)
    strut(bm, (-0.07, -0.16, 0.12), (-0.07, -0.02, 0.26), 0.012)
    strut(bm, (-0.07, -0.02, 0.26), (-0.07, -0.2, 0.3), 0.01)
    m.mesh(bm, DARK)
    bm = bmesh.new()
    sphere(bm, 0.032, 8, 5, trs((0.08, -0.08, 0.29)))
    box(bm, (0.2, 0.012, 0.03), trs((0, 0.273, 0.1)))  # 車頭燈條
    for dx in (-0.1, 0.1):
        box(bm, (0.04, 0.012, 0.025), trs((dx, -0.255, 0.085)))
    m.mesh(bm, "#FFB547", glow=True)
    m.finish(PAD_TUG)


for lod in (False, True):
    hauler(lod)
    scout(lod)
    tender(lod)
    ark(lod)
pad_tug()
export(clips, "ships")
