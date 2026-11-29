"""外星生物 pack（LIFE.md §2.3、§3.2）：Whale（＋_LOD1）、Jelly（＋_LOD1）、Pip。

    blender -b -P tools/blender/life/creatures.py -- <輸出資料夾>      → creatures.raw.glb

全部是**剛體分段**＋樞紐空節點，不用骨架蒙皮。星鯨、皮普頭朝 Blender +Y；水母往 +Z 漂（傘頂朝上）。
"""
import math
import os
import sys

import bmesh

sys.path.insert(0, os.path.dirname(__file__))
from kit import (mark, AXIS_Y, CYAN, DARK, FPS, TAU, Anim, Model, begin, box, cyl, export, ico, loft, mix_hex,  # noqa: E402
                 paint, paint_by, plate, sphere, torus, trs, wave, xform)
from mathutils import Matrix  # noqa: E402

clips = begin()
VIOLET = "#9B7BFF"


def ease(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


# ───────────────────────── Whale：星鯨，長 10 ─────────────────────────
# 身體的截面：(y, 半寬, 半高, z 偏移)，頭在 +Y
PROFILE = [(5.0, 0.2, 0.16, 0.05), (4.7, 0.62, 0.5, 0.05), (4.1, 1.0, 0.82, 0.04), (3.2, 1.2, 1.0, 0.0), (2.2, 1.28, 1.08, 0.0),
           (1.0, 1.24, 1.04, 0.0), (-0.2, 1.08, 0.94, 0.02), (-1.4, 0.86, 0.76, 0.05), (-2.4, 0.6, 0.56, 0.1), (-3.2, 0.4, 0.38, 0.14),
           (-3.9, 0.24, 0.25, 0.18), (-4.45, 0.13, 0.15, 0.2)]
CUTS = [5.0, 3.2, 1.6, 0.0, -1.6, -3.2, -4.45]  # Head／Body1／Body2／Body3／Tail1／Tail2
SKIN_TOP, SKIN_BELLY = "#2A3270", "#6E73C8"


def profile(y):
    for (y0, *a), (y1, *b) in zip(PROFILE, PROFILE[1:]):
        if y1 <= y <= y0:
            t = (y0 - y) / (y0 - y1)
            return [p + (q - p) * t for p, q in zip(a, b)]
    return PROFILE[0][1:] if y > PROFILE[0][0] else PROFILE[-1][1:]


def whale_segment(bm, y0, y1, n, rings, first=False, last=False):
    """y0 > y1。兩端各多伸出一小段圓頭，關節彎的時候不會露縫。"""
    over = 0.2
    start = mark(bm)
    loft(bm, [(y0 + (y1 - y0) * i / rings, *profile(y0 + (y1 - y0) * i / rings)) for i in range(rings + 1)], n, power=2.2, caps=(first, last))
    # 端蓋另外建（不跟外表面共用頂點，平滑著色才不會在每個關節壓出一圈陰影）
    if not first:
        rx, rz, zo = profile(y0)
        loft(bm, [(y0 + over, rx * 0.6, rz * 0.6, zo), (y0, rx * 0.985, rz * 0.985, zo)], n, power=2.2, caps=(True, False))
    if not last:
        rx, rz, zo = profile(y1)
        loft(bm, [(y1, rx * 0.985, rz * 0.985, zo), (y1 - over, rx * 0.6, rz * 0.6, zo)], n, power=2.2, caps=(False, True))
    paint_by(bm, lambda co: mix_hex(SKIN_BELLY, SKIN_TOP, co.z / 1.4 + 0.55), start)


def whale_spots(bm, y0, y1, count, lod):
    for i in range(count):
        y = y0 + (y1 - y0) * (i + 0.5) / count
        rx, rz, zo = profile(y)
        for side in (-1, 1):
            a = -0.62  # 腹側偏下
            x, z = side * rx * math.cos(a) * 0.97, rz * math.sin(a) * 0.97 + zo
            r = 0.09 + 0.09 * min(rx, 1.0)
            if lod:
                box(bm, (r * 0.6, r * 2.2, r * 1.2), trs((x, y, z)))
            else:
                sphere(bm, r, 6, 4, trs((x, y, z), scale=(0.45, 1.5, 1.0)))


def whale(lod=False):
    m = Model("Whale" + ("_LOD1" if lod else ""), merged=lod)
    n = 8 if lod else 22
    rings = [2, 1, 1, 1, 1, 1] if lod else [5, 4, 4, 4, 4, 4]
    # 樞紐鏈：Rig（Body2 不動）→ 往前 Body1 → Head → Jaw；往後 Body3 → Tail1 → Tail2 → Fluke
    b1 = m.pivot("Body1Pivot", (0, 1.6, 0))
    head = m.pivot("HeadPivot", (0, 3.2, 0), parent=b1)
    jaw = m.pivot("JawPivot", (0, 3.45, -0.45), parent=head)
    b3 = m.pivot("Body3Pivot", (0, 0.0, 0))
    t1 = m.pivot("Tail1Pivot", (0, -1.6, 0.05), parent=b3)
    t2 = m.pivot("Tail2Pivot", (0, -3.2, 0.14), parent=t1)
    fluke = m.pivot("FlukePivot", (0, -4.3, 0.2), parent=t2)
    parents = [head, b1, m.rig, b3, t1, t2]
    for i, parent in enumerate(parents):
        bm = bmesh.new()
        whale_segment(bm, CUTS[i], CUTS[i + 1], n, rings[i], first=(i == 0), last=(i == 5))
        if i == 0:  # 眼睛、額頭的一道亮紋
            s = mark(bm)
            for side in (-1, 1):
                if lod:
                    box(bm, (0.08, 0.16, 0.12), trs((side * 0.86, 4.15, 0.22)))
                else:
                    sphere(bm, 0.11, 8, 5, trs((side * 0.86, 4.15, 0.22), scale=(0.5, 1, 1)))
            paint(bm, s, "#E9DDF7", glow=True)
        m.mesh(bm, SKIN_TOP, parent=parent)
        bm = bmesh.new()
        whale_spots(bm, CUTS[i] - (0.9 if i == 0 else 0.1), CUTS[i + 1] + 0.1, (1 if lod else 2) if i in (0, 5) else (2 if lod else 3), lod)
        m.mesh(bm, VIOLET, parent=parent, glow=True, part=f"Spots{i + 1}")
    bm = bmesh.new()  # 下顎
    loft(bm, [(4.92, 0.18, 0.08, -0.3), (4.5, 0.6, 0.2, -0.42), (3.9, 0.9, 0.28, -0.6), (3.45, 0.95, 0.25, -0.72)], 6 if lod else 14, power=2.2)
    m.mesh(bm, SKIN_BELLY, parent=jaw)
    bm = bmesh.new()  # 尾鰭（水平）
    pts = [(0, 0.35), (0.5, 0.1), (1.35, -0.55), (1.2, -0.85), (0.45, -0.5), (0, -0.38), (-0.45, -0.5), (-1.2, -0.85), (-1.35, -0.55), (-0.5, 0.1)]
    xform(bm, plate(bm, pts, 0.07), trs((0, -4.45, 0.2)))
    m.mesh(bm, SKIN_TOP, parent=fluke, smooth=False)
    fins = {}
    for tag, side in (("L", -1), ("R", 1)):  # 長胸鰭
        fins[tag] = m.pivot(f"Fin{tag}Pivot", (side * 1.05, 2.5, -0.5), parent=b1)
        bm = bmesh.new()
        pts = [(0, 0.35), (0.9, 0.2), (2.0, -0.5), (2.7, -1.35), (2.55, -1.6), (1.7, -1.15), (0.8, -0.6), (0, -0.4)]
        pts = [(side * x, y) for x, y in pts]
        xform(bm, plate(bm, pts, 0.08), trs((side * 1.05, 2.5, -0.5), (0, side * 0.35, 0)))
        m.mesh(bm, SKIN_BELLY, parent=fins[tag], smooth=False)
    bm = bmesh.new()  # 背鰭
    plate(bm, [(-0.9, 0.9), (-1.7, 0.75), (-2.0, 1.25), (-1.75, 1.3)], 0.06, axis="x")
    m.mesh(bm, SKIN_TOP, parent=b3, smooth=False)
    m.finish(840 if lod else 4200)
    if lod:
        return
    a = Anim(clips, m)

    def pose(clip, f, *, tail=0.0, lag=0.0, head_p=0.0, head_y=0.0, neck_y=0.0, jaw_open=0.0, fin=0.0, arch=0.0):
        """tail＝尾巴上下擺的相位（弧度）；arch＝整個身體拱起。繞 X 軸＝上下。"""
        s = math.sin
        a.key(clip, b3, f, rotation=(0.07 * s(tail) - arch * 0.5, 0, 0))
        a.key(clip, t1, f, rotation=(0.13 * s(tail - lag) - arch * 0.7, 0, 0))
        a.key(clip, t2, f, rotation=(0.2 * s(tail - 2 * lag) - arch * 0.8, 0, 0))
        a.key(clip, fluke, f, rotation=(0.3 * s(tail - 3 * lag), 0, 0))
        a.key(clip, b1, f, rotation=(-0.03 * s(tail + lag) + arch * 0.5, 0, neck_y))
        a.key(clip, head, f, rotation=(head_p + arch * 0.6, 0, head_y))
        a.key(clip, jaw, f, rotation=(-jaw_open, 0, 0))
        a.key(clip, fins["R"], f, rotation=(0, fin, 0.08 * fin))
        a.key(clip, fins["L"], f, rotation=(0, -fin, -0.08 * fin))

    N = 6 * FPS  # swim：6 秒循環
    for f in range(0, N + 1, 3):
        ph = TAU * f / N
        pose("swim", f, tail=ph, lag=0.7, head_p=0.025 * math.sin(ph + 0.9), fin=0.16 * math.sin(ph - 0.6))
    N = 4 * FPS  # sing：4 秒，不循環（張嘴、身體拱起，結尾回到靜止姿勢）
    for f in range(0, N + 1, 3):
        t = f / N
        env = ease(t / 0.25) * (1 - ease((t - 0.8) / 0.2))
        pose("sing", f, tail=TAU * t * 0.5, lag=0.7, arch=0.2 * env, jaw_open=0.42 * env * (0.85 + 0.15 * math.sin(TAU * t * 5)),
             fin=-0.3 * env)
    N = 29  # turn：1.2 秒，頭轉 30°（停在轉過去的姿勢）
    for f in range(0, N + 1, 2):
        e = ease(f / N)
        pose("turn", f, tail=0.6 * e, lag=0.7, neck_y=0.2 * e, head_y=0.32 * e, fin=0.1 * e)


# ───────────────────────── Jelly：光水母，傘徑 0.8 ─────────────────────────
def jelly(lod=False):
    m = Model("Jelly" + ("_LOD1" if lod else ""), merged=lod)
    n = 8 if lod else 14
    up = Matrix.Rotation(math.pi / 2, 4, "X")  # 放樣沿 +Y → 轉成沿 +Z
    bell = m.pivot("BellPivot", (0, 0, 0.0))
    bm = bmesh.new()  # 傘蓋（半透明，底部開口）
    steps = 3 if lod else 6
    st = [(0.3 * math.cos(math.pi / 2 * i / steps), max(0.4 * math.sin(math.pi / 2 * i / steps), 0.015), max(0.4 * math.sin(math.pi / 2 * i / steps), 0.015))
          for i in range(steps + 1)]
    st.append((-0.05, 0.35, 0.35))
    st.reverse()
    xform(bm, loft(bm, st, n, caps=(False, True)), up)
    paint_by(bm, lambda co: mix_hex("#5CE8FF", "#B9A8FF", co.z / 0.3))
    m.mesh(bm, "#B9A8FF", parent=bell, glass=True)
    bm = bmesh.new()  # 傘緣（發光）＋傘蓋裡的核心
    if lod:
        box(bm, (0.14, 0.14, 0.1), trs((0, 0, 0.12)))
    else:
        torus(bm, 0.385, 0.02, 14, 4, trs((0, 0, 0.0)))
        sphere(bm, 0.11, 8, 5, trs((0, 0, 0.13), scale=(1, 1, 0.8)))
    m.mesh(bm, CYAN, parent=bell, glow=True, part="Rim")
    tents = []
    count = 4 if lod else 5
    for i in range(count):
        ang = TAU * (i + 0.25) / count
        x, y = 0.2 * math.cos(ang), 0.2 * math.sin(ang)
        pa = m.pivot(f"T{i + 1}aPivot", (x, y, -0.02))
        pb = m.pivot(f"T{i + 1}bPivot", (x, y, -0.3), parent=pa)
        tents.append((pa, pb, ang))
        bm = bmesh.new()
        cyl(bm, 0.012, 0.022, 0.3, 4, trs((x, y, -0.16)), caps=lod)
        if lod:
            cyl(bm, 0.004, 0.012, 0.28, 4, trs((x, y, -0.44)), caps=False)
        m.mesh(bm, "#8FD8FF", parent=pa)
        if lod:
            continue
        bm = bmesh.new()
        cyl(bm, 0.005, 0.012, 0.28, 4, trs((x, y, -0.44)))
        s = mark(bm)
        ico(bm, 0.022, 1, trs((x, y, -0.59)))
        paint(bm, s, CYAN, glow=True)
        m.mesh(bm, "#8FD8FF", parent=pb)
    m.finish(180 if lod else 900)
    if lod:
        return
    a = Anim(clips, m)

    def pose(clip, f, squeeze, sway, k=1.0):
        """squeeze 0…1：傘蓋收縮；sway(i)：第 i 條觸手往外擺的角度。"""
        a.key(clip, bell, f, scale=((1 - 0.2 * squeeze) * k, (1 - 0.2 * squeeze) * k, (1 + 0.14 * squeeze) * k))
        for i, (pa, pb, ang) in enumerate(tents):
            w1, w2 = sway(i, 0), sway(i, 1)
            # 往外擺＝繞切線方向轉：切線 (−sin, cos)
            a.key(clip, pa, f, rotation=(-math.sin(ang) * w1, math.cos(ang) * w1, 0), scale=(k, k, k))
            a.key(clip, pb, f, rotation=(-math.sin(ang) * w2, math.cos(ang) * w2, 0))

    N = 3 * FPS  # pulse：3 秒循環。快收、慢放
    for f in range(0, N + 1, 2):
        ph = f / N

        def sq(p):
            p %= 1.0
            return ease(p / 0.22) if p < 0.22 else 1 - ease((p - 0.22) / 0.78)

        pose("pulse", f, sq(ph), lambda i, seg: 0.28 - 0.5 * sq(ph - 0.1 - 0.12 * seg - 0.03 * i))
    N = 12  # startle：0.5 秒縮成 60%（停在縮起來的姿勢）
    for f in range(0, N + 1):
        e = ease(f / 8)
        pose("startle", f, e, lambda i, seg: 0.28 - (0.75 + 0.3 * seg) * e, k=1 - 0.4 * e)


# ───────────────────────── Pip：皮普，直徑 0.45 ─────────────────────────
def pip():
    m = Model("Pip")
    bm = bmesh.new()
    sphere(bm, 0.2, 16, 10, trs(scale=(1.0, 1.05, 0.95)))
    paint_by(bm, lambda co: mix_hex("#C9B8FF", "#F4EEFF", co.z / 0.3 + 0.6))
    s = mark(bm)
    for side in (-1, 1):  # 兩片小鰭
        xform(bm, plate(bm, [(side * 0.15, 0.03), (side * 0.3, -0.06), (side * 0.27, -0.12), (side * 0.15, -0.07)], 0.02), trs((0, 0, -0.03)))
    paint(bm, s, "#9B7BFF")
    s = mark(bm)
    sphere(bm, 0.062, 10, 5, trs((0, 0.205, 0.02), scale=(1, 0.35, 1)))  # 瞳孔
    paint(bm, s, "#05080F")
    s = mark(bm)
    sphere(bm, 0.016, 6, 4, trs((-0.035, 0.228, 0.055)))  # 眼神光
    paint(bm, s, "#FFFFFF", glow=True)
    m.mesh(bm, "#E9DDF7")
    eye = m.pivot("EyePivot", (0, 0.17, 0.02))
    bm = bmesh.new()  # 大眼睛（發光的眼白）
    sphere(bm, 0.115, 12, 6, trs((0, 0.168, 0.02), scale=(1, 0.42, 1)))
    m.mesh(bm, CYAN, parent=eye, glow=True)
    ants = {}
    for tag, side in (("L", -1), ("R", 1)):
        ants[tag] = m.pivot(f"Antenna{tag}Pivot", (side * 0.075, 0.03, 0.17))
        bm = bmesh.new()
        xform(bm, cyl(bm, 0.006, 0.009, 0.13, 5), trs((side * 0.075, 0.03, 0.17), (0, side * 0.35, 0)) @ trs((0, 0, 0.065)))
        s = mark(bm)
        xform(bm, ico(bm, 0.022, 1), trs((side * 0.075, 0.03, 0.17), (0, side * 0.35, 0)) @ trs((0, 0, 0.14)))
        paint(bm, s, "#FFB547", glow=True)
        m.mesh(bm, "#9B7BFF", parent=ants[tag])
    tail = m.pivot("TailPivot", (0, -0.18, 0.0))
    bm = bmesh.new()
    cyl(bm, 0.012, 0.045, 0.13, 6, trs((0, -0.24, 0.0)) @ AXIS_Y)
    s = mark(bm)
    sphere(bm, 0.028, 6, 4, trs((0, -0.32, 0.0)))
    paint(bm, s, "#FFB547", glow=True)
    m.mesh(bm, "#C9B8FF", parent=tail)
    m.finish(700)
    a = Anim(clips, m)

    def pose(clip, f, *, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), ant=0.0, wag=0.0, eye_k=1.0):
        a.key(clip, m.rig, f, location=loc, rotation=rot, scale=scale)
        a.key(clip, ants["R"], f, rotation=(ant, ant * 0.5, 0))
        a.key(clip, ants["L"], f, rotation=(ant, -ant * 0.5, 0))
        a.key(clip, tail, f, rotation=(0, 0, wag))
        a.key(clip, eye, f, scale=(eye_k, 1, eye_k))

    N = 2 * FPS  # hover：2 秒循環
    for f in range(0, N + 1, 2):
        blink = 0.15 if 30 <= f <= 32 else 1.0
        pose("hover", f, loc=(0, 0, 0.03 * wave(f, N, 1)), rot=(0.05 * wave(f, N, 1, 0.25), 0.04 * wave(f, N, 1), 0),
             ant=0.18 * wave(f, N, 2, 0.1), wag=0.35 * wave(f, N, 2), eye_k=blink)
    N = 29  # peek：1.2 秒，往旁邊探頭再縮回來
    for f in range(0, N + 1):
        t = f / N
        e = math.sin(math.pi * ease(t))
        pose("peek", f, loc=(0.14 * e, 0.02 * e, 0.05 * e), rot=(0, 0.3 * e, -0.2 * e), ant=-0.3 * e, wag=0.2 * wave(f, N, 2), eye_k=1 + 0.15 * e)
    N = 10  # dash：0.4 秒，壓扁 → 彈出去（停在拉長、往前 0.9 的姿勢；程式接手把牠移出畫面）
    for f in range(0, N + 1):
        t = f / N
        if t < 0.4:
            k = ease(t / 0.4)
            pose("dash", f, loc=(0, -0.05 * k, 0), scale=(1 + 0.25 * k, 1 - 0.38 * k, 1 + 0.25 * k), ant=0.5 * k, eye_k=1.25)
        else:
            k = ease((t - 0.4) / 0.6)
            pose("dash", f, loc=(0, -0.05 + 0.95 * k, 0), scale=(1.25 - 0.5 * k, 0.62 + 0.9 * k, 1.25 - 0.5 * k), ant=0.5 + 0.4 * k, wag=0, eye_k=1.25)


for lod in (False, True):
    whale(lod)
    jelly(lod)
pip()
export(clips, "creatures")
