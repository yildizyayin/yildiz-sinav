# Okul futbol sahası (Kartallar) — python3 saha.py -- <kamera>
import sys, os, math, time
A = sys.argv[sys.argv.index('--') + 1:]; CAM = A[0]
os.environ['NOPAVE'] = '1'
exec(open('/home/claude/blend/ortam.py').read())
OUT = '/home/claude/blend/saha'; os.makedirs(OUT, exist_ok=True)
LINE = flat('cizgi2', (0.96, 0.96, 0.94), 0.6); WHITE = flat('direk3', (0.97, 0.97, 0.97), 0.25)
GL = 9.0  # kale çizgisi y
def ln(x, y, w, h): box((x, y, 0.025), (w, h, 0.01), LINE)
ln(0, GL, 30, 0.12)                       # kale çizgisi
ln(0, GL - 16.5, 40.3, 0.12); ln(-20.15, GL - 8.25, 0.12, 16.5); ln(20.15, GL - 8.25, 0.12, 16.5)  # ceza sahası
ln(0, GL - 5.5, 18.3, 0.12); ln(-9.15, GL - 2.75, 0.12, 5.5); ln(9.15, GL - 2.75, 0.12, 5.5)        # kale alanı
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.12, depth=0.01, location=(0, GL - 11, 0.03)); bpy.context.object.data.materials.append(LINE)  # penaltı noktası
for x in (-3.66, 3.66): bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.06, depth=2.44, location=(x, GL, 1.22)); bpy.context.object.data.materials.append(WHITE)
bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.06, depth=7.44, location=(0, GL, 2.44), rotation=(0, math.pi / 2, 0)); bpy.context.object.data.materials.append(WHITE)
# file
NET = flat('ag', (0.95, 0.95, 0.95), 0.6)
def net(loc, size, rot):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=int(size[0] * 9), y_subdivisions=int(size[1] * 9), size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = (size[0], size[1], 1)
    m = o.modifiers.new('w', 'WIREFRAME'); m.thickness = 0.006; o.data.materials.append(NET)
net((0, GL + 1.0, 1.22), (7.32, 2.44), (math.pi / 2 - .35, 0, 0)); net((-3.66, GL + .5, 1.22), (1.0, 2.44), (math.pi / 2, 0, math.pi / 2)); net((3.66, GL + .5, 1.22), (1.0, 2.44), (math.pi / 2, 0, math.pi / 2))
# top
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=(0, GL - 11, 0.13)); ball = bpy.context.object
BM = bpy.data.materials.new('top'); BM.use_nodes = True; N, L = BM.node_tree.nodes, BM.node_tree.links; vt = N.new('ShaderNodeTexVoronoi'); vt.inputs['Scale'].default_value = 6
ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = (0.02, 0.02, 0.02, 1); ramp.color_ramp.elements[0].position = 0.18; ramp.color_ramp.elements[1].position = 0.2; ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
L.new(vt.outputs['Distance'], ramp.inputs['Fac']); L.new(ramp.outputs['Color'], N['Principled BSDF'].inputs['Base Color']); ball.data.materials.append(BM)
CAMS = {'penalti': ((0.6, GL - 17.5, 1.6), 30, (0, GL, 1.1)), 'yan': ((-15, GL - 13, 4.5), 28, (0, GL - 4, 0.8)), 'genis': ((10, GL - 30, 9), 30, (0, GL - 6, 0.5))}
loc, lens, tl = CAMS[CAM]
bpy.ops.object.empty_add(location=tl); tgt = bpy.context.object
bpy.ops.object.camera_add(location=loc); cam = bpy.context.object; sc.camera = cam; cam.data.lens = lens
tr = cam.constraints.new('TRACK_TO'); tr.target = tgt; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cam.data.dof.use_dof = CAM == 'penalti'; cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = 5.6
sc.render.engine = 'BLENDER_EEVEE'; ee = sc.eevee; ee.taa_render_samples = 12
for k, v in (('use_raytracing', True), ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8), ('use_gtao', True)):
    try: setattr(ee, k, v)
    except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
sc.render.filepath = f'{OUT}/{CAM}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('KARE', CAM, round(time.time() - t0, 1), flush=True)
