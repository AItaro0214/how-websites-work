# Builds the explainer's 3D props and exports each as GLB for Three.js.
# run: blender -b --factory-startup --python blender/build_assets.py -- <out_dir>
# Named nodes the page looks up: rack -> "leds", "blink0..2"; house -> "screen", "router", "router_led", "pc_glow";
# sign -> "sign_face"; datacenter -> "fin*", "tray*".
import bpy, math, sys, os
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.abspath('site/assets/models')
os.makedirs(OUT, exist_ok=True)

def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

def mat(name, col, rough=0.5, metal=0.0, emit=None, strength=0.0, alpha=1.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*srgb(col), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit), 1)
        b.inputs['Emission Strength'].default_value = strength
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'BLENDED'
    return m

M = {
    'frame': lambda: mat('frame', '#16181d', 0.35, 0.9),
    'panel': lambda: mat('panel', '#1d2129', 0.45, 0.7),
    'bezel': lambda: mat('bezel', '#2a2f38', 0.3, 0.8),
    'groove': lambda: mat('groove', '#07080a', 0.8, 0.2),
    'cyan': lambda: mat('cyan', '#5ff3ff', 0.3, 0.0, '#5ff3ff', 6.0),
    'green': lambda: mat('green', '#64ffb4', 0.3, 0.0, '#64ffb4', 5.0),
    'gold': lambda: mat('gold', '#d9b46a', 0.25, 1.0),
    'goldglow': lambda: mat('goldglow', '#ffd58a', 0.3, 0.0, '#ffcf7a', 3.0),
    'glass': lambda: mat('glass', '#9fd8ff', 0.05, 0.0, None, 0, 0.18),
    'stone': lambda: mat('stone', '#22252b', 0.6, 0.1),
    'floor': lambda: mat('floor', '#0d0f13', 0.15, 0.4),
    'plaster': lambda: mat('plaster', '#2f2c29', 0.75, 0.05),
    'wood': lambda: mat('wood', '#3a281d', 0.45, 0.0),
    'black': lambda: mat('black', '#0a0a0c', 0.3, 0.5),
    'screen': lambda: mat('screen', '#0b1622', 0.2, 0.0, '#3ad0ff', 1.5),
    'sign_face': lambda: mat('sign_face', '#0b0d12', 0.2, 0.0, '#ffe3a8', 1.0),
    'warm': lambda: mat('warm', '#ffd9a0', 0.4, 0.0, '#ffcf8a', 1.4),
}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for m in list(bpy.data.materials):
        bpy.data.materials.remove(m)

def box(name, size, loc, m, rot_z=0.0, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    o.rotation_euler[2] = rot_z
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = 2
        bpy.ops.object.modifier_apply(modifier='bev')
    o.data.materials.append(M[m]())
    return o

def cyl(name, r, h, loc, m, verts=20, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=verts, rotation=rot)
    o = bpy.context.active_object; o.name = name
    o.data.materials.append(M[m]())
    return o

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name
    return o

def export(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    print('exported', name)

# ------------------------------------------------------------------ rack (0.6 x 1.0 x 2.0, front faces -Y)
reset()
W, D, H = 0.6, 1.0, 2.0
parts = []
for sx in (-1, 1):
    for sy in (-1, 1):
        parts.append(box('post', (0.04, 0.04, H), (sx * (W / 2 - 0.02), sy * (D / 2 - 0.02), H / 2), 'frame'))
parts += [box('top', (W, D, 0.05), (0, 0, H - 0.025), 'frame'), box('base', (W, D, 0.1), (0, 0, 0.05), 'frame')]
parts += [box('sideL', (0.015, D - 0.08, H - 0.15), (-W / 2 + 0.01, 0, H / 2), 'panel'), box('sideR', (0.015, D - 0.08, H - 0.15), (W / 2 - 0.01, 0, H / 2), 'panel'),
          box('back', (W - 0.08, 0.015, H - 0.15), (0, D / 2 - 0.01, H / 2), 'panel')]
join(parts, 'rack_frame')
units, grooves, leds = [], [], []
for i in range(12):
    z = 0.2 + i * 0.145
    units.append(box('u', (W - 0.07, D - 0.12, 0.125), (0, 0.02, z), 'bezel', bevel=0.004))
    for g in range(5):
        grooves.append(box('g', (0.22, 0.004, 0.008), (0.07, -D / 2 + 0.079, z - 0.04 + g * 0.02), 'groove'))
    for k in range(3):
        leds.append(box('led', (0.014, 0.006, 0.014), (-0.22 + k * 0.03, -D / 2 + 0.078, z + 0.03), 'cyan' if k < 2 else 'green'))
join(units, 'units'); join(grooves, 'grooves')
blink = [leds.pop(i) for i in (30, 17, 5)]
for i, o in enumerate(blink): o.name = 'blink%d' % i
join(leds, 'leds')
box('trim', (W, 0.012, 0.012), (0, -D / 2, H - 0.01), 'goldglow')
box('door', (W - 0.02, 0.01, H - 0.06), (0, -D / 2 - 0.02, H / 2), 'glass')
export('rack')

# ------------------------------------------------------------------ data center shell (14 x 9, racks are placed by the page)
reset()
box('plinth', (14.6, 9.6, 0.3), (0, 0, 0.15), 'stone', bevel=0.03)
box('dc_floor', (14, 9, 0.02), (0, 0, 0.31), 'floor')
box('wall_back', (14, 0.3, 3.4), (0, 4.35, 2.0), 'panel')
box('wall_left', (0.3, 9, 3.4), (-6.85, 0, 2.0), 'panel')
for i in range(13):
    box('fin%d' % i, (0.04, 0.04, 3.0), (-6 + i * 1.0, 4.18, 1.9), 'cyan')
for i in range(8):
    box('finL%d' % i, (0.04, 0.04, 3.0), (-6.68, -3.5 + i * 1.0, 1.9), 'cyan')
for sx in (-1, 1):
    for sy in (-1, 1):
        box('col', (0.35, 0.35, 3.6), (sx * 6.85, sy * 4.35, 2.1), 'frame')
for i in range(5):
    box('beam', (14, 0.14, 0.2), (0, -4.35 + i * 2.175, 3.9), 'frame')
box('beamL', (0.2, 9, 0.2), (-6.85, 0, 3.9), 'frame'); box('beamR', (0.2, 9, 0.2), (6.85, 0, 3.9), 'frame')
box('canopy', (14, 4.4, 0.04), (0, 2.2, 4.02), 'glass')
for i, y in enumerate((-1.6, 1.4)):
    box('tray%d' % i, (11, 0.3, 0.05), (0, y, 3.2), 'frame')
    box('trayglow%d' % i, (11, 0.04, 0.02), (0, y - 0.15, 3.2), 'cyan')
box('portal_l', (0.12, 0.12, 3.0), (-1.4, -4.8, 1.8), 'gold'); box('portal_r', (0.12, 0.12, 3.0), (1.4, -4.8, 1.8), 'gold')
box('portal_t', (2.92, 0.12, 0.12), (0, -4.8, 3.3), 'gold')
box('portal_glow', (2.6, 0.03, 0.03), (0, -4.86, 3.22), 'goldglow')
export('datacenter')

# ------------------------------------------------------------------ house (cutaway; front glass faces -Y, right side open)
reset()
box('plinth', (6.4, 5.2, 0.3), (0, 0, 0.15), 'stone', bevel=0.03)
box('h_floor', (6, 4.8, 0.04), (0, 0, 0.32), 'wood')
box('wall_back', (6, 0.2, 3.0), (0, 2.3, 1.8), 'plaster')
box('wall_left', (0.2, 4.8, 3.0), (-2.9, 0, 1.8), 'plaster')
box('roof', (6.6, 5.4, 0.25), (0, 0, 3.42), 'plaster', bevel=0.02)
box('roof_trim', (6.62, 0.02, 0.04), (0, -2.71, 3.32), 'goldglow')
box('glass_front', (5.6, 0.03, 2.9), (0, -2.35, 1.8), 'glass')
box('mullion', (0.05, 0.05, 2.9), (-0.6, -2.35, 1.8), 'black')
# desk + monitor + pc
box('desk', (2.2, 0.8, 0.06), (0.4, 1.7, 1.05), 'wood', bevel=0.01)
for sx in (-1, 1):
    box('leg', (0.05, 0.7, 1.0), (0.4 + sx * 1.05, 1.7, 0.55), 'black')
box('stand', (0.08, 0.08, 0.3), (0.4, 1.85, 1.23), 'black')
box('bezel', (1.24, 0.05, 0.74), (0.4, 1.82, 1.72), 'black', bevel=0.01)
box('screen', (1.16, 0.01, 0.66), (0.4, 1.79, 1.72), 'screen')
box('keyboard', (0.7, 0.22, 0.025), (0.4, 1.45, 1.095), 'bezel')
box('pc', (0.25, 0.55, 0.55), (1.2, 1.7, 0.6), 'black', bevel=0.01)
box('pc_glow', (0.01, 0.5, 0.02), (1.07, 1.7, 0.85), 'cyan')
# router on a shelf at the left wall
box('shelf', (0.5, 1.2, 0.05), (-2.55, 0.2, 1.4), 'wood')
box('router', (0.36, 0.26, 0.07), (-2.55, 0.2, 1.46), 'black', bevel=0.01)
box('router_led', (0.01, 0.2, 0.01), (-2.37, 0.2, 1.46), 'cyan')
for k, dy in enumerate((-0.08, 0.08)):
    cyl('antenna%d' % k, 0.012, 0.32, (-2.7, 0.2 + dy, 1.64), 'black', 8)
box('lamp', (0.5, 0.5, 0.04), (-1.2, 0.4, 3.26), 'warm')
export('house')

# ------------------------------------------------------------------ signboard (nameplate; face toward -Y)
reset()
box('pedestal', (2.9, 0.6, 0.25), (0, 0, 0.125), 'stone', bevel=0.02)
box('slab', (2.6, 0.22, 1.5), (0, 0, 1.0), 'black', bevel=0.02)
box('sign_face', (2.3, 0.01, 1.2), (0, -0.115, 1.0), 'sign_face')
for (w, h, x, z) in ((2.42, 0.03, 0, 1.62), (2.42, 0.03, 0, 0.38), (0.03, 1.27, -1.2, 1.0), (0.03, 1.27, 1.2, 1.0)):
    box('frame', (w, 0.02, h), (x, -0.12, z), 'goldglow')
export('sign')
