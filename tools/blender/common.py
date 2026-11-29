"""MW-4 共用小工具：清場景、建網格、材質、動畫 clip（NLA）、匯出 glb。

座標：Blender 是 +Z 上、+Y 朝前；匯出（export_yup）後變成 glTF 的 +Y 上、−Z 朝前。
所以腳本裡「機頭」一律朝 Blender 的 +Y。
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

FPS = 24


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    return scene


def material(name, color, metallic=0.0, roughness=0.5, emissive=None, strength=1.0, alpha=1.0):
    """Principled BSDF → glTF PBR metallic-roughness。color／emissive 是 sRGB hex。"""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*hex_linear(color), 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emissive:
        bsdf.inputs["Emission Color"].default_value = (*hex_linear(emissive), 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"
    return mat


def hex_linear(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]


def obj_from_bmesh(name, bm, mat=None, smooth=True, parent=None, location=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat:
        mesh.materials.append(mat)
    obj.location = location
    if parent:
        obj.parent = parent
    return obj


def empty(name, parent=None, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = location
    if parent:
        obj.parent = parent
    return obj


# ───────────────────────── bmesh 基本形（都可以疊進同一個 bm） ─────────────────────────

def add(bm, verts, matrix):
    bmesh.ops.transform(bm, matrix=matrix, verts=verts)
    return verts


def trs(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    from mathutils import Euler
    m = Matrix.Translation(Vector(loc)) @ Euler(rot).to_matrix().to_4x4()
    s = Matrix.Diagonal((*scale, 1.0))
    return m @ s


def cyl(bm, r1, r2, depth, segments=24, matrix=None, caps=True):
    """軸沿 Z、中心在原點的圓台。"""
    res = bmesh.ops.create_cone(bm, cap_ends=caps, segments=segments, radius1=r1, radius2=r2, depth=depth)
    return add(bm, res["verts"], matrix or Matrix.Identity(4))


def box(bm, size, matrix=None):
    res = bmesh.ops.create_cube(bm, size=1.0)
    add(bm, res["verts"], Matrix.Diagonal((*size, 1.0)))
    return add(bm, res["verts"], matrix or Matrix.Identity(4))


def sphere(bm, radius, u=24, v=16, matrix=None):
    res = bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=radius)
    return add(bm, res["verts"], matrix or Matrix.Identity(4))


def ico(bm, radius, subdiv=2, matrix=None):
    res = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    return add(bm, res["verts"], matrix or Matrix.Identity(4))


def torus(bm, R, r, major=48, minor=10, matrix=None, arc=math.tau):
    """軸沿 Z 的圓環（arc < 2π 就是一段弧）。"""
    verts = []
    closed = abs(arc - math.tau) < 1e-6
    n_major = major if closed else major + 1
    for i in range(n_major):
        a = arc * i / major
        ring = []
        for j in range(minor):
            b = math.tau * j / minor
            x = (R + r * math.cos(b)) * math.cos(a)
            y = (R + r * math.cos(b)) * math.sin(a)
            ring.append(bm.verts.new((x, y, r * math.sin(b))))
        verts.append(ring)
    for i in range(major):
        a, b = verts[i], verts[(i + 1) % n_major]
        for j in range(minor):
            k = (j + 1) % minor
            bm.faces.new((a[j], b[j], b[k], a[k]))
    flat = [v for ring in verts for v in ring]
    return add(bm, flat, matrix or Matrix.Identity(4))


def superellipsoid(bm, radii, power=2.6, u=40, v=24):
    """圓角機身：|x|^p+|y|^p+|z|^p=1 的球，p 越大越方。"""
    res = bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1.0)
    for vert in res["verts"]:
        d = vert.co.normalized()
        k = (abs(d.x) ** power + abs(d.y) ** power + abs(d.z) ** power) ** (-1.0 / power)
        vert.co = Vector((d.x * k * radii[0], d.y * k * radii[1], d.z * k * radii[2]))
    return res["verts"]


def rock(bm, seed, radius=1.0, subdiv=2, rough=0.38):
    """小行星：icosphere 用雜訊推擠，再壓扁一點。"""
    rnd = random.Random(seed)
    res = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    offset = Vector((rnd.uniform(-50, 50), rnd.uniform(-50, 50), rnd.uniform(-50, 50)))
    squash = Vector((rnd.uniform(0.75, 1.15), rnd.uniform(0.6, 1.0), rnd.uniform(0.7, 1.1)))
    for vert in res["verts"]:
        d = vert.co.normalized()
        n = noise.noise(d * 1.3 + offset) * 0.7 + noise.noise(d * 3.1 + offset) * 0.3
        # 幾個大凹坑
        r = radius * (1.0 + n * rough)
        vert.co = Vector((d.x * squash.x, d.y * squash.y, d.z * squash.z)) * r
    return res["verts"]


# ───────────────────────── 動畫：每個 clip 一條同名 NLA 軌，匯出時合成一個 glTF animation ─────────────────────────

class Clips:
    """用法：clips.key(obj, 'idle', frame, rotation=(…), location=(…), scale=(…))，最後 clips.bake()。"""

    def __init__(self):
        self.data = {}  # (obj, clip) -> list[(frame, dict)]

    def key(self, obj, clip, frame, **props):
        self.data.setdefault((obj.name, clip), []).append((frame, props))

    def bake(self):
        for (obj_name, clip), keys in self.data.items():
            obj = bpy.data.objects[obj_name]
            obj.rotation_mode = "XYZ"
            base = (obj.location.copy(), obj.rotation_euler.copy(), obj.scale.copy())
            ad = obj.animation_data or obj.animation_data_create()
            action = bpy.data.actions.new(f"{clip}_{obj_name}")
            ad.action = action
            for frame, props in sorted(keys, key=lambda k: k[0]):
                obj.location = props.get("location", base[0])
                obj.rotation_euler = props.get("rotation", base[1])
                obj.scale = props.get("scale", base[2])
                for path in ("location", "rotation_euler", "scale"):
                    obj.keyframe_insert(path, frame=frame)
            slot = getattr(ad, "action_slot", None)
            ad.action = None
            track = ad.nla_tracks.new()
            track.name = clip
            strip = track.strips.new(clip, 0, action)
            if slot is not None and hasattr(strip, "action_slot") and strip.action_slot is None:
                strip.action_slot = slot
            strip.name = clip
            track.mute = True
            obj.location, obj.rotation_euler, obj.scale = base


def export_glb(path, animations=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    kwargs = dict(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=False,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_extras=False,
        export_animations=animations,
    )
    if animations:
        kwargs.update(
            export_animation_mode="NLA_TRACKS",
            export_force_sampling=True,
            export_frame_step=1,
            export_optimize_animation_size=True,
            export_optimize_animation_keep_anim_object=True,
            export_anim_single_armature=False,
            export_reset_pose_bones=False,
        )
    bpy.ops.export_scene.gltf(**kwargs)
    print(f"[mw4] exported {path} ({os.path.getsize(path) / 1024:.1f} KB)")


def out_dir():
    import sys
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    return argv[0] if argv else os.path.join(os.path.dirname(__file__), "out")
