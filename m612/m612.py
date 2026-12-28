# MAT.6.1.2 "1236 Kitap" — kitap masalı bahçe planları. python3 m612.py -- <kamera> [örnek]
import sys, os, math, time, json
A = sys.argv[sys.argv.index('--') + 1:]; CAM = A[0]; SAMPLES = int(A[1]) if len(A) > 1 else 12
exec(open('/home/claude/blend/ortam.py').read())
from bpy_extras.object_utils import world_to_camera_view
OUT = '/home/claude/blend/m612'; os.makedirs(OUT, exist_ok=True)
def dims(col):
    pts = [o.matrix_world @ Vector(c) for o in col.all_objects if o.type == 'MESH' for c in o.bound_box]
    return Vector((max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts), max(p.z for p in pts) - min(p.z for p in pts)))
for n in ('painted_wooden_table', 'cardboard_box_01', 'book_encyclopedia_set_01'): C[n] = lib(n)
D = {n: dims(C[n]) for n in ('painted_wooden_table', 'cardboard_box_01', 'book_encyclopedia_set_01')}; print('BOYUT', {k: [round(x, 2) for x in v] for k, v in D.items()}, flush=True)
SP, RG, CY = 0.74, 1.05, 2.6
for i in range(4):
    for j in range(6): put(C['plastic_monobloc_chair_01'], ((j - 2.5) * SP, CY + (i - 1.5) * RG, 0.02), math.pi)
TH = D['painted_wooden_table'].z; BW = D['book_encyclopedia_set_01']
for k, x in enumerate((-2.6, 0.0, 2.6)):
    put(C['painted_wooden_table'], (x, -0.4, 0.02), 0)
    for r in range(3):
        for h in range(2): put(C['book_encyclopedia_set_01'], (x - 0.55 + r * 0.55, -0.4 + (0.12 if h else -0.12), TH + 0.02), (r * 0.7 + k) % 3 * 0.08 + (math.pi / 2 if BW.x < BW.y else 0))
for (x, y, rz) in ((-4.6, -0.9, .3), (-4.1, -1.6, -.2), (4.4, -1.2, .5), (4.9, -0.5, .1), (1.2, -1.9, .8)):
    put(C['cardboard_box_01'], (x, y, 0.02), rz)
# süsleme bayrakları (bunting) — iki direk arası ip
poles = [(-6.0, 1.0), (6.0, 1.0)]
PM = flat('direk2', (0.85, 0.85, 0.88), 0.3, 0.8)
for (x, y) in poles: box((x, y, 1.6), (0.06, 0.06, 3.2), PM)
cols = [(0.86, 0.05, 0.08), (1, 1, 1), (0.95, 0.75, 0.1), (0.15, 0.45, 0.95), (0.2, 0.7, 0.3)]
FM = [flat(f'bayrakcik{i}', c, 0.6) for i, c in enumerate(cols)]
N = 26
for k in range(N):
    u = k / (N - 1); x = -6 + 12 * u; z = 3.1 - 0.7 * math.sin(math.pi * u)
    bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.16, depth=0.32, location=(x, 1.0, z - 0.17), rotation=(math.pi / 2, math.pi, 0))
    o = bpy.context.object; o.scale = (1, 1, 0.05); o.data.materials.append(FM[k % 5])
if CAM == 'masa':
    for o in sc.objects:
        if o.instance_collection and o.instance_collection.name == 'standing_chalkboard_01': o.hide_render = True
CAMS = {'alcak': ((4.8, -8.8, 1.45), 28, (0, 1.0, 0.9)), 'masa': ((1.8, -4.6, 1.5), 30, (0.2, -0.4, 0.85)), 'ust': ((0, -8.5, 9.5), 26, (0, 0.8, 0))}
loc, lens, tl = CAMS[CAM]
bpy.ops.object.empty_add(location=tl); tgt = bpy.context.object
bpy.ops.object.camera_add(location=loc); cam = bpy.context.object; sc.camera = cam; cam.data.lens = lens
tr = cam.constraints.new('TRACK_TO'); tr.target = tgt; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cam.data.dof.use_dof = CAM != 'ust'; cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = 3.2
sc.render.engine = 'BLENDER_EEVEE'; ee = sc.eevee; ee.taa_render_samples = SAMPLES
for k, v in (('use_raytracing', True), ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8), ('use_gtao', True)):
    try: setattr(ee, k, v)
    except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
bpy.context.view_layer.update()
pr = lambda v: [round(c, 4) for c in world_to_camera_view(sc, cam, Vector(v))[:2]]
json.dump({'boxes': [pr((x, y, 0.4)) for (x, y, _) in ((-4.6, -0.9, 0), (-4.1, -1.6, 0), (4.4, -1.2, 0), (4.9, -0.5, 0), (1.2, -1.9, 0))], 'tables': [pr((x, -0.4, TH + 0.3)) for x in (-2.6, 0, 2.6)]}, open(f'{OUT}/{CAM}.json', 'w'))
sc.render.filepath = f'{OUT}/{CAM}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('KARE', CAM, round(time.time() - t0, 1), flush=True)
