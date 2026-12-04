# Builds the explainer's 3D props and exports each as GLB for Three.js.
# run: blender -b --factory-startup --python blender/build_assets.py -- <out_dir>
# Blender is Z-up with the front of every prop facing -Y; glTF/Three.js turns that into Y-up with the front facing +Z.
# Named nodes the page looks up:
#   rack -> "leds" (group), "blink0..2"            house -> "screen", "bezel", "router", "router_led", "pc_glow"
#   sign -> "sign_face"                              datacenter -> "door_l", "door_r", "hall_floor", "beacon"
#   car -> "carpaint" material (recoloured per car)
import bpy, bmesh, math, sys, os, random

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.abspath('site/assets/models')
os.makedirs(OUT, exist_ok=True)
random.seed(4)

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

PAL = {
    'frame': ('#16181d', 0.35, 0.9), 'panel': ('#1d2129', 0.45, 0.7), 'bezel': ('#2a2f38', 0.3, 0.8), 'groove': ('#07080a', 0.8, 0.2),
    'gold': ('#d9b46a', 0.25, 1.0), 'stone': ('#2a2c31', 0.6, 0.1), 'floor': ('#0d0f13', 0.15, 0.4), 'plaster': ('#2f2c29', 0.75, 0.05),
    'wood': ('#3a281d', 0.45, 0.0), 'black': ('#0a0a0c', 0.3, 0.5), 'alu': ('#8d939c', 0.3, 0.9), 'facade': ('#d8d5cf', 0.55, 0.05),
    'facade_dark': ('#3a3e46', 0.4, 0.4), 'lobby_floor': ('#15161a', 0.12, 0.3), 'hall_floor': ('#2b2f36', 0.5, 0.2), 'ceiling': ('#1b1e24', 0.6, 0.2),
    'tire': ('#111214', 0.8, 0.0), 'carpaint': ('#8a1f2a', 0.25, 0.6), 'lamppole': ('#22252b', 0.4, 0.8), 'trunk': ('#4a3527', 0.85, 0.0),
    'leaf': ('#33502c', 0.8, 0.0), 'leaf2': ('#2a4a33', 0.8, 0.0), 'rug': ('#2a2420', 0.95, 0.0), 'fabric': ('#3b3f47', 0.9, 0.0),
    'pot': ('#5b5048', 0.7, 0.0), 'solar': ('#0e1a33', 0.15, 0.6), 'brass': ('#b8945a', 0.3, 1.0), 'dark_glass': ('#05070a', 0.05, 0.6),
    'book1': ('#7a2a2a', 0.7, 0), 'book2': ('#2a4a6a', 0.7, 0), 'book3': ('#c9b48a', 0.7, 0), 'book4': ('#2f2f2f', 0.7, 0),
}
EMIT = {
    'cyan': ('#5ff3ff', 6.0), 'green': ('#64ffb4', 5.0), 'goldglow': ('#ffcf7a', 3.0), 'screen': ('#3ad0ff', 1.5), 'sign_face': ('#ffe3a8', 1.0),
    'warm': ('#ffcf8a', 1.4), 'winlight': ('#cfe6ff', 1.6), 'winwarm': ('#ffd59a', 1.6), 'downlight': ('#fff1d6', 4.0), 'hall_light': ('#e6f4ff', 3.0),
    'headlight': ('#fff6e0', 6.0), 'taillight': ('#ff2a36', 4.0), 'lamplight': ('#ffd9a0', 5.0), 'beacon': ('#ff3040', 5.0), 'roofline': ('#5ff3ff', 2.0),
}
def M(name):
    if name == 'glass':
        return mat('glass', '#9fd8ff', 0.05, 0.0, None, 0, 0.18)
    if name == 'carglass':
        return mat('carglass', '#0b1118', 0.05, 0.5, None, 0, 0.75)
    if name in EMIT:
        c, s = EMIT[name]
        return mat(name, c, 0.3, 0.0, c, s)
    c, r, m = PAL[name]
    return mat(name, c, r, m)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def box(name, size, loc, m, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = 2
        bpy.ops.object.modifier_apply(modifier='bev')
    o.data.materials.append(M(m))
    return o

def cyl(name, r, h, loc, m, verts=20, rot=(0, 0, 0), r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, vertices=verts, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, location=loc, vertices=verts, rotation=rot)
    o = bpy.context.active_object; o.name = name
    o.data.materials.append(M(m))
    return o

def blob(name, r, loc, m, rough=0.28, seed=0):
    # a displaced icosphere: reads as a clump of leaves
    bpy.ops.mesh.primitive_ico_sphere_add(radius=r, subdivisions=3, location=loc)
    o = bpy.context.active_object; o.name = name
    tex = bpy.data.textures.new('n%d' % seed, 'CLOUDS'); tex.noise_scale = 0.35 * r; tex.noise_depth = 2
    md = o.modifiers.new('d', 'DISPLACE'); md.texture = tex; md.strength = rough * r; md.mid_level = 0.5
    bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth()
    o.data.materials.append(M(m))
    return o

def text(name, s, loc, size, m, extrude=0.05):
    bpy.ops.object.text_add(location=loc, rotation=(math.pi / 2, 0, 0))
    o = bpy.context.active_object; o.name = name
    o.data.body = s; o.data.size = size; o.data.extrude = extrude; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'
    o.data.space_character = 1.15
    o.data.materials.append(M(m))
    bpy.ops.object.convert(target='MESH')
    return o

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object; o.name = name
    return o

def taper_top(o, sx, sy, shift_x=0.0):
    bm = bmesh.new(); bm.from_mesh(o.data)
    top = max(v.co.z for v in bm.verts)
    cx = sum(v.co.x for v in bm.verts) / len(bm.verts)
    for v in bm.verts:
        if abs(v.co.z - top) < 1e-4:
            v.co.x = cx + (v.co.x - cx) * sx + shift_x; v.co.y *= sy
    bm.to_mesh(o.data); bm.free()

def export(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
    print('exported', name)

# ================================================================== rack (0.6 x 1.0 x 2.0)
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

# ================================================================== data center building (18 x 13 x 9.9; entrance at the front centre)
reset()
BW, BD, BH = 18.0, 13.0, 9.6
FY = -BD / 2  # front face
box('foundation', (BW + 0.8, BD + 0.8, 0.3), (0, 0, 0.15), 'stone', bevel=0.03)
box('lobby_floor', (BW - 0.7, 4.0, 0.02), (0, FY + 2.0, 0.31), 'lobby_floor')
box('hall_floor', (BW - 0.7, BD - 4.35, 0.02), (0, FY + 4.0 + (BD - 4.35) / 2, 0.31), 'hall_floor')
T = 0.35
box('wall_back', (BW, T, BH), (0, BD / 2 - T / 2, 0.3 + BH / 2), 'facade')
box('wall_left', (T, BD, BH), (-BW / 2 + T / 2, 0, 0.3 + BH / 2), 'facade')
box('wall_right', (T, BD, BH), (BW / 2 - T / 2, 0, 0.3 + BH / 2), 'facade')
box('front_l', (4.0, T, BH), (-7.0, FY + T / 2, 0.3 + BH / 2), 'facade')
box('front_r', (4.0, T, BH), (7.0, FY + T / 2, 0.3 + BH / 2), 'facade')
box('front_top', (10.0, T, BH - 4.5), (0, FY + T / 2, 4.8 + (BH - 4.5) / 2), 'facade')
# lobby curtain wall: fixed panes, transom, sliding doors
for x0, x1 in ((-5.0, -1.5), (1.5, 5.0)):
    box('pane', (x1 - x0, 0.03, 4.5), ((x0 + x1) / 2, FY + 0.12, 2.55), 'glass')
box('transom', (3.0, 0.03, 1.5), (0, FY + 0.12, 4.05), 'glass')
for x in (-5.0, -3.25, -1.5, 1.5, 3.25, 5.0):
    box('mullion', (0.08, 0.14, 4.5), (x, FY + 0.12, 2.55), 'alu')
box('door_head', (3.0, 0.16, 0.1), (0, FY + 0.12, 3.3), 'alu')
for name, x in (('door_l', -0.75), ('door_r', 0.75)):
    g = box(name, (1.48, 0.03, 2.98), (x, FY + 0.32, 1.8), 'glass')
    f = [box('df', (1.48, 0.05, 0.05), (x, FY + 0.32, 0.33), 'alu'), box('df', (1.48, 0.05, 0.05), (x, FY + 0.32, 3.27), 'alu'),
         box('df', (0.05, 0.05, 2.98), (x - 0.72, FY + 0.32, 1.8), 'alu'), box('df', (0.05, 0.05, 2.98), (x + 0.72, FY + 0.32, 1.8), 'alu'),
         box('handle', (0.03, 0.06, 0.5), (x + (0.6 if x < 0 else -0.6), FY + 0.28, 1.4), 'brass')]
    join([g] + f, name)
# canopy and entrance steps
box('canopy', (7.0, 2.6, 0.2), (0, FY - 1.25, 4.15), 'facade_dark', bevel=0.02)
box('canopy_edge', (7.02, 0.02, 0.04), (0, FY - 2.56, 4.1), 'goldglow')
for i in range(6):
    cyl('downlight', 0.09, 0.02, (-2.5 + i, FY - 1.3, 4.04), 'downlight', 16)
box('step', (6.0, 1.8, 0.15), (0, FY - 0.9, 0.08), 'stone')
# sign above the canopy
text('dc_text', 'DATA CENTER', (0.55, FY - 0.04, 5.05), 0.62, 'goldglow')
lg = box('logo', (0.42, 0.04, 0.42), (-2.85, FY - 0.04, 5.05), 'goldglow', rot=(0, math.radians(45), 0))
# ribbon windows with aluminium fins, front + both sides
def ribbon(axis, fixed, span, z0, z1, sign):
    lo, hi = span
    if axis == 'x':
        box('win', (hi - lo, 0.05, z1 - z0), ((lo + hi) / 2, fixed + sign * 0.02, (z0 + z1) / 2), 'winlight')
        n = int((hi - lo) / 0.9)
        for i in range(n + 1):
            box('fin', (0.06, 0.32, z1 - z0 + 0.3), (lo + i * (hi - lo) / n, fixed + sign * 0.18, (z0 + z1) / 2), 'alu')
    else:
        box('win', (0.05, hi - lo, z1 - z0), (fixed + sign * 0.02, (lo + hi) / 2, (z0 + z1) / 2), 'winlight')
        n = int((hi - lo) / 0.9)
        for i in range(n + 1):
            box('fin', (0.32, 0.06, z1 - z0 + 0.3), (fixed + sign * 0.18, lo + i * (hi - lo) / n, (z0 + z1) / 2), 'alu')
for z0, z1 in ((5.9, 6.9), (7.7, 8.7)):
    ribbon('x', FY, (-8.2, 8.2), z0, z1, -1)
    ribbon('y', BW / 2, (-5.6, 5.6), z0, z1, 1)
    ribbon('y', -BW / 2, (-5.6, 5.6), z0, z1, -1)
for z in (1.2, 2.4, 3.6):  # louvres on the lower side walls (machine rooms behind)
    for side in (1, -1):
        box('louvre', (0.12, 10.0, 0.08), (side * (BW / 2 + 0.06), 0.5, z), 'facade_dark')
box('band', (BW + 0.02, BD + 0.02, 0.25), (0, 0, 5.2), 'facade_dark')
# roof
box('roof', (BW + 0.3, BD + 0.3, 0.3), (0, 0, BH + 0.45), 'facade_dark')
for (sx, sy, l, w) in ((0, 1, BW + 0.3, 0.15), (0, -1, BW + 0.3, 0.15), (1, 0, 0.15, BD + 0.3), (-1, 0, 0.15, BD + 0.3)):
    box('parapet', (l, w, 0.5), (sx * (BW / 2 + 0.075), sy * (BD / 2 + 0.075), BH + 0.85), 'facade')
box('roofline', (BW + 0.32, 0.03, 0.03), (0, -BD / 2 - 0.17, BH + 1.08), 'roofline')
for i in range(4):
    x = -6 + i * 4
    box('chiller', (2.6, 1.6, 1.2), (x, 3.6, BH + 1.2), 'facade_dark', bevel=0.03)
    for k in (-0.65, 0.65):
        cyl('fan', 0.5, 0.06, (x + k, 3.6, BH + 1.82), 'black', 24)
        cyl('fanring', 0.55, 0.04, (x + k, 3.6, BH + 1.8), 'alu', 24)
box('duct', (10, 0.6, 0.6), (0, 0.6, BH + 0.9), 'alu')
cyl('mast', 0.06, 3.2, (6.8, -3.5, BH + 2.2), 'alu', 10)
cyl('beacon', 0.13, 0.2, (6.8, -3.5, BH + 3.9), 'beacon', 14)
for k in range(3):
    box('dish', (0.04, 0.5, 0.5), (6.8 + 0.12, -3.5, BH + 2.6 + k * 0.5), 'alu')
# lobby interior: reception, ceiling with downlights, glass partition with security gates
box('lobby_ceiling', (BW - 0.7, 4.0, 0.15), (0, FY + 2.0, 4.85), 'ceiling')
for x in (-6, -3, 3, 6):
    for y in (FY + 1.2, FY + 2.8):
        cyl('lobby_dl', 0.12, 0.02, (x, y, 4.76), 'downlight', 16)
box('reception', (3.2, 0.9, 1.1), (-4.2, FY + 2.7, 0.85), 'wood', bevel=0.03)
box('reception_top', (3.3, 1.0, 0.05), (-4.2, FY + 2.7, 1.42), 'brass')
box('logo_wall', (4.0, 0.1, 2.4), (-4.2, FY + 3.85, 2.2), 'facade_dark')
box('logo_wall_mark', (0.6, 0.04, 0.6), (-4.2, FY + 3.79, 2.4), 'goldglow', rot=(0, math.radians(45), 0))
box('partition_l', (7.2, 0.04, 4.5), (-5.0 - 0.6, FY + 4.0, 2.55), 'glass')
box('partition_r', (7.2, 0.04, 4.5), (5.0 + 0.6, FY + 4.0, 2.55), 'glass')
box('partition_frame', (BW - 0.7, 0.12, 0.12), (0, FY + 4.0, 4.78), 'alu')
for x in (-1.25, 1.25):
    box('gate', (0.25, 1.1, 1.0), (x, FY + 4.0, 0.8), 'alu', bevel=0.03)
    box('gate_light', (0.02, 0.9, 0.02), (x - 0.13 if x > 0 else x + 0.13, FY + 4.0, 1.28), 'cyan')
for x in (-8.3, 8.3):
    cyl('plant_pot', 0.35, 0.8, (x, FY + 1.2, 0.7), 'pot', 20)
    blob('plant', 0.6, (x, FY + 1.2, 1.55), 'leaf', 0.3, seed=int(x))
# server hall: ceiling with light strips, cable trays (racks are placed by the page)
HY0 = FY + 4.0
box('hall_ceiling', (BW - 0.7, BD - 4.35, 0.15), (0, HY0 + (BD - 4.35) / 2, 6.6), 'ceiling')
for x in (-6.5, -3.0, 0.0, 3.0, 6.5):
    box('hall_light', (0.16, BD - 5.0, 0.04), (x, HY0 + (BD - 4.35) / 2, 6.5), 'hall_light')
for x in (-2.75, 2.75):
    box('tray', (0.5, BD - 5.0, 0.06), (x, HY0 + (BD - 4.35) / 2, 3.1), 'frame')
    box('trayglow', (0.04, BD - 5.0, 0.03), (x - 0.25, HY0 + (BD - 4.35) / 2, 3.1), 'cyan')
export('datacenter')

# ================================================================== house (cutaway diorama: front glass faces -Y, the +X side is open)
reset()
box('plinth', (6.4, 5.2, 0.3), (0, 0, 0.15), 'stone', bevel=0.03)
box('h_floor', (6, 4.8, 0.04), (0, 0, 0.32), 'wood')
box('wall_back', (6, 0.2, 3.0), (0, 2.3, 1.8), 'plaster')
box('wall_left', (0.2, 4.8, 3.0), (-2.9, 0, 1.8), 'plaster')
box('skirting', (5.8, 0.03, 0.12), (0, 2.19, 0.4), 'wood'); box('skirting', (0.03, 4.6, 0.12), (-2.79, 0, 0.4), 'wood')
box('roof', (6.6, 5.4, 0.25), (0, 0, 3.42), 'plaster', bevel=0.02)
box('roof_trim', (6.62, 0.02, 0.04), (0, -2.71, 3.32), 'goldglow')
for (sx, sy, l, w) in ((0, 1, 6.6, 0.1), (0, -1, 6.6, 0.1), (-1, 0, 0.1, 5.4)):
    box('parapet', (l, w, 0.25), (sx * 3.25, sy * 2.65, 3.66), 'plaster')
for i in range(3):  # solar panels on the roof
    for j in range(2):
        p = box('solar', (1.2, 0.8, 0.04), (-1.8 + i * 1.3, 0.9 + j * 0.9, 3.72), 'solar', rot=(math.radians(-12), 0, 0))
        box('solar_frame', (1.24, 0.84, 0.03), (-1.8 + i * 1.3, 0.9 + j * 0.9, 3.7), 'alu', rot=(math.radians(-12), 0, 0))
box('ac_unit', (0.8, 0.5, 0.6), (2.2, 1.6, 3.85), 'facade_dark', bevel=0.02)
cyl('ac_fan', 0.18, 0.02, (2.2, 1.34, 3.85), 'black', 16, rot=(math.pi / 2, 0, 0))
# front glazing with frames and a sliding door
box('glass_front', (5.6, 0.03, 2.9), (0, -2.35, 1.8), 'glass')
for x in (-2.85, -1.2, 0.6, 2.85):
    box('mullion', (0.06, 0.08, 2.9), (x, -2.35, 1.8), 'black')
box('transom', (5.7, 0.08, 0.06), (0, -2.35, 2.75), 'black'); box('sill', (5.7, 0.12, 0.06), (0, -2.35, 0.36), 'black')
box('door_handle', (0.03, 0.06, 0.4), (-1.3, -2.4, 1.3), 'brass')
box('step', (1.6, 0.6, 0.12), (-0.3, -2.9, 0.06), 'stone')
box('wall_lamp', (0.12, 0.1, 0.35), (-2.55, -2.42, 2.4), 'warm')
# desk, monitor, pc
box('desk', (2.2, 0.8, 0.06), (0.4, 1.7, 1.05), 'wood', bevel=0.01)
for sx in (-1, 1):
    box('leg', (0.05, 0.7, 1.0), (0.4 + sx * 1.05, 1.7, 0.55), 'black')
box('stand', (0.08, 0.08, 0.3), (0.4, 1.85, 1.23), 'black')
box('bezel', (1.24, 0.05, 0.74), (0.4, 1.82, 1.72), 'black', bevel=0.01)
box('screen', (1.16, 0.01, 0.66), (0.4, 1.79, 1.72), 'screen')
box('keyboard', (0.7, 0.22, 0.025), (0.4, 1.45, 1.095), 'bezel')
box('mouse', (0.07, 0.11, 0.03), (0.95, 1.45, 1.095), 'bezel', bevel=0.01)
cyl('mug', 0.045, 0.1, (-0.4, 1.55, 1.13), 'facade', 16)
box('pc', (0.25, 0.55, 0.55), (1.2, 1.7, 0.6), 'black', bevel=0.01)
box('pc_glow', (0.01, 0.5, 0.02), (1.07, 1.7, 0.85), 'cyan')
cyl('desk_lamp_base', 0.08, 0.03, (-0.5, 1.85, 1.1), 'brass', 16)
cyl('desk_lamp_arm', 0.012, 0.45, (-0.5, 1.85, 1.33), 'brass', 8)
cyl('desk_lamp_head', 0.09, 0.08, (-0.42, 1.78, 1.55), 'warm', 16, rot=(0.6, 0.3, 0), r2=0.05)
# chair (seat, back, column, star base)
box('chair_seat', (0.5, 0.5, 0.08), (0.4, 0.95, 0.85), 'fabric', bevel=0.03)
box('chair_back', (0.48, 0.07, 0.55), (0.4, 0.68, 1.2), 'fabric', bevel=0.03)
cyl('chair_col', 0.03, 0.45, (0.4, 0.95, 0.58), 'alu', 10)
for k in range(5):
    a = k / 5 * math.tau
    box('chair_leg', (0.3, 0.04, 0.03), (0.4 + math.cos(a) * 0.15, 0.95 + math.sin(a) * 0.15, 0.38), 'black', rot=(0, 0, a))
# bookshelf by the open side, books, plant, rug, floor lamp, art
box('shelf_unit', (0.9, 0.35, 2.2), (2.35, 2.0, 1.42), 'wood')
for k in range(4):
    z = 0.62 + k * 0.5
    box('shelf_board', (0.84, 0.3, 0.03), (2.35, 1.98, z), 'black')
    x = 1.98
    for b in range(random.randint(5, 8)):
        w = random.uniform(0.04, 0.08); h = random.uniform(0.25, 0.4)
        box('book', (w, 0.22, h), (x + w / 2, 1.98, z + 0.015 + h / 2), random.choice(['book1', 'book2', 'book3', 'book4']))
        x += w + 0.005
        if x > 2.7: break
box('rug', (2.6, 1.8, 0.01), (0.2, 0.6, 0.345), 'rug')
cyl('plant_pot', 0.2, 0.45, (-2.45, 1.85, 0.57), 'pot', 20)
blob('plant', 0.42, (-2.45, 1.85, 1.15), 'leaf', 0.3, seed=7)
cyl('floor_lamp_pole', 0.02, 1.6, (-2.4, -1.6, 1.14), 'brass', 8)
cyl('floor_lamp_shade', 0.22, 0.3, (-2.4, -1.6, 2.0), 'warm', 24, r2=0.14)
box('art', (0.03, 1.0, 0.7), (-2.79, -0.2, 2.0), 'brass')
box('art_canvas', (0.02, 0.9, 0.6), (-2.775, -0.2, 2.0), 'facade_dark')
# router on a shelf at the left wall
box('shelf', (0.5, 1.2, 0.05), (-2.55, 0.2, 1.4), 'wood')
box('router', (0.36, 0.26, 0.07), (-2.55, 0.2, 1.46), 'black', bevel=0.01)
box('router_led', (0.01, 0.2, 0.01), (-2.37, 0.2, 1.46), 'cyan')
for k, dy in enumerate((-0.08, 0.08)):
    cyl('antenna%d' % k, 0.012, 0.32, (-2.7, 0.2 + dy, 1.64), 'black', 8)
box('pendant_cord', (0.01, 0.01, 0.8), (0.4, 1.5, 2.9), 'black')
cyl('pendant', 0.25, 0.18, (0.4, 1.5, 2.45), 'warm', 24, r2=0.1)
export('house')

# ================================================================== signboard (nameplate; face toward -Y)
reset()
box('pedestal', (2.9, 0.6, 0.25), (0, 0, 0.125), 'stone', bevel=0.02)
box('slab', (2.6, 0.22, 1.5), (0, 0, 1.0), 'black', bevel=0.02)
box('sign_face', (2.3, 0.01, 1.2), (0, -0.115, 1.0), 'sign_face')
for (w, h, x, z) in ((2.42, 0.03, 0, 1.62), (2.42, 0.03, 0, 0.38), (0.03, 1.27, -1.2, 1.0), (0.03, 1.27, 1.2, 1.0)):
    box('frame', (w, 0.02, h), (x, -0.12, z), 'goldglow')
export('sign')

# ================================================================== street lamp (arm reaches toward -Y)
reset()
cyl('base', 0.16, 0.4, (0, 0, 0.2), 'lamppole', 12)
cyl('pole', 0.06, 5.0, (0, 0, 2.7), 'lamppole', 12, r2=0.045)
box('arm', (0.06, 1.3, 0.06), (0, -0.62, 5.1), 'lamppole')
box('head', (0.3, 0.55, 0.12), (0, -1.22, 5.05), 'lamppole', bevel=0.02)
box('lamplight', (0.24, 0.48, 0.02), (0, -1.22, 4.985), 'lamplight')
export('lamp')

# ================================================================== car (length along X, front at +X)
reset()
body = box('carpaint', (4.4, 1.82, 0.62), (0, 0, 0.62), 'carpaint', bevel=0.16)
cab = box('carpaint_cab', (2.3, 1.62, 0.55), (-0.25, 0, 1.18), 'carglass', bevel=0.08)
taper_top(cab, 0.72, 0.86, -0.1)
roof = box('carpaint_roof', (1.55, 1.42, 0.05), (-0.35, 0, 1.47), 'carpaint', bevel=0.02)
join([body, roof], 'carpaint')
for sx in (-1, 1):
    for sy in (-1, 1):
        cyl('tire', 0.34, 0.24, (sx * 1.38, sy * 0.86, 0.34), 'tire', 20, rot=(math.pi / 2, 0, 0))
        cyl('hub', 0.2, 0.25, (sx * 1.38, sy * 0.86, 0.34), 'alu', 12, rot=(math.pi / 2, 0, 0))
for sy in (-0.62, 0.62):
    box('headlight', (0.06, 0.36, 0.1), (2.2, sy, 0.78), 'headlight')
    box('taillight', (0.06, 0.38, 0.09), (-2.2, sy, 0.82), 'taillight')
box('grille', (0.04, 0.8, 0.16), (2.2, 0, 0.6), 'black')
export('car')

# ================================================================== trees (round and tall); foliage = displaced blobs
for name, shape in (('tree_round', 'round'), ('tree_tall', 'tall')):
    reset()
    trunk = cyl('trunk', 0.16, 2.6, (0, 0, 1.3), 'trunk', 10, r2=0.09)
    br = [cyl('branch', 0.07, 1.2, (0.25 * math.cos(a), 0.25 * math.sin(a), 2.3), 'trunk', 8, rot=(0.6 * math.sin(a), -0.6 * math.cos(a), 0), r2=0.03)
          for a in (0.3, 2.4, 4.3)]
    join([trunk] + br, 'trunk')
    leaves = []
    if shape == 'round':
        for k, (x, y, z, r) in enumerate([(0, 0, 3.6, 1.25), (0.7, 0.3, 3.2, 0.9), (-0.7, -0.2, 3.25, 0.95), (0.2, -0.7, 3.4, 0.85), (-0.2, 0.7, 3.5, 0.85), (0.1, 0.1, 4.3, 0.8)]):
            leaves.append(blob('leaf', r, (x, y, z), 'leaf', 0.32, seed=k))
    else:
        for k, (z, r) in enumerate([(2.6, 1.0), (3.4, 0.85), (4.15, 0.7), (4.8, 0.5)]):
            leaves.append(blob('leaf', r, (0.05 * k, 0, z), 'leaf2', 0.3, seed=10 + k))
    join(leaves, 'leaves')
    export(name)
