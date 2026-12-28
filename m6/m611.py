# MAT.6.1.1 Şenlik Sandalyeleri — Blender planları. Kullanım: python3 m611.py -- <mod> <kare1,kare2|all> [örnek]
import sys, os, json, math, time
A = sys.argv[sys.argv.index('--') + 1:]; MOD = A[0]; SEL = A[1]; SAMPLES = int(A[2]) if len(A) > 2 else 12
exec(open('/home/claude/blend/ortam.py').read())
from bpy_extras.object_utils import world_to_camera_view
OUT = f'/home/claude/blend/m611/{MOD}'; os.makedirs(OUT, exist_ok=True)
SP, RG, CY = 0.74, 1.05, 1.2       # sandalye aralığı, sıra aralığı, düzen merkezi
def layout(r):
    if r == 5:  # 5 sıra dörder + 4 artan
        P = [((j - 1.5) * SP, CY + (i - 2) * RG) for i in range(5) for j in range(4)]
        return P + [(6.2 + (k % 2) * 0.75, CY - 0.4 + (k // 2) * 0.9) for k in range(4)]
    c = 24 // r
    return [((j - (c - 1) / 2) * SP, CY + (i - (r - 1) / 2) * RG) for i in range(r) for j in range(c)]
chairs = [put(C['plastic_monobloc_chair_01'], (0, 0, 0.02), math.pi) for _ in range(24)]
def setlay(P):
    for o, (x, y) in zip(chairs, P): o.location = (x, y, 0.02)
ease = lambda u: u * u * (3 - 2 * u)
def mix(P, Q, u):
    # her sandalye kendi yerine kısa bir yay çizerek gider
    return [(p[0] + (q[0] - p[0]) * ease(u), p[1] + (q[1] - p[1]) * ease(u)) for p, q in zip(P, Q)]
frames = []   # (ad, sandalye düzeni, koni durumu)
if MOD == 'ust':
    seq = [1, 2, 3, 4, 5]; N = 10
    for a, b in zip(seq, seq[1:]):
        for k in range(N): frames.append((f'{a}{b}_{k:02d}', mix(layout(a), layout(b), k / N), None))
    frames.append(('5_end', layout(5), None))
elif MOD in ('genel', 'alcak'):
    frames = [('1x24', layout(1), None), ('4x6', layout(4), None)]
elif MOD == 'pist':
    st = []
    for o in (3, 6, 9, 12): st.append(('k%02d' % o, [x for x in range(3, o + 1, 3)], []))
    for b in (4, 8, 12): st.append(('b%02d' % b, [3, 6, 9, 12], list(range(4, b + 1, 4))))
    st.append(('tum', list(range(3, 25, 3)), list(range(4, 25, 4))))
    frames = [(n, [(x, 5.6) for x in [0] * 0], (o, b)) for n, o, b in st]
# kamera
bpy.ops.object.empty_add(location=(0, 1.2, 0.4)); tgt = bpy.context.object
CAMS = {'ust': ((0, -9.5, 10.5), 28, (0, 1.6, 0)), 'genel': ((12, -17, 7.5), 34, (0, 1.5, 1.2)), 'alcak': ((4.8, -8.8, 1.45), 30, (0, 1.3, 0.8)), 'pist': ((0.0, -11.0, 3.6), 24, (0.0, -0.4, 0.2))}
loc, lens, tl = CAMS[MOD]; tgt.location = tl
bpy.ops.object.camera_add(location=loc); cam = bpy.context.object; sc.camera = cam; cam.data.lens = lens
tr = cam.constraints.new('TRACK_TO'); tr.target = tgt; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cam.data.dof.use_dof = MOD in ('alcak', 'pist'); cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = 3.5
# pist: adım çizgileri ve koniler
STEP = 0.56; X0 = -6.7; TY = -1.4
cones = {}
if MOD == 'pist':
    setlay(layout(4))
    for o in chairs: o.location.y += 3.2
    for o in sc.objects:
        if o.instance_collection and o.instance_collection.name == 'standing_chalkboard_01': o.hide_render = True
    LINE = flat('cizgi', (0.95, 0.95, 0.92), 0.6)
    box((X0 + 12 * STEP, TY, 0.035), (25 * STEP, 0.06, 0.01), LINE)
    for k in range(25): box((X0 + k * STEP, TY, 0.035), (0.05, 0.5, 0.012), LINE)
    OR = flat('turuncu', (0.95, 0.35, 0.05), 0.45); BL = flat('mavi', (0.1, 0.35, 0.95), 0.45); WH = flat('beyaz', (0.95, 0.95, 0.95), 0.5)
    def cone(x, y, m):
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.2, radius2=0.035, depth=0.55, location=(x, y, 0.295)); c = bpy.context.object; c.data.materials.append(m)
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.135, depth=0.08, location=(x, y, 0.36)); w = bpy.context.object; w.data.materials.append(WH)
        box((x, y, 0.03), (0.4, 0.4, 0.04), m); return [c, w, bpy.context.object]
    for k in range(3, 25, 3): cones[('o', k)] = cone(X0 + k * STEP, TY + 0.28, OR)
    for k in range(4, 25, 4): cones[('b', k)] = cone(X0 + k * STEP, TY - 0.28, BL)
sc.render.engine = 'BLENDER_EEVEE'; ee = sc.eevee; ee.taa_render_samples = SAMPLES
for k, v in (('use_raytracing', True), ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8), ('use_gtao', True)):
    try: setattr(ee, k, v)
    except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sel = None if SEL == 'all' else set(SEL.split(','))
proj = {}
for name, P, cs in frames:
    if MOD != 'pist': setlay(P)
    if cs:
        for (kind, k), objs in cones.items():
            on = (kind == 'o' and k in cs[0]) or (kind == 'b' and k in cs[1])
            for o in objs: o.hide_render = not on
    bpy.context.view_layer.update()
    pr = lambda v: [round(c, 4) for c in world_to_camera_view(sc, cam, Vector(v))[:2]]
    proj[name] = {'chairs': [pr((o.location.x, o.location.y, 0.9)) for o in chairs]}
    if MOD == 'pist': proj[name]['steps'] = [pr((X0 + k * STEP, TY - 0.45, 0.02)) for k in range(25)]
    if sel is not None and name not in sel: continue
    if os.path.exists(f'{OUT}/{name}.png') and os.environ.get('FORCE') != '1': continue
    sc.render.filepath = f'{OUT}/{name}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('KARE', MOD, name, round(time.time() - t0, 1), flush=True)
json.dump(proj, open(f'{OUT}/proj.json', 'w'))
