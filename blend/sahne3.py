# Okul bahçesi — Poly Haven (CC0) modeller, dokular ve gökyüzü HDRI ile
import bpy, math, sys, time, os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
PH = '/home/claude/varlik/ph/'
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = A[0] if A else '/home/claude/blend/r3'
SAMPLES = int(A[1]) if len(A) > 1 else 16
CAM = A[2] if len(A) > 2 else 'genel'

def lib(name):
    """Modeli bir kez içe aktar, koleksiyon olarak sakla (örnekleme için)."""
    col = bpy.data.collections.new(name)
    before = set(bpy.data.objects)
    lite = f'{PH}lite/{name}.blend'
    if os.path.exists(lite):
        with bpy.data.libraries.load(lite) as (src, dst): dst.objects = src.objects
        for o in dst.objects: sc.collection.objects.link(o)
    else: bpy.ops.import_scene.gltf(filepath=f'{PH}m/{name}/{name}.gltf')
    for o in set(bpy.data.objects) - before:
        for c in o.users_collection: c.objects.unlink(o)
        col.objects.link(o)
    return col
def put(col, loc, rot=0.0, s=1.0):
    o = bpy.data.objects.new(col.name, None); o.instance_type = 'COLLECTION'; o.instance_collection = col
    o.location = loc; o.rotation_euler = (0, 0, rot); o.scale = (s, s, s); sc.collection.objects.link(o); return o

def tex_mat(name, folder, scale, disp=0.0, tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, scale)
    L.new(tc.outputs['UV'], mp.inputs['Vector'])
    def img(f, col=True):
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{PH}t/{folder}/{f}.jpg')
        if not col: t.image.colorspace_settings.name = 'Non-Color'
        L.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    d = img('diff')
    if tint:
        mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
        L.new(d.outputs['Color'], mx.inputs['A']); mx.inputs['B'].default_value = tint + (1,); L.new(mx.outputs['Result'], b.inputs['Base Color'])
    else: L.new(d.outputs['Color'], b.inputs['Base Color'])
    L.new(img('rough', False).outputs['Color'], b.inputs['Roughness'])
    nm = N.new('ShaderNodeNormalMap'); L.new(img('nor', False).outputs['Color'], nm.inputs['Color']); L.new(nm.outputs['Normal'], b.inputs['Normal'])
    if disp:
        dn = N.new('ShaderNodeDisplacement'); dn.inputs['Scale'].default_value = disp
        L.new(img('disp', False).outputs['Color'], dn.inputs['Height']); L.new(dn.outputs['Displacement'], N['Material Output'].inputs['Displacement'])
        try: m.displacement_method = 'BOTH'
        except Exception: pass
    return m
def plane(loc, size, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    # UV'leri metre ölçeğine getir
    for lp in o.data.uv_layers.active.data: pass
    for poly in o.data.polygons:
        for li in poly.loop_indices:
            v = o.data.vertices[o.data.loops[li].vertex_index].co
            o.data.uv_layers.active.data[li].uv = (v.x if abs(rot[0]) < 0.1 else v.x, v.y if abs(rot[0]) < 0.1 else v.z)
    return o
def box(loc, size, m, uvscale=1.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.cube_project(cube_size=uvscale); bpy.ops.object.mode_set(mode='OBJECT')
    o.data.materials.append(m); return o
def flat(name, rgb, rough=0.5, metal=0.0, em=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb + (1,); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if em: b.inputs['Emission Color'].default_value = rgb + (1,); b.inputs['Emission Strength'].default_value = em
    return m

GRASS = tex_mat('cim', 'leafy_grass', 0.4, tint=(0.75, 1.0, 0.65))
PAVE = tex_mat('kaldirim', 'brick_pavement_02', 0.45, disp=0.03)
WALL = tex_mat('siva', 'painted_plaster_wall', 0.3, tint=(1.0, 0.86, 0.62))
ROOF = tex_mat('kiremit', 'clay_roof_tiles_02', 0.5)
GLASS = flat('cam', (0.05, 0.09, 0.13), 0.04, 0.9); FRAME = flat('cerceve', (0.92, 0.92, 0.9), 0.4)

# zemin
plane((0, 0, 0), (120, 120), GRASS)
plane((0, 2, 0.02), (24, 15), PAVE)
# okul binası (gerçek ölçek: 3 kat)
box((0, 16, 5.5), (30, 6, 11), WALL, 2.0)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 16, 11.9)); r = bpy.context.object; r.scale = (31.5, 7.4, 1.6)
bpy.ops.object.transform_apply(scale=True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
for v in r.data.vertices:
    if v.co.z > 0: v.co.y *= 0.15
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.cube_project(cube_size=2.0); bpy.ops.object.mode_set(mode='OBJECT'); r.data.materials.append(ROOF)
for fl in range(3):
    for i in range(10):
        x = -12.6 + i * 2.8
        if fl == 0 and i in (4, 5): continue
        box((x, 12.96, 1.9 + fl * 3.4), (1.6, 0.1, 1.9), FRAME); box((x, 12.92, 1.9 + fl * 3.4), (1.4, 0.1, 1.7), GLASS)
box((0, 12.95, 1.4), (3.2, 0.12, 2.8), flat('kapi', (0.16, 0.3, 0.5), 0.35))
box((0, 12.7, 3.05), (4.0, 1.0, 0.15), FRAME)
box((0, 12.93, 0.45), (30.2, 0.1, 0.9), flat('supurgelik', (0.55, 0.2, 0.15), 0.6))
for zz in (3.6, 7.0): box((0, 12.94, zz), (30.1, 0.12, 0.22), FRAME)
box((0, 12.92, 9.9), (9, 0.08, 0.9), flat('tabela', (0.12, 0.25, 0.55), 0.4))
# bayrak direği
box((-13.5, 9.5, 4), (0.08, 0.08, 8), flat('direk', (0.8, 0.8, 0.82), 0.25, 1.0))
box((-12.6, 9.5, 7.3), (1.8, 0.03, 1.2), flat('bayrak', (0.86, 0.05, 0.08), 0.6))

C = {n: lib(n) for n in ('plastic_monobloc_chair_01', 'standing_chalkboard_01', 'island_tree_01', 'tree_small_02', 'painted_wooden_bench',
                         'street_lamp_01', 'planter_box_01', 'wooden_picnic_table', 'modular_chainlink_fence', 'football', 'rock_moss_set_01', 'potted_plant_01')}
# 24 sandalye 4x6 — tahtaya dönük
for i in range(4):
    for j in range(6):
        put(C['plastic_monobloc_chair_01'], (j * 0.85 - 2.125, i * 1.0 - 0.6, 0.02), math.pi)
put(C['standing_chalkboard_01'], (0, -3.3, 0.02), 0)
for (x, y, n, s) in ((-14, 4, 'island_tree_01', 1.1), (14, 5, 'island_tree_01', 1.0), (-15, -7, 'tree_small_02', 1.4), (15, -6, 'island_tree_01', 0.9), (-9, 11, 'tree_small_02', 1.2), (10, 11, 'tree_small_02', 1.1)):
    put(C[n], (x, y, 0), x * 0.3, s)
for x in (-8, 8): put(C['painted_wooden_bench'], (x, -5.4, 0.02), 0)
for x in (-11.5, 11.5): put(C['street_lamp_01'], (x, -5.6, 0.02), 0)
for x in (-6, -3, 3, 6): put(C['planter_box_01'], (x, 9.2, 0.02), 0)
put(C['wooden_picnic_table'], (8.5, 3.5, 0.02), 0.4)
put(C['football'], (5.6, -2.0, 0.13))
put(C['rock_moss_set_01'], (-12, -3, 0), 0.8)
for k in range(9): put(C['modular_chainlink_fence'], (-20 + k * 5, -12, 0), 0)
put(C['potted_plant_01'], (-2.4, 12.4, 0.02)); put(C['potted_plant_01'], (2.4, 12.4, 0.02))

# ışık: HDRI gökyüzü + güneş
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links
env = N.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(f'{PH}hdri/kloofendal_48d_partly_cloudy_puresky.hdr')
mp = N.new('ShaderNodeMapping'); tc = N.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(120))
L.new(tc.outputs['Generated'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], env.inputs['Vector']); L.new(env.outputs['Color'], N['Background'].inputs['Color'])
N['Background'].inputs['Strength'].default_value = 1.0
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), math.radians(10), math.radians(-35))); s = bpy.context.object; s.data.energy = 4.0; s.data.angle = math.radians(1.5); s.data.color = (1, 0.95, 0.86)

# kamera
bpy.ops.object.empty_add(location=(0, 1.5, 1.6)); tgt = bpy.context.object
P = {'genel': ((11, -17, 7.5), 35), 'alcak': ((4.5, -9, 1.5), 30), 'tahta': ((-2.6, -6.5, 1.4), 32)}
loc, lens = P[CAM]
bpy.ops.object.camera_add(location=loc); cam = bpy.context.object; sc.camera = cam; cam.data.lens = lens
if CAM == 'tahta': tgt.location = (0.6, 0.5, 0.9)
t = cam.constraints.new('TRACK_TO'); t.target = tgt; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
cam.data.dof.use_dof = CAM != 'genel'; cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = 2.8

sc.render.engine = 'BLENDER_EEVEE'; ee = sc.eevee; ee.taa_render_samples = SAMPLES
for k, v in (('use_raytracing', True), ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8), ('use_gtao', True)):
    try: setattr(ee, k, v)
    except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 960, 540
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.render.filepath = f'{OUT}_{CAM}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('KARE', CAM, round(time.time() - t0, 1), flush=True)
