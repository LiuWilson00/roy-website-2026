"""MW-20 生態資產的共用積木（LIFE.md §3）。疊在 tools/blender/common.py 上面。

一個 pack（ships／creatures／locals）＝一個 glb，裡面很多個根節點，全部疊在原點：

    <Node>                空節點（程式用 getObjectByName 取；**不上動畫**，位置留給程式擺）
      <Node>_Rig          空節點（clip 的整體姿勢：晃、滾、壓扁）
        <Node>_Body       葉子網格：不動的部分全部合併成一個
        <Node>_<樞紐>      空節點（clip 動的關節），底下一個同名去掉 Pivot 的葉子網格
    <Node>_LOD1           空節點
      <Node>_LOD1_Body    葉子網格：整艘合併成一個（instancing 直接用）

幾何一律用「模型空間」座標寫（機頭朝 Blender +Y、+Z 上），掛到樞紐底下時 kit 會自己減掉樞紐的位置。

**材質只有兩個**（每多一個網格／材質，glb 的 JSON 就多 1KB 以上，pack 的大小上限放不下逐件分材質）：
  Life       不透明。顏色全部在頂點色 COLOR_0：rgb＝底色（線性），a＝1 是機身、a＝0 是**發光件**（rgb 是預設的發光色）
  LifeGlass  半透明（水母傘蓋這類），其餘同上
程式端用 src/assets3d/life 的 lifeMaterial() 讀這個約定（發光件換成區域強調色）。
IRIS 的零件（parts.py）不走這套：照 IRIS 本體用具名材質 Hull／Nacelle／Wing／Gunmetal／Glow*。
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from common import (FPS, Clips, box, cyl, empty, hex_linear, ico, material, obj_from_bmesh,  # noqa: E402,F401
                    out_dir, reset_scene, sphere, superellipsoid, torus, trs)

SHARP = math.radians(42)
HALF_PI = math.pi / 2
TAU = math.tau
AXIS_Y = Matrix.Rotation(-HALF_PI, 4, "X")  # 沿 Z 的形狀 → 沿 +Y
AXIS_X = Matrix.Rotation(HALF_PI, 4, "Y")   # 沿 Z 的形狀 → 沿 +X
CYAN = "#3DE8FF"

_mats = {}
REPORT = []  # (node, tris, limit)


def begin():
    reset_scene()
    _mats.clear()
    REPORT.clear()
    return Clips()


def mat(name, color="#808080", **kw):
    """同名材質整個 pack 共用一份。"""
    if name not in _mats:
        _mats[name] = material(name, color, **kw)
    return _mats[name]


def tris(bm):
    return sum(len(f.verts) - 2 for f in bm.faces)


# ───────────────────────── 形狀 ─────────────────────────

def loft(bm, stations, n=12, power=2.0, caps=(True, True)):
    """沿 +Y 的放樣。stations＝[(y, rx, rz)] 或 [(y, rx, rz, z 偏移)] 或再加 x 偏移；截面是超橢圓（power 越大越方）。"""
    rings = []
    for st in stations:
        y, rx, rz = st[:3]
        zo = st[3] if len(st) > 3 else 0.0
        xo = st[4] if len(st) > 4 else 0.0
        ring = []
        for i in range(n):
            a = TAU * i / n
            c, s = math.cos(a), math.sin(a)
            k = (abs(c) ** power + abs(s) ** power) ** (-1.0 / power)
            ring.append(bm.verts.new((c * k * rx + xo, y, s * k * rz + zo)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if caps[0]:
        bm.faces.new(rings[0])
    if caps[1]:
        bm.faces.new(list(reversed(rings[-1])))
    return [v for r in rings for v in r]


def capsule(bm, r, length, n=12, matrix=None, rings=3):
    """沿 +Y、中心在原點的膠囊（length 是總長）。"""
    half = max(length / 2 - r, 0.0)
    st = []
    for i in range(rings + 1):
        a = HALF_PI * i / rings
        st.append((-half - r * math.cos(a), max(r * math.sin(a), r * 0.05), max(r * math.sin(a), r * 0.05)))
    for i in range(rings, -1, -1):
        a = HALF_PI * i / rings
        st.append((half + r * math.cos(a), max(r * math.sin(a), r * 0.05), max(r * math.sin(a), r * 0.05)))
    verts = loft(bm, st, n)
    if matrix:
        bmesh.ops.transform(bm, matrix=matrix, verts=verts)
    return verts


def plate(bm, pts, thickness, axis="z"):
    """把一個平面多邊形（XY 平面上的點，逆時針）擠成薄板，中心在 z=0。axis='x' 時板子立在 YZ 平面（pts 是 (y, z)）。"""
    h = thickness / 2

    def p(u, v, w):
        return (w, u, v) if axis == "x" else (u, v, w)

    top = [bm.verts.new(p(u, v, h)) for u, v in pts]
    bot = [bm.verts.new(p(u, v, -h)) for u, v in pts]
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((top[i], bot[i], bot[j], top[j]))
    return top + bot


def band(bm, y, rx, rz, width=0.02, lift=0.006, n=12, power=2.0, zo=0.0, xo=0.0):
    """包在放樣機身外面的一圈窄帶（面板接縫、加強箍）。沿 +Y 的機身用；配 mark()/paint() 上深色或發光色。"""
    h = width / 2
    return loft(bm, [(y - h, rx, rz, zo, xo), (y - h, rx + lift, rz + lift, zo, xo), (y + h, rx + lift, rz + lift, zo, xo), (y + h, rx, rz, zo, xo)],
                n, power, caps=(False, False))


def hull_boxes(bm, y, rx, rz, angles, size, zo=0.0, inset=0.0):
    """貼在放樣機身表面的小方塊（舷窗、航行燈、艙蓋）：angles＝繞 Y 軸的角度（0＝+X，π/2＝+Z）。size＝(切線寬, 沿 Y 長, 厚)。"""
    out = []
    for a in angles:
        x, z = math.cos(a) * (rx - inset), math.sin(a) * (rz - inset) + zo
        out += box(bm, size, trs((x, y, z), (0, -a + HALF_PI, 0)))
    return out


def nozzle(bm, r, length, at, n=12, flare=1.25, ribs=2):
    """噴口外殼：沿 +Y、開口朝 −Y 的鐘形（at＝開口中心）＋幾道加強箍。內側的火焰另外用發光的圓台。"""
    x, y, z = at
    out = loft(bm, [(y + length, r * 0.55, r * 0.55, z, x), (y + length * 0.6, r * 0.8, r * 0.8, z, x), (y, r * flare, r * flare, z, x),
                    (y, r * flare * 0.86, r * flare * 0.86, z, x), (y + length * 0.55, r * 0.5, r * 0.5, z, x)], n, caps=(True, True))
    for i in range(ribs):
        t = (i + 1) / (ribs + 1)
        rr = r * (0.8 + (flare - 0.8) * (1 - t) ** 0.8) if t < 0.6 else r * (0.55 + 0.25 * (1 - t) / 0.4)
        out += band(bm, y + length * t, rr, rr, width=length * 0.07, lift=r * 0.07, n=n, zo=z, xo=x)
    return out


def dish(bm, r, at, tilt=(0, 0, 0), n=10):
    """小碟型天線：開口朝 +Z（再用 tilt 轉），at＝碟底。回傳 (碟面的頂點, 饋源頭的位置矩陣)。"""
    m = trs(at, tilt)
    out = cyl(bm, r * 0.18, r, r * 0.34, n, m @ trs((0, 0, r * 0.17)), caps=False)
    out += cyl(bm, r * 0.2, r * 0.97, r * 0.3, n, m @ trs((0, 0, r * 0.19)), caps=False)
    out += cyl(bm, r * 0.035, r * 0.035, r * 0.6, 4, m @ trs((0, 0, r * 0.36)))
    return out, m @ trs((0, 0, r * 0.68))


def strut(bm, a, b, r=0.01, n=4):
    """兩點之間的一根細桿。"""
    a, b = Vector(a), Vector(b)
    d = b - a
    q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    return cyl(bm, r, r, d.length, n, Matrix.Translation((a + b) / 2) @ q)


def ribbon(bm, pts, width, taper=0.25, twist=0.0, thick=0.12):
    """沿一串點的帶子（觸鬚、尾鰭的飄帶）：菱形截面的扁管（封閉的殼）。width 沿帶子從 1 收到 taper；寬的方向＝世界 X 轉 twist·t。"""
    n = len(pts)
    rings = []
    for i, p in enumerate(pts):
        t = i / (n - 1)
        w = width * (1 - (1 - taper) * t) / 2
        a = twist * t
        side = Vector((math.cos(a), math.sin(a), 0))
        nxt, prv = Vector(pts[min(i + 1, n - 1)]), Vector(pts[max(i - 1, 0)])
        up = (nxt - prv).cross(side)
        up = up.normalized() if up.length > 1e-6 else Vector((0, 1, 0))
        p = Vector(p)
        rings.append([bm.verts.new(p + side * w), bm.verts.new(p + up * w * thick), bm.verts.new(p - side * w), bm.verts.new(p - up * w * thick)])
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(4):
            j = (k + 1) % 4
            bm.faces.new((r0[k], r0[j], r1[j], r1[k]))
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    return [v for r in rings for v in r]


def xform(bm, verts, matrix):
    bmesh.ops.transform(bm, matrix=matrix, verts=verts)
    return verts


def mark(bm):
    """記下目前有哪些面；之後 paint(bm, 這個記號, …) 只塗在這之後新加的面。
    （不能用 bm.faces[n:]：bmesh 的面不保證照建立順序排，建基本形時刪掉的暫時面會讓新的面補進前面的空位；
    也不能用 set(bm.faces)：BMFace 的 Python 包裝每次取都是新物件。所以在面上記一個整數層。）"""
    seen = bm.faces.layers.int.get("seen") or bm.faces.layers.int.new("seen")
    for f in bm.faces:
        f[seen] = 1
    return True


def _new_faces(bm, since):
    if not since:
        return bm.faces[:]
    seen = bm.faces.layers.int.get("seen")
    return [f for f in bm.faces if not f[seen]]


def paint(bm, since, color, glow=False, alpha=None):
    """把 mark() 之後新加的面塗成一個顏色（頂點色，線性）。用法：s = mark(bm)；…加形狀…；paint(bm, s, '#334')。
    since＝None 是全部的面。之後 Model.mesh() 只會幫還沒塗過的面上色。
    alpha＝直接指定頂點色的 a（MW-26：發光件可以用 0.02–0.22 帶一個編號，見 glow_id()）。"""
    layer = bm.loops.layers.float_color.get("Col") or bm.loops.layers.float_color.new("Col")
    done = bm.faces.layers.int.get("painted") or bm.faces.layers.int.new("painted")
    rgba = (*hex_linear(color), alpha if alpha is not None else (0.0 if glow else 1.0))
    for f in _new_faces(bm, since):
        f[done] = 1
        for loop in f.loops:
            loop[layer] = rgba


def glow_id(i):
    """MW-26：帶編號的發光件（例：星鯨腹部斑點由頭到尾 0…5）的頂點色 a。仍 < 0.25（＝發光件），
    程式端 lifeMaterial({ sing: true }) 用它算第幾組（a＝0.04＋0.03×i，8 位元量化後還分得開）。"""
    assert 0 <= i <= 5
    return 0.04 + 0.03 * i


def paint_by(bm, fn, since=None):
    """漸層：每個 loop 的顏色由頂點位置決定，fn(co) → hex。"""
    layer = bm.loops.layers.float_color.get("Col") or bm.loops.layers.float_color.new("Col")
    done = bm.faces.layers.int.get("painted") or bm.faces.layers.int.new("painted")
    for f in _new_faces(bm, since):
        f[done] = 1
        for loop in f.loops:
            loop[layer] = (*hex_linear(fn(loop.vert.co)), 1.0)


def mix_hex(a, b, t):
    a, b = a.lstrip("#"), b.lstrip("#")
    t = min(max(t, 0.0), 1.0)
    return "#" + "".join(f"{round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t):02X}" for i in (0, 2, 4))


# ───────────────────────── 模型 ─────────────────────────

HULL, DARK, GREY, WING = "#E6EBF2", "#232B3D", "#9AA5B8", "#24459A"


class Model:
    """一個根節點。merged=True（LOD、沒有 clip 的居民）時不建樞紐，全部合併成一個葉子網格。"""

    def __init__(self, name, merged=False):
        self.name = name
        self.merged = merged
        self.root = empty(name)
        self.pos = {self.root.name: Vector((0, 0, 0))}
        self.rig = self.root
        if not merged:
            self.rig = self.pivot("Rig")
        self.count = 0
        self.bins = {}  # (parent 名, 零件名, glass) → bmesh

    def pivot(self, part, loc=(0, 0, 0), parent=None):
        """loc 是模型空間的位置。merged 模式回傳根節點（不建樞紐）。"""
        if self.merged:
            return self.root
        parent = parent or self.rig
        o = empty(f"{self.name}_{part}", parent=parent, location=Vector(loc) - self.pos[parent.name])
        self.pos[o.name] = Vector(loc)
        return o

    def mesh(self, bm, color, parent=None, smooth=True, glow=False, glass=False, part=None):
        """把 bm 併進 parent 底下的葉子網格。還沒 paint() 過的面塗成 color；glow＝發光件。part＝要獨立成一個網格時給名字。"""
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        self.count += tris(bm)
        layer = bm.loops.layers.float_color.get("Col") or bm.loops.layers.float_color.new("Col")
        done = bm.faces.layers.int.get("painted")
        rgba = (*hex_linear(color), 0.0 if glow else 1.0)
        if smooth:
            # MW-25：自動分硬邊——夾角大的邊拆開（方塊的稜線是利的），其餘平滑著色（圓的地方是圓的）
            sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > SHARP]
            if sharp:
                bmesh.ops.split_edges(bm, edges=sharp)
        for f in bm.faces:
            f.smooth = smooth
            if done is None or not f[done]:
                for loop in f.loops:
                    loop[layer] = rgba
        parent = self.root if self.merged else (parent or self.rig)
        if self.merged:
            part = None
        off = self.pos[parent.name]
        if off.length > 0:
            bmesh.ops.translate(bm, verts=bm.verts[:], vec=-off)
        key = (parent.name, part, glass)
        if key not in self.bins:
            target = bmesh.new()
            target.loops.layers.float_color.new("Col")
            self.bins[key] = target
        tmp = bpy.data.meshes.new("tmp")
        bm.to_mesh(tmp)
        bm.free()
        self.bins[key].from_mesh(tmp)
        bpy.data.meshes.remove(tmp)

    def finish(self, limit):
        for (parent, part, glass), bm in self.bins.items():
            if part is None:
                part = "Body" if parent in (self.root.name, self.rig.name) else parent[len(self.name) + 1:].replace("Pivot", "").replace("Slide", "")
            if glass:
                part += "Glass"
            m = mat("LifeGlass", "#FFFFFF", roughness=0.35, alpha=0.5) if glass else mat("Life", "#FFFFFF", metallic=0.15, roughness=0.5)
            o = obj_from_bmesh(f"{self.name}_{part}", bm, m, smooth=False, parent=bpy.data.objects[parent])
            o.data.color_attributes.active_color = o.data.color_attributes["Col"]
            o.data.color_attributes.render_color_index = 0
        REPORT.append((self.name, self.count, limit, len(self.bins)))
        if self.count > limit:
            raise SystemExit(f"[mw20] {self.name} {self.count} 三角面，超過上限 {limit}")
        return self


class Anim:
    """一個居民的 clip（<Node>.<clip>）。只寫真的會動的樞紐；three 的 mixer 在 clip 停掉時會把沒人管的屬性還原成靜止姿勢。"""

    def __init__(self, clips, model):
        self.clips, self.model = clips, model

    def key(self, clip, obj, frame, **props):
        if obj is self.model.root:
            raise ValueError("根節點不上動畫")
        self.clips.key(obj, f"{self.model.name}.{clip}", frame, **props)

    def commit(self):
        pass


def wave(frame, total, cycles=1.0, phase=0.0):
    return math.sin(TAU * (frame / total * cycles + phase))


def pulse2(f, a, b, width):
    """兩次閃：在 a、b 兩格各一個三角波峰（0…1）。"""
    return max(0.0, 1 - abs(f - a) / width, 1 - abs(f - b) / width)


def export(clips, name, animations=True):
    if animations:
        clips.bake()
    path = os.path.join(out_dir(), f"{name}.raw.glb")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    kwargs = dict(
        filepath=path, export_format="GLB", export_yup=True, export_apply=True, export_normals=True,
        export_texcoords=False, export_materials="EXPORT", export_cameras=False, export_lights=False,
        export_extras=False, export_animations=animations,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
    )
    if animations:
        kwargs.update(
            export_animation_mode="NLA_TRACKS", export_force_sampling=True, export_frame_step=1,
            export_optimize_animation_size=True, export_optimize_animation_keep_anim_object=False,
            export_anim_single_armature=False, export_reset_pose_bones=False,
        )
    bpy.ops.export_scene.gltf(**kwargs)
    print(f"[mw20] {name}: {os.path.getsize(path) / 1024:.1f} KB raw")
    for node, count, limit, parts in REPORT:
        print(f"[mw20]   {node:<28} {count:>5} / {limit:<5} tris  {parts} meshes")
