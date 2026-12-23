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
from kit import (AXIS_X, AXIS_Y, CYAN, DARK, FPS, GREY, HULL, TAU, WING, Anim, Model, band, begin, bell, box, capsule, cbox, cyl,  # noqa: E402
                 decal, dish, export, face, grille, hatch, hazard, hull_boxes, ink, label, lathe, loft, mark, mix_hex, nozzle, on_loft, paint,
                 pipe, plate, pulse2, rect, slab, soften, sphere, strut, studs, torus, trs, vanes, wave, xform)
from mathutils import Matrix, Vector  # noqa: E402

# 三角面上限（＝src/life/catalog.ts 的 maxTris；LOD1 是 1/5）
HAULER, SCOUT, TENDER, ARK, PAD_TUG = 8800, 4000, 9400, 6400, 5600

clips = begin(weighted=True)


def name(base, lod):
    return base + ("_LOD1" if lod else "")


def flash_clip(anim, lamp, peak=2.4):
    """<Node>.flash：頭燈兩閃，1 秒。燈是發光件，clip 只能動變換，所以用放大表示「亮」。"""
    for f in range(0, FPS + 1):
        k = 1 + (peak - 1) * pulse2(f, 5, 14, 4)
        anim.key("flash", lamp, f, scale=(k, k, k))


NAVY, GLASS, RED, GREEN, WARM, STEEL = "#16233F", "#0E1B33", "#FF5A5A", "#5CFFB0", "#FFF1CF", "#6A7484"


# ───────────────────────── Hauler：貨船，長 3.2 ─────────────────────────
CRATES = ("#5A70A8", "#B0607A", "#3F9A8E", "#7A80C8")
CRATE_Y = (0.545, -0.005, -0.555, -1.105)


def hauler_details(m):
    """第二、三層：駕駛艙的窗框／艙門／格柵／編號、龍骨管線、引擎座的格柵與管路、姿態噴嘴。"""
    bm = bmesh.new()
    for side in (-1, 1):
        a = 0.0 if side > 0 else math.pi
        hatch(bm, on_loft(1.12, a + side * -0.32, 0.287, 0.227, 2.8, 0.03), 0.075, 0.1, "#D3D9E1", 0.006)
        grille(bm, on_loft(1.34, a + side * -0.3, 0.257, 0.2, 2.8, 0.025, slope=-0.27), 0.05, 0.07, 5, STEEL, t=0.008)
        f = on_loft(1.17, a + side * 0.62, 0.286, 0.226, 2.8, 0.03, up=(0, 0, 1))
        label(bm, f @ trs((0, 0.0, 0.006)), "H-32", 0.045, WING)
        with ink(bm, "#C07A22"):  # 警示色塊
            rect(bm, f @ trs((0, 0, 0.006)), 0.21, 0.01, 0, -0.036)
    with ink(bm, DARK):  # 座艙罩的窗框
        for y, rx, rz, zo in ((1.44, 0.15, 0.081, 0.118), (1.33, 0.2, 0.1025, 0.147), (1.22, 0.21, 0.092, 0.1765)):
            for k in range(10):
                t0, t1 = 0.12 + k * 0.29, 0.12 + (k + 1) * 0.29
                strut(bm, on_loft(y, t0, rx, rz, 2.4, zo, lift=0.003).translation, on_loft(y, t1, rx, rz, 2.4, zo, lift=0.003).translation, 0.0045)
        pipe(bm, [(0, 1.5, 0.163), (0, 1.4, 0.233), (0, 1.26, 0.273), (0, 1.16, 0.263)], 0.005, 4)
    with ink(bm, GREY):
        studs(bm, [on_loft(1.02, math.tau * k / 24, 0.297, 0.237, 2.8, 0.03) for k in range(24)], 0.006, 0.004)
        for side in (-1, 1):  # 龍骨兩側的輸送管
            pipe(bm, [(side * 0.085, 0.86, -0.19), (side * 0.085, -1.12, -0.19)], 0.018, 6)
            for y in (0.545, -0.005, -0.555, -1.0):
                soften(bm, box(bm, (0.05, 0.03, 0.05), trs((side * 0.085, y, -0.19))))
    with ink(bm, "#8A4A2C"):
        pipe(bm, [(-0.05, 0.86, 0.27), (-0.05, -1.05, 0.27), (-0.05, -1.14, 0.235), (-0.05, -1.3, 0.235)], 0.009, 5)
    with ink(bm, "#8C96A6"):
        pipe(bm, [(0.05, 0.86, 0.27), (0.05, -1.05, 0.27), (0.05, -1.14, 0.235), (0.05, -1.36, 0.235)], 0.012, 5)
    # 引擎座：兩側格柵、頂面艙門、燃料球的箍與管路
    for side in (-1, 1):
        grille(bm, face((side * 0.26, -1.24, 0.115), (side, 0, 0)), 0.16, 0.11, 5, STEEL, t=0.012, frame=0.01)
        hazard(bm, face((side * 0.26, -1.24, -0.16), (side, 0, 0)), 0.2, 0.03, 7)
        with ink(bm, DARK):
            for r in (0.0, math.pi / 2):
                soften(bm, torus(bm, 0.131, 0.007, 16, 4, trs((side * 0.33, -1.32, 0), (r, 0, 0)) @ AXIS_Y))
            strut(bm, (side * 0.33, -1.44, 0.0), (side * 0.33, -1.5, -0.11), 0.014, 6)
        with ink(bm, GREY):
            pipe(bm, [(side * 0.33, -1.32, 0.13), (side * 0.33, -1.36, 0.19), (side * 0.2, -1.44, 0.19), (side * 0.12, -1.52, 0.14)], 0.013, 6)
            # 四向姿態噴嘴
            c = Vector((side * 0.285, 0.93, 0.16))
            cbox(bm, (0.05, 0.06, 0.05), trs(c), 0.008)
            for d in ((side, 0, 0), (0, 0, 1), (0, 1, 0), (0, -1, 0)):
                soften(bm, lathe(bm, [(0.008, 0.02), (0.014, 0.045), (0.006, 0.03)], 7, face(c, d, (0, 0.3, 1) if d[1] == 0 else (0, 0, 1))))
    hatch(bm, face((0.12, -1.24, 0.21), (0, 0, 1), (0, 1, 0)), 0.14, 0.12, "#3A4458", 0.008, GREY)
    with ink(bm, DARK):  # 貨櫃夾具的液壓爪、背脊的檢修走道
        for y in (0.82, 0.27, -0.28, -0.83):
            for side in (-1, 1):
                cbox(bm, (0.05, 0.05, 0.07), trs((side * 0.285, y, 0.2)), 0.008)
                cbox(bm, (0.05, 0.05, 0.06), trs((side * 0.285, y, -0.18)), 0.008)
    m.mesh(bm, DARK)


def hauler(lod=False):
    m = Model(name("Hauler", lod), merged=lod)
    n = 8 if lod else 24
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
        loft(bm, [(1.5, 0.1, 0.06, 0.1), (1.4, 0.18, 0.1, 0.13), (1.26, 0.215, 0.105, 0.165), (1.16, 0.2, 0.07, 0.19)], 16, power=2.4)
        paint(bm, s, GLASS)
        s = mark(bm)
        band(bm, 1.535, 0.14, 0.105, 0.01, 0.006, n, 2.8, 0.01)  # 鼻錐的燈環
        for y in (1.2, 1.12, 1.04):
            hull_boxes(bm, y, 0.288, 0.225, (0.25, math.pi - 0.25), (0.05, 0.045, 0.012), zo=0.03)
        paint(bm, s, WARM, glow=True)
    m.mesh(bm, HULL)
    if not lod:
        hauler_details(m)

    bm = bmesh.new()  # 龍骨桁架、貨櫃夾具、引擎座、姿態噴嘴
    box(bm, (0.12, 2.2, 0.09), trs((0, -0.25, -0.2)))
    box(bm, (0.52, 0.42, 0.42), trs((0, -1.32, 0.0)))
    if not lod:
        box(bm, (0.07, 2.2, 0.05), trs((0, -0.25, 0.27)))  # 背脊
        for y in (0.82, 0.27, -0.28, -0.83, -1.1):
            soften(bm, box(bm, (0.58, 0.035, 0.05), trs((0, y, -0.2))))
            for dx in (-0.275, 0.275):
                soften(bm, box(bm, (0.03, 0.035, 0.5), trs((dx, y, 0.03))))
            soften(bm, box(bm, (0.58, 0.035, 0.03), trs((0, y, 0.27))))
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
        bell(bm, 0.255, 0.34, (0, -1.68, 0.0), 22, GREY, blades=10)
        for dx in (-0.33, 0.33):
            with ink(bm, "#C9CFD8"):
                sphere(bm, 0.13, 14, 9, trs((dx, -1.32, 0.0)))
            bell(bm, 0.055, 0.12, (dx, -1.6, -0.13), 10)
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
                    soften(bm, box(bm, (0.03, 0.51, 0.03), trs((dx, y, dz))))
            box(bm, (0.3, 0.012, 0.012), trs((0, y, 0.243)))
            paint(bm, s, mix_hex(color, "#0A0F1C", 0.55))
            s = mark(bm)  # 貨櫃的識別燈條（每個貨櫃位置不同）
            for dx in (-0.256, 0.256):
                box(bm, (0.008, 0.12, 0.016), trs((dx, y + 0.14 - 0.09 * (i % 3), 0.175)))
                box(bm, (0.008, 0.018, 0.016), trs((dx, y - 0.2, 0.175)))
            paint(bm, s, mix_hex(color, "#FFFFFF", 0.45), glow=True)
            shade = mix_hex(color, "#0A0F1C", 0.22)
            with ink(bm, shade):  # 側板與頂板的浪板肋
                for side in (-1, 1):
                    f = face((side * 0.25, y, 0.03), (side, 0, 0))
                    for k in range(8):
                        yy = -0.21 + k * 0.06
                        slab(bm, (0.024, 0.34, 0.008), f @ trs((yy, 0, 0)), 0.006)
                f = face((0, y, 0.24), (0, 0, 1), (0, 1, 0))
                for k in range(7):
                    slab(bm, (0.42, 0.026, 0.008), f @ trs((0, -0.2 + k * 0.066, 0)), 0.006)
            with ink(bm, STEEL):  # 門閂桿、角件
                for side in (-1, 1):
                    strut(bm, (side * 0.262, y + 0.05, -0.14), (side * 0.262, y + 0.05, 0.2), 0.006)
                    strut(bm, (side * 0.262, y - 0.05, -0.14), (side * 0.262, y - 0.05, 0.2), 0.006)
                    for dy in (-0.225, 0.225):
                        for dz in (-0.165, 0.225):
                            slab(bm, (0.045, 0.04, 0.02), face((side * 0.252, y + dy, dz), (side, 0, 0)), 0.006)
            for side in (-1, 1):
                f = face((side * 0.2605, y - 0.13, -0.07), (side, 0, 0))
                with ink(bm, mix_hex(color, "#FFFFFF", 0.7)):
                    slab(bm, (0.13, 0.07, 0.003), f, 0.0)
                label(bm, f @ trs((0, 0, 0.004)), ("H-21", "K-07", "T-36", "S-90")[i], 0.04, "#1A2233")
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
def scout_details(m):
    """座艙框、背脊格柵、艙門、鉚釘、進氣口、姿態噴嘴、天線、編號。"""
    bm = bmesh.new()
    with ink(bm, DARK):  # 座艙框、進氣口的黑洞、垂尾的方向舵縫
        for y, rx, rz, zo in ((0.2, 0.05, 0.036, 0.07), (0.06, 0.0605, 0.0475, 0.0807), (-0.08, 0.0545, 0.0405, 0.0833)):
            pts = [on_loft(y, 0.15 + 2.84 * k / 9, rx, rz, 2.0, zo, lift=0.0012).translation for k in range(10)]
            pipe(bm, pts, 0.0028, 4)
        pipe(bm, [(0, 0.31, 0.06), (0, 0.2, 0.107), (0, 0.02, 0.133), (0, -0.14, 0.121), (0, -0.23, 0.093)], 0.0026, 4)
    with ink(bm, "#070A12"):
        for dx in (-0.09, 0.09):
            f = face((dx, 0.1012, -0.07), (0, 1, 0))
            slab(bm, (0.056, 0.034, 0.001), f, 0.0)
    with ink(bm, GREY):
        for dx in (-0.09, 0.09):  # 進氣口的唇與分隔片
            f = face((dx, 0.1, -0.07), (0, 1, 0))
            for x, y, w, h in ((0, 0.02, 0.066, 0.006), (0, -0.02, 0.066, 0.006), (0.031, 0, 0.006, 0.04), (-0.031, 0, 0.006, 0.04), (0.01, 0, 0.003, 0.034), (-0.01, 0, 0.003, 0.034)):
                slab(bm, (w, h, 0.012), f @ trs((x, y, 0)), 0.001)
        studs(bm, [on_loft(y, a, rx, rz, 2.5, zo) for y, rx, rz, zo in ((0.125, 0.118, 0.077, 0.011), (-0.318, 0.147, 0.0865, 0.01))
                   for a in [math.tau * k / 20 for k in range(20)]], 0.0026, 0.002)
    grille(bm, on_loft(-0.3, math.pi / 2, 0.15, 0.088, 2.5, 0.01), 0.055, 0.075, 6, STEEL, t=0.006, frame=0.005)
    for side in (-1, 1):
        a = 0.0 if side > 0 else math.pi
        hatch(bm, on_loft(-0.2, a + side * 0.95, 0.1475, 0.088, 2.5, 0.011), 0.045, 0.06, "#CDD4DD", 0.003)
        hatch(bm, on_loft(0.24, a + side * 0.75, 0.0935, 0.064, 2.5, 0.007, slope=-0.2), 0.03, 0.045, "#CDD4DD", 0.0025)
        with ink(bm, "#10141C"):  # 機鼻兩側的姿態噴口、機身側面的洩壓口
            for y in (0.33, 0.35):
                slab(bm, (0.007, 0.012, 0.001), on_loft(y, a + side * 0.4, 0.0705, 0.052, 2.5, 0.004, lift=0.001), 0.0)
            for k in range(4):
                slab(bm, (0.016, 0.006, 0.001), on_loft(-0.355 - k * 0.013, a + side * 0.55, 0.14, 0.0825, 2.5, 0.008, lift=0.0015), 0.0)
        # 垂尾：方向舵縫、前緣、編號（垂尾本身：x＝±0.085、外傾 0.3）
        fin = trs((side * 0.085, 0, 0), (0, side * 0.3, 0))
        with ink(bm, "#8FA6D8"):
            for sx in (-1, 1):
                f = fin @ face((sx * 0.0078, -0.44, 0.15), (sx, 0, 0), (0, -0.42, 1))
                rect(bm, f, 0.003, 0.16)
        for sx in (-1, 1):
            label(bm, fin @ face((sx * 0.0078, -0.375, 0.115), (sx, 0, 0)), "S-07", 0.028, "#E6EBF2")
        with ink(bm, WARM, glow=True):
            box(bm, (0.012, 0.03, 0.008), fin @ trs((0, -0.5, 0.254)))
    with ink(bm, DARK):  # 空速管、刀形天線、機腹感測器
        strut(bm, (0.018, 0.5, 0.0), (0.018, 0.62, 0.0), 0.0028, 5)
        plate(bm, [(-0.12, 0.09), (-0.2, 0.09), (-0.205, 0.165), (-0.18, 0.165)], 0.006, axis="x")
        lathe(bm, [(0.022, 0.0), (0.022, 0.012), (0.012, 0.022)], 10, trs((0, 0.24, -0.052)) @ Matrix.Rotation(math.pi, 4, "X"))
    with ink(bm, "#5A6474"):  # 兩噴口之間的管路
        for side in (-1, 1):
            pipe(bm, [(side * 0.03, -0.38, 0.082), (side * 0.034, -0.45, 0.07), (side * 0.05, -0.475, 0.052)], 0.006, 6)
    m.mesh(bm, DARK)


def scout(lod=False):
    m = Model(name("Scout", lod), merged=lod)
    n = 8 if lod else 26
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
            loft(bm, [(0.1, 0.036, 0.024, -0.07, dx), (0.02, 0.045, 0.035, -0.083, dx), (-0.3, 0.045, 0.035, -0.08, dx), (-0.38, 0.025, 0.018, -0.066, dx)], 10, power=3.5)
        paint(bm, s, "#39445A")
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
    if not lod:
        scout_details(m)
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
            top = face((0, 0, 0.0115), (0, 0, 1), (0, 1, 0))
            with ink(bm, "#132750"):  # 副翼與面板的縫
                for x0, y0, x1, y1 in ((0.14, -0.3, 0.47, -0.42), (0.3, -0.13, 0.3, -0.41), (0.4, -0.25, 0.4, -0.45), (0.14, 0.02, 0.14, -0.35)):
                    u, v = Vector((side * x0, y0, 0.0118)), Vector((side * x1, y1, 0.0118))
                    rect(bm, face((u + v) / 2, (0, 0, 1), (v - u).normalized()), 0.004, (v - u).length)
            with ink(bm, DARK):  # 副翼的致動器、翼下掛架
                for x, y in ((0.2, -0.31), (0.36, -0.37)):
                    cbox(bm, (0.012, 0.07, 0.014), trs((side * x, y, 0.012)), 0.004)
                cbox(bm, (0.014, 0.15, 0.03), trs((side * 0.27, -0.24, -0.022)), 0.004)
                loft(bm, [(-0.11, 0.003, 0.003, -0.048, side * 0.27), (-0.15, 0.014, 0.014, -0.048, side * 0.27), (-0.33, 0.014, 0.014, -0.048, side * 0.27),
                          (-0.35, 0.008, 0.008, -0.048, side * 0.27)], 8)
            with ink(bm, "#C07A22"):  # 翼尖的警示色塊
                rect(bm, top @ trs((side * 0.485, -0.405, 0.0004)), 0.03, 0.055)
            label(bm, face((side * 0.215, -0.235, 0.0165), (0, 0, 1), (0, 1, 0)), "07", 0.05, "#1B2A4C")
            s = mark(bm)
            box(bm, (0.02, 0.03, 0.02), trs((side * 0.52, -0.29, 0.0)))
            paint(bm, s, RED if side < 0 else GREEN, glow=True)
        m.mesh(bm, WING, parent=p)
    bm = bmesh.new()  # 雙噴口
    for dx in (-0.07, 0.07):
        if lod:
            cyl(bm, 0.04, 0.052, 0.1, 6, trs((dx, -0.47, 0.0)) @ AXIS_Y, caps=False)
        else:
            bell(bm, 0.05, 0.11, (dx, -0.545, 0.004), 16, GREY, blades=8)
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
def tender_details(m):
    """油罐的艙門／格柵／管線／編號／鉚釘、駕駛艙窗框、對接環、姿態噴嘴、後段散熱鰭片、加油臂座。"""
    bm = bmesh.new()

    def tank(y, a, lift=0.0, up=(0, 1, 0)):  # 油罐表面（半徑照 tender() 的截面內插）
        r = 0.54 - 0.04 * ((y + 0.15) / 0.27) ** 2
        return on_loft(y, a, r, r, slope=-2 * 0.04 * (y + 0.15) / 0.27 ** 2, lift=lift, up=up)

    with ink(bm, GREY):  # 三道箍上的螺栓
        for y, r in ((0.12, 0.512), (-0.15, 0.552), (-0.42, 0.512)):
            studs(bm, [on_loft(y, TAU * k / 20, r, r) for k in range(20)], 0.007, 0.005)
    for a_, y in ((2.15, -0.285), (0.62, -0.285), (3.6, 0.02)):
        hatch(bm, tank(y, a_), 0.13, 0.15, "#CCD3DC", 0.012)
    for a_ in (1.85, 1.29):  # 罐頂兩塊散熱格柵
        grille(bm, tank(0.045, a_), 0.12, 0.085, 5, STEEL, t=0.014, frame=0.01)
    grille(bm, tank(-0.285, 2.62), 0.14, 0.12, 6, STEEL, t=0.014, frame=0.01)
    grille(bm, tank(-0.285, 5.8), 0.14, 0.12, 6, STEEL, t=0.014, frame=0.01)
    for a_ in (3.0, 0.14):  # 編號與色塊
        label(bm, tank(-0.285, a_, 0.0035, (0, 0, 1)), "T-12", 0.075, WING)
        with ink(bm, WING):
            for k in range(3):
                rect(bm, tank(0.06, a_ - 0.12 + k * 0.05, 0.003, (0, 0, 1)), 0.05, 0.014)
    # 罐身的管線：順著罐弧走、有管夾與閥
    for a_, r_, c in ((2.36, 0.017, GREY), (2.42, 0.009, "#8A4A2C"), (0.95, 0.017, GREY), (4.75, 0.02, GREY)):
        with ink(bm, c):
            pipe(bm, [tank(y, a_, 0.02 if abs(y + 0.17) < 0.36 else -0.01).translation for y in (0.2, 0.17, 0.06, -0.06, -0.24, -0.36, -0.47, -0.51)], r_, 6)
    with ink(bm, DARK):
        for a_ in (2.39, 0.95, 4.75):
            for y in (0.03, -0.24, -0.35):
                cbox(bm, (0.06, 0.022, 0.034), tank(y, a_, 0.015), 0.005)
    with ink(bm, "#A83A32"):  # 閥的手輪
        for a_ in (2.36, 0.95):
            soften(bm, torus(bm, 0.022, 0.005, 10, 4, tank(-0.08, a_, 0.052)))
    with ink(bm, DARK):  # 罐頂的扶手梯
        for dx in (-0.05, 0.05):
            pipe(bm, [tank(y, math.pi / 2 + dx / 0.54, h).translation for y, h in ((-0.2, 0.0), (-0.2, 0.03), (-0.38, 0.03), (-0.38, 0.0))], 0.005, 4)
        for k in range(4):
            y = -0.225 - k * 0.045
            strut(bm, tank(y, math.pi / 2 - 0.09, 0.03).translation, tank(y, math.pi / 2 + 0.09, 0.03).translation, 0.004)
    # 駕駛艙：窗框、艙門、扶手、編號；機鼻對接環的爪與導軌
    with ink(bm, DARK):
        for y, rx, rz, zo in ((0.81, 0.105, 0.0625, 0.0975), (0.7, 0.15, 0.075, 0.13), (0.6, 0.15, 0.0625, 0.1525)):
            pipe(bm, [on_loft(y, 0.1 + 2.94 * k / 9, rx, rz, 2.4, zo, lift=0.002).translation for k in range(10)], 0.0045, 4)
        pipe(bm, [(0, 0.86, 0.131), (0, 0.76, 0.191), (0, 0.64, 0.221), (0, 0.56, 0.211)], 0.0045, 4)
        for k in range(3):
            a_ = TAU * k / 3 + math.pi / 2
            box(bm, (0.03, 0.06, 0.014), trs((0, 0.965, 0.02)) @ Matrix.Rotation(a_, 4, "Y") @ trs((0.1, 0, 0), (0, 0, 0.5)))
    with ink(bm, GREY):
        studs(bm, [on_loft(0.46, TAU * k / 20, 0.22, 0.17, 3.0, 0.04) for k in range(20)], 0.005, 0.004)
    for side in (-1, 1):
        a_ = 0.0 if side > 0 else math.pi
        hatch(bm, on_loft(0.6, a_ - side * 0.35, 0.207, 0.157, 3.0, 0.04, slope=-0.1), 0.07, 0.09, "#7C8798", 0.006)
        grille(bm, on_loft(0.72, a_ - side * 0.2, 0.18, 0.135, 3.0, 0.037, slope=-0.36), 0.05, 0.05, 4, STEEL, t=0.007)
        with ink(bm, GREY):  # 四向姿態噴嘴
            c = Vector((side * 0.235, 0.44, 0.1))
            cbox(bm, (0.045, 0.055, 0.045), trs(c), 0.007)
            for d in ((side, 0, 0), (0, 0, 1), (0, 1, 0)):
                soften(bm, lathe(bm, [(0.007, 0.018), (0.013, 0.042), (0.005, 0.03)], 7, face(c, d, (0, 0.3, 1) if d[1] == 0 else (0, 0, 1))))
        # 副油罐：箍、接頭、供油管
        with ink(bm, DARK):
            for y in (-0.15, -0.45):
                band(bm, y, 0.14, 0.14, 0.022, 0.009, 18, zo=-0.2, xo=side * 0.74)
            lathe(bm, [(0.05, 0.0), (0.05, 0.02), (0.03, 0.03), (0.03, 0.05)], 10, face((side * 0.74, 0.005, -0.2), (0, 1, 0)))
        with ink(bm, GREY):
            pipe(bm, [(side * 0.74, 0.04, -0.2), (side * 0.74, 0.075, -0.2), (side * 0.68, 0.1, -0.17), (side * 0.5, 0.1, -0.1)], 0.016, 6)
        label(bm, on_loft(-0.225, a_ + side * 0.35, 0.142, 0.142, zo=-0.2, xo=side * 0.74, up=(0, 0, 1)), "02", 0.05, WING)
    # 後段：散熱鰭片、設備箱、管束
    with ink(bm, "#4A5568"):
        for k in range(20):
            a_ = TAU * k / 20
            soften(bm, xform(bm, plate(bm, [(-0.67, 0.2), (-0.86, 0.2), (-0.86, 0.285), (-0.7, 0.32)], 0.008, axis="x"), Matrix.Rotation(a_, 4, "Y")))
    with ink(bm, GREY):
        soften(bm, torus(bm, 0.255, 0.012, 24, 4, trs((0, -0.875, 0)) @ AXIS_Y))
        for i in range(4):
            a_ = TAU * i / 4
            d = Vector((math.cos(a_), 0, math.sin(a_)))
            pipe(bm, [d * 0.3 + Vector((0, -0.62, 0)), d * 0.34 + Vector((0, -0.7, 0)), d * 0.3 + Vector((0, -0.88, 0)), d * 0.12 + Vector((0, -0.93, 0))], 0.014, 6)
    # 加油臂座：警示斜紋、關節、油管
    hazard(bm, face((0.45, 0.1, 0.302), (0, 0, 1), (0, 1, 0)), 0.1, 0.06, 5)
    hazard(bm, face((0.5, 0.42, 0.351), (0, 0, 1), (1, 0, 0)), 0.18, 0.03, 6)
    with ink(bm, GREY):
        for y in (0.04, 0.3, 0.58):
            soften(bm, torus(bm, 0.052, 0.009, 12, 4, trs((0.5, y, 0.3)) @ AXIS_Y))
    with ink(bm, "#8A4A2C"):
        pipe(bm, [(0.42, 0.0, 0.26), (0.44, 0.05, 0.36), (0.46, 0.2, 0.36), (0.465, 0.56, 0.345)], 0.01, 5)
    m.mesh(bm, DARK)


def tender(lod=False):
    m = Model(name("Tender", lod), merged=lod)
    n = 8 if lod else 28
    tank = [(0.36, 0.12, 0.12), (0.3, 0.36, 0.36), (0.12, 0.5, 0.5), (-0.15, 0.54, 0.54), (-0.42, 0.5, 0.5), (-0.6, 0.36, 0.36), (-0.68, 0.2, 0.2)]
    if not lod:
        tank = [(y, r, r) for y, r in ((0.37, 0.16), (0.345, 0.27), (0.3, 0.36), (0.225, 0.44), (0.12, 0.5), (-0.15, 0.54), (-0.42, 0.5),
                                      (-0.525, 0.44), (-0.6, 0.36), (-0.65, 0.27), (-0.68, 0.2))]
    bm = bmesh.new()  # 主油罐（膠囊形）＋駕駛艙
    loft(bm, tank, n)
    if not lod:
        s = mark(bm)  # 油罐的箍、縱向的管路
        for y, r in ((0.12, 0.5), (-0.15, 0.54), (-0.42, 0.5)):
            band(bm, y, r, r, 0.035, 0.012, n)
        paint(bm, s, DARK)
        s = mark(bm)  # 油罐上的警示色帶（琥珀）
        band(bm, -0.02, 0.535, 0.535, 0.05, 0.004, n)
        paint(bm, s, "#D99A3A")
    m.mesh(bm, HULL)
    if not lod:
        tender_details(m)
    bm = bmesh.new()  # 駕駛艙
    loft(bm, [(0.92, 0.04, 0.035, 0.02), (0.84, 0.13, 0.1, 0.03), (0.66, 0.2, 0.15, 0.04), (0.46, 0.22, 0.17, 0.04), (0.34, 0.2, 0.16, 0.03)], 8 if lod else 20, power=3.0)
    if not lod:
        s = mark(bm)
        loft(bm, [(0.86, 0.07, 0.05, 0.08), (0.76, 0.14, 0.075, 0.115), (0.64, 0.16, 0.075, 0.145), (0.56, 0.14, 0.05, 0.16)], 16, power=2.4)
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
            bell(bm, 0.062, 0.15, (at[0], -1.0, at[2]), 12, GREY, blades=6)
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
            xform(bm, capsule(bm, 0.14, 0.62, 18, rings=4), trs((side * 0.74, -0.3, -0.2)))
            s = mark(bm)
            band(bm, -0.3, 0.14, 0.14, 0.03, 0.006, 18, zo=-0.2, xo=side * 0.74)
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


# ───────────────────────── PadTug：發射平台的地勤牽引車，0.7（沒有 clip，合併網格） ─────────────────────────
# 履帶底盤（履帶最低點＝z 0）＋偏左的駕駛艙＋右側引擎艙＋車尾絞盤與折疊吊臂。
# 警示燈在 (0.08, −0.08, 0.29)：場景的光暈（src/life/scene/residents/ships.ts）對著這一點，不要移。
OCHRE, BONE, RUBBER, CONSOLE = "#B8701C", "#AEB6C0", "#1A1F29", "#4A3416"


def belt_outline(circles, count):
    """幾個輪子（y, z, r）外面繃一圈履帶：凸包後等距重新取樣，回傳 [(y, z)]（逆時針）。"""
    pts = sorted({(round(y + r * math.cos(TAU * i / 20), 5), round(z + r * math.sin(TAU * i / 20), 5)) for y, z, r in circles for i in range(20)})

    def half(seq):
        out = []
        for p in seq:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]

    hull = half(pts) + half(list(reversed(pts)))
    segs = [(a, b, math.dist(a, b)) for a, b in zip(hull, hull[1:] + hull[:1])]
    total = sum(g[2] for g in segs)
    out = []
    for k in range(count):
        d = total * k / count
        for a, b, ln in segs:
            if d <= ln:
                out.append((a[0] + (b[0] - a[0]) * d / ln, a[1] + (b[1] - a[1]) * d / ln))
                break
            d -= ln
    return out


def track(bm, side):
    x, w, n = side * 0.143, 0.058, 32
    road = [(y, 0.0405, 0.026) for y in (0.135, 0.07, 0.005, -0.06, -0.125)]
    ends = [(0.215, 0.07, 0.036), (-0.215, 0.07, 0.036)]
    line = belt_outline(road + ends, n)
    with ink(bm, RUBBER):  # 帶子
        rings = []
        for off, dx in ((0.0, -w / 2), (0.009, -w / 2), (0.009, w / 2), (0.0, w / 2)):
            ring = []
            for i, (y, z) in enumerate(line):
                a, b = line[i - 1], line[(i + 1) % n]
                t = Vector((b[0] - a[0], b[1] - a[1])).normalized()
                ring.append(bm.verts.new((x + dx, y + t.y * off, z - t.x * off)))
            rings.append(ring)
        for k in range(3):
            a, b = rings[k], rings[k + 1]
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((a[i], a[j], b[j], b[i]))
        soften(bm, [v for ring in rings for v in ring])
    with ink(bm, "#343B48"):  # 履帶板
        for i in range(n):
            (y0, z0), (y1, z1) = line[i], line[(i + 1) % n]
            t = Vector((0, y1 - y0, z1 - z0)).normalized()
            nrm = Vector((0, t.z, -t.y))
            slab(bm, (w + 0.004, 0.0155, 0.0055), face(Vector((x, (y0 + y1) / 2, (z0 + z1) / 2)) + nrm * 0.0088, nrm, t), 0.002)
    out = Matrix.Rotation(side * math.pi / 2, 4, "Y")
    with ink(bm, STEEL):  # 承重輪（輪面內凹、輪轂凸出）、惰輪與驅動輪
        for y, z, r in road:
            soften(bm, lathe(bm, [(r, 0.004), (r, 0.022), (r * 0.62, 0.014), (r * 0.3, 0.026)], 9, trs((x, y, z)) @ out))
        for y, z, r in ends:
            lathe(bm, [(r, 0.004), (r, 0.024), (r * 0.76, 0.012), (r * 0.4, 0.012), (r * 0.34, 0.028)], 12, trs((x, y, z)) @ out)
    with ink(bm, GREY):  # 輪輻、懸吊搖臂
        for y, z, r in ends:
            for k in range(5):
                box(bm, (0.01, r * 0.44, 0.007), trs((x + side * 0.016, y, z)) @ Matrix.Rotation(TAU * k / 5, 4, "X") @ trs((0, r * 0.57, 0)))
        for y, z, r in road[:-1]:
            strut(bm, (x + side * 0.0265, y, z), (x + side * 0.0265, y - 0.034, 0.08), 0.005, 4)


def pad_tug():
    m = Model("PadTug", merged=True)
    bm = bmesh.new()
    for side in (-1, 1):
        track(bm, side)
    top = 0.13  # 車台面
    with ink(bm, DARK):  # 底盤：前低後平的楔形車體
        plate(bm, [(-0.262, 0.05), (0.2, 0.036), (0.262, 0.066), (0.25, 0.112), (0.2, top), (-0.262, top)], 0.226, axis="x")
    with ink(bm, OCHRE):  # 履帶上的翼子板（前後往下折）與側裙
        for side in (-1, 1):
            x = side * 0.147
            cbox(bm, (0.07, 0.41, 0.009), trs((x, 0, 0.129)), 0.003)
            cbox(bm, (0.07, 0.055, 0.007), trs((x, 0.226, 0.117), (-0.55, 0, 0)), 0.003)
            cbox(bm, (0.07, 0.055, 0.007), trs((x, -0.226, 0.117), (0.55, 0, 0)), 0.003)
            cbox(bm, (0.006, 0.31, 0.026), trs((side * 0.181, 0.0, 0.115)), 0.002)
    for side in (-1, 1):  # 側裙：警示斜紋、編號、螺栓
        hazard(bm, face((side * 0.184, -0.09, 0.115), (side, 0, 0)), 0.11, 0.019, 6)
        label(bm, face((side * 0.1846, 0.085, 0.115), (side, 0, 0)), "T-04", 0.017, "#F2F5F8")
        with ink(bm, DARK):
            studs(bm, [face((side * 0.184, y, 0.115), (side, 0, 0)) for y in (0.145, 0.03, -0.018)], 0.003, 0.002)
    # 前推板：橡膠護條＋警示斜紋＋兩盞大燈
    with ink(bm, STEEL):
        cbox(bm, (0.3, 0.016, 0.05), trs((0, 0.29, 0.068)), 0.005)
        for x in (-0.085, 0.085):
            box(bm, (0.03, 0.06, 0.022), trs((x, 0.258, 0.066)))
    with ink(bm, RUBBER):
        for x in (-0.125, 0.125):
            box(bm, (0.034, 0.014, 0.054), trs((x, 0.301, 0.068)))
    hazard(bm, face((0, 0.298, 0.068), (0, 1, 0)), 0.2, 0.034, 8)
    with ink(bm, DARK):
        for x in (-0.09, 0.09):
            lathe(bm, [(0.019, -0.03), (0.021, 0.0), (0.017, 0.004), (0.015, -0.003)], 10, face((x, 0.262, 0.112), (0, 1, 0)))
    with ink(bm, WARM, glow=True):
        for x in (-0.09, 0.09):
            lathe(bm, [(0.015, -0.003), (0.008, 0.002)], 10, face((x, 0.262, 0.112), (0, 1, 0)))

    # 駕駛艙（偏左）：斜的擋風玻璃，玻璃裡是儀表的微光
    cx, cw = -0.05, 0.136
    prof = [(0.036, top), (0.212, top), (0.23, 0.16), (0.184, 0.232), (0.168, 0.24), (0.05, 0.24), (0.036, 0.23)]
    with ink(bm, BONE):
        v = plate(bm, prof, cw, axis="x")
        xform(bm, v, trs((cx, 0, 0)))
        cbox(bm, (cw + 0.012, 0.13, 0.008), trs((cx, 0.114, 0.243)), 0.003)  # 車頂板（帶簷）
        cbox(bm, (0.05, 0.05, 0.016), trs((cx - 0.025, 0.08, 0.253)), 0.004)  # 空調箱
    d = Vector((0, 0.23 - 0.184, 0.16 - 0.232))
    wind = face((cx, 0.207, 0.196), Vector((0, 0.072, 0.046)), Vector((0, -0.046, 0.072)))
    with ink(bm, DARK):  # 窗框
        slab(bm, (cw - 0.006, d.length - 0.004, 0.003), wind, 0.001)
        for side in (-1, 1):
            f = face((cx + side * cw / 2, 0, 0), (side, 0, 0))
            q = [(0.118, 0.165), (0.213, 0.165), (0.18, 0.226), (0.118, 0.226)]
            decal(bm, f @ trs((0, 0, 0.0008)), [(side * y, z) for y, z in (q if side > 0 else reversed(q))])
            q = [(0.05, 0.165), (0.106, 0.165), (0.106, 0.226), (0.05, 0.226)]
            decal(bm, f @ trs((0, 0, 0.0008)), [(side * y, z) for y, z in (q if side > 0 else reversed(q))])
    with ink(bm, GLASS):
        for x in (-0.0325, 0.0325):
            rect(bm, wind @ trs((0, 0, 0.0036)), 0.058, d.length - 0.014, x)
        for side in (-1, 1):
            f = face((cx + side * cw / 2, 0, 0), (side, 0, 0)) @ trs((0, 0, 0.0016))
            for q in ([(0.122, 0.169), (0.207, 0.169), (0.178, 0.222), (0.122, 0.222)], [(0.054, 0.169), (0.102, 0.169), (0.102, 0.222), (0.054, 0.222)]):
                decal(bm, f, [(side * y, z) for y, z in (q if side > 0 else reversed(q))])
    with ink(bm, CONSOLE, glow=True):  # 艙內的微光：玻璃下緣一條
        for x in (-0.0325, 0.0325):
            rect(bm, wind @ trs((0, 0, 0.0042)), 0.052, 0.02, x, -0.024)
        for side in (-1, 1):
            f = face((cx + side * cw / 2, 0, 0), (side, 0, 0)) @ trs((0, 0, 0.0022))
            rect(bm, f, 0.07, 0.014, side * 0.161, 0.179)
            rect(bm, f, 0.04, 0.014, side * 0.078, 0.179)
    with ink(bm, WARM, glow=True):  # 儀表的小燈、車頂燈條
        for x in (-0.045, -0.036, 0.02):
            rect(bm, wind @ trs((0, 0, 0.0048)), 0.006, 0.004, x, -0.026)
        for k in range(4):
            slab(bm, (0.022, 0.01, 0.006), face((cx - 0.042 + k * 0.028, 0.1795, 0.251), (0, 1, 0)), 0.002)
    with ink(bm, DARK):  # 車頂燈座、後照鏡、門把、踏階、雨刷
        box(bm, (0.12, 0.016, 0.016), trs((cx, 0.171, 0.251)))
        for side in (-1, 1):
            strut(bm, (cx + side * cw / 2, 0.2, 0.2), (cx + side * (cw / 2 + 0.024), 0.212, 0.206), 0.003)
            box(bm, (0.012, 0.006, 0.028), trs((cx + side * (cw / 2 + 0.026), 0.213, 0.2)))
        box(bm, (0.006, 0.022, 0.005), trs((cx - cw / 2 - 0.002, 0.112, 0.156)))
        box(bm, (0.03, 0.05, 0.005), trs((-0.192, 0.165, 0.085)))
        strut(bm, wind @ Vector((-0.05, -0.036, 0.007)), wind @ Vector((-0.012, 0.016, 0.007)), 0.0018)
    # 引擎艙（右側）：前面與頂面的散熱格柵、排氣管
    with ink(bm, OCHRE):
        cbox(bm, (0.082, 0.19, 0.056), trs((0.068, 0.125, 0.156)), 0.008)
    grille(bm, face((0.068, 0.2202, 0.156), (0, 1, 0)), 0.06, 0.036, 4, STEEL, t=0.006, frame=0.005)
    grille(bm, face((0.068, 0.145, 0.1842), (0, 0, 1), (0, 1, 0)), 0.056, 0.08, 6, STEEL, t=0.006, frame=0.005)
    hatch(bm, face((0.1092, 0.14, 0.157), (1, 0, 0)), 0.09, 0.034, "#C98230", 0.004)
    with ink(bm, STEEL):
        pipe(bm, [(0.094, 0.05, 0.17), (0.094, 0.05, 0.232), (0.094, 0.036, 0.25)], 0.0085, 8)
        lathe(bm, [(0.0125, 0.0), (0.0125, 0.034)], 8, trs((0.094, 0.05, 0.19)))
    # 防滾架：警示燈、工作燈
    with ink(bm, DARK):
        pipe(bm, [(-0.1, -0.012, top), (-0.1, -0.012, 0.258), (0.1, -0.012, 0.258), (0.1, -0.012, top)], 0.0065, 6)
        strut(bm, (-0.1, -0.012, 0.194), (0.1, -0.012, 0.194), 0.005)
        for x in (-0.05, 0.0, 0.05):
            strut(bm, (x, -0.012, 0.194), (x, -0.012, 0.258), 0.0035)
        pipe(bm, [(0.08, -0.012, 0.258), (0.08, -0.08, 0.262), (0.08, -0.08, 0.272)], 0.005, 6)
        lathe(bm, [(0.019, 0.0), (0.019, 0.008), (0.015, 0.01)], 10, trs((0.08, -0.08, 0.268)))
        lathe(bm, [(0.013, 0.0), (0.009, 0.006)], 8, trs((0.08, -0.08, 0.303)))
    with ink(bm, "#FFB547", glow=True):
        lathe(bm, [(0.0145, 0.0), (0.0155, 0.022), (0.012, 0.028)], 10, trs((0.08, -0.08, 0.277)))
    # 絞盤：滾筒＋兩片輪緣＋鋼索
    lie = Matrix.Rotation(math.pi / 2, 4, "Y")
    with ink(bm, "#4A4338"):
        lathe(bm, [(0.02, 0.0)] + [(0.0235 if k % 2 else 0.021, 0.006 + k * 0.01) for k in range(8)] + [(0.02, 0.08)], 8, trs((-0.005, -0.062, 0.162)) @ lie, cap=False)
    with ink(bm, STEEL):
        for x in (-0.008, 0.086):
            lathe(bm, [(0.004, -0.006), (0.032, -0.006), (0.034, 0.0), (0.032, 0.006), (0.004, 0.006)], 12, trs((x, -0.062, 0.165)) @ lie)
        cbox(bm, (0.032, 0.05, 0.044), trs((-0.03, -0.062, 0.153)), 0.005)
        pipe(bm, [(0.04, -0.085, 0.158), (0.04, -0.3, 0.105)], 0.003, 4)
    # 吊臂（左後）：轉台、兩段箱形臂、油壓缸、吊鉤
    bx = -0.062
    with ink(bm, DARK):
        lathe(bm, [(0.04, 0.0), (0.04, 0.012), (0.03, 0.016), (0.026, 0.05), (0.018, 0.056)], 12, trs((bx, -0.165, top)))
        for dx in (-0.017, 0.017):
            box(bm, (0.008, 0.044, 0.056), trs((bx + dx, -0.165, 0.202)))
    a, b, c = Vector((bx, -0.168, 0.21)), Vector((bx, -0.052, 0.345)), Vector((bx, -0.33, 0.33))

    def beam(p, q, h0, h1, w):
        t = (q - p).normalized()
        up = Vector((1, 0, 0)).cross(t)
        ring = [[bm.verts.new(o + Vector((sx * w / 2, 0, 0)) + up * sz * h / 2) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for o, h in ((p, h0), (q, h1))]
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((ring[0][i], ring[0][j], ring[1][j], ring[1][i]))
        bm.faces.new(ring[0])
        bm.faces.new(list(reversed(ring[1])))

    with ink(bm, OCHRE):
        beam(a, b, 0.034, 0.026, 0.02)
        beam(b + Vector((0, 0.012, 0.0)), b.lerp(c, 0.62), 0.026, 0.02, 0.019)
    with ink(bm, GREY):
        beam(b.lerp(c, 0.6), c, 0.014, 0.012, 0.012)  # 伸縮段
        strut(bm, a.lerp(b, 0.2) + Vector((0, -0.026, 0.0)), b.lerp(c, 0.16) + Vector((0, 0.0, -0.014)), 0.0045, 6)  # 油壓桿
        strut(bm, (bx, -0.205, 0.158), a.lerp(b, 0.36) + Vector((0, -0.014, 0.012)), 0.0045, 6)
    with ink(bm, DARK):
        strut(bm, a.lerp(b, 0.2) + Vector((0, -0.026, 0.0)), a.lerp(b, 0.62) + Vector((0, -0.036, 0.004)), 0.008, 6)
        for p, r in ((a, 0.014), (b, 0.015), (c, 0.009)):
            soften(bm, lathe(bm, [(0.002, -0.019), (r, -0.019), (r, 0.019), (r * 0.5, 0.022)], 8, trs(p) @ lie))
        strut(bm, c, c + Vector((0, 0, -0.085)), 0.0016, 4)
        box(bm, (0.014, 0.014, 0.022), trs(c + Vector((0, 0, -0.09))))
        pipe(bm, [c + Vector(v) for v in ((0, 0, -0.1), (0, 0.0, -0.112), (0, -0.01, -0.12), (0, -0.017, -0.11))], 0.0032, 5)
        pipe(bm, [(bx + 0.02, -0.14, 0.15), (bx + 0.024, -0.12, 0.25), (bx + 0.014, -0.06, 0.325), (bx + 0.013, -0.12, 0.352), (bx + 0.012, -0.2, 0.35)], 0.003, 5)  # 油管
    hazard(bm, face(b.lerp(c, 0.5) + Vector((0.0098, 0, 0)), (1, 0, 0), (0, 0, 1)), 0.04, 0.013, 4, t=0.001)
    hazard(bm, face(b.lerp(c, 0.5) + Vector((-0.0098, 0, 0)), (-1, 0, 0), (0, 0, 1)), 0.04, 0.013, 4, t=0.001)
    # 右側台面：工具箱、氣瓶、護欄、管線
    hatch(bm, face((0.075, -0.2, 0.171), (0, 0, 1), (1, 0, 0)), 0.082, 0.04, BONE, 0.004)
    with ink(bm, BONE):
        cbox(bm, (0.052, 0.1, 0.042), trs((0.075, -0.2, 0.15)), 0.005)
    with ink(bm, "#8C2F2A"):
        lathe(bm, [(0.003, -0.004), (0.011, 0.0), (0.011, 0.05), (0.004, 0.058)], 8, trs((0.03, -0.13, top)))
    with ink(bm, GREY):  # 護欄
        for side in (-1, 1):
            x = side * 0.172
            pipe(bm, [(x, -0.025, 0.132), (x, -0.025, 0.186), (x, -0.235, 0.186), (x, -0.25, 0.132)], 0.0035, 5)
            strut(bm, (x, -0.028, 0.16), (x, -0.24, 0.16), 0.0028)
            for y in (-0.095, -0.165):
                strut(bm, (x, y, 0.132), (x, y, 0.186), 0.0028)
    with ink(bm, "#8A4A2C"):  # 銅色的管線：引擎 → 轉台
        pipe(bm, [(0.12, 0.09, 0.14), (0.12, -0.03, 0.14), (0.112, -0.12, 0.14), (0.01, -0.165, 0.14), (-0.03, -0.165, 0.14)], 0.0045, 5)
    with ink(bm, RUBBER):
        pipe(bm, [(0.13, 0.06, 0.138), (0.13, -0.04, 0.138), (0.125, -0.24, 0.138)], 0.004, 5)
    # 車尾：警示斜紋保桿、拖鉤、尾燈
    with ink(bm, STEEL):
        cbox(bm, (0.28, 0.016, 0.036), trs((0, -0.272, 0.1)), 0.004)
        cbox(bm, (0.036, 0.06, 0.02), trs((0, -0.3, 0.068)), 0.004)
        lathe(bm, [(0.01, -0.01), (0.02, -0.01), (0.022, 0.0), (0.02, 0.01), (0.01, 0.01), (0.01, -0.01)], 10, trs((0, -0.336, 0.068)), cap=False)
    hazard(bm, face((0, -0.28, 0.1), (0, -1, 0)), 0.18, 0.024, 7)
    with ink(bm, RED, glow=True):
        for x in (-0.115, 0.115):
            slab(bm, (0.03, 0.013, 0.005), face((x, -0.28, 0.1), (0, -1, 0)), 0.002)
    with ink(bm, "#FFB547", glow=True):  # 側面的標識燈
        for side in (-1, 1):
            for y in (0.19, -0.185):
                slab(bm, (0.018, 0.007, 0.004), face((side * 0.182, y, 0.129), (side, 0, 0)), 0.001)
    m.mesh(bm, DARK)
    m.finish(PAD_TUG)


for lod in (False, True):
    hauler(lod)
    scout(lod)
    tender(lod)
    ark(lod)
pad_tug()
export(clips, "ships")
