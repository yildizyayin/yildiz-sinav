# Okul bahçesi "minyatür diorama" — Instagram tekniklerinin hepsi Blender'ın içinde, eklentisiz:
# PBR + prosedürel gürültü (pürüzlülük çeşitliliği, bump/normal), displacement, instance scattering (geometri düğümleri),
# softbox anahtar ışık + güneş + pratik ışıklar, su kırılması, hacimsel buhar, atmosferik saçılma, parçacık (yaprak),
# spline (eğri) kamera yolu, minyatür alan derinliği. Bloom ve renk düzenlemesi kompozitte (post.py).
import bpy, math, sys, time, json
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
FR = [int(a) for a in ARGS[0].split(',')] if ARGS else [1]
OUT = ARGS[1] if len(ARGS) > 1 else '/home/claude/blend/r2'
SAMPLES = int(ARGS[2]) if len(ARGS) > 2 else 8

def nodes(m): m.use_nodes = True; return m.node_tree.nodes, m.node_tree.links
def pbr(name, rgb, rough=0.7, noise=0.0, bump=0.0, scale=8.0, metal=0.0, rgb2=None):
    m = bpy.data.materials.new(name); N, L = nodes(m); b = N['Principled BSDF']
    lin = lambda c: tuple(x ** 2.2 for x in c) + (1,)
    b.inputs['Base Color'].default_value = lin(rgb); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if noise or bump or rgb2:
        tex = N.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = scale; tex.inputs['Detail'].default_value = 6
        if rgb2:
            ramp = N.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = lin(rgb); ramp.color_ramp.elements[1].color = lin(rgb2)
            L.new(tex.outputs['Fac'], ramp.inputs['Fac']); L.new(ramp.outputs['Color'], b.inputs['Base Color'])
        if noise:   # pürüzlülük çeşitliliği
            mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = rough - noise; mr.inputs['To Max'].default_value = rough + noise
            L.new(tex.outputs['Fac'], mr.inputs['Value']); L.new(mr.outputs['Result'], b.inputs['Roughness'])
        if bump:    # bump / normal haritası
            bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump
            L.new(tex.outputs['Fac'], bu.inputs['Height']); L.new(bu.outputs['Normal'], b.inputs['Normal'])
    return m
def add(o, m): o.data.materials.append(m); return o
def box(loc, size, m, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size
    if bevel: md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 2
    return add(o, m)

GRASS = pbr('cim', (0.32, 0.6, 0.26), 0.9, 0.08, 0.4, 30, rgb2=(0.42, 0.68, 0.3))
CONC = pbr('beton', (0.78, 0.77, 0.73), 0.75, 0.2, 0.25, 14, rgb2=(0.7, 0.69, 0.66))
WALL = pbr('duvar', (0.95, 0.84, 0.62), 0.85, 0.05, 0.15, 20); ROOF = pbr('cati', (0.72, 0.24, 0.18), 0.6, 0.15, 0.3, 10)
GLASS_W = pbr('pencere', (0.55, 0.75, 0.95), 0.08, 0.0, 0.0, 1, metal=0.2)
TRUNK = pbr('govde', (0.42, 0.28, 0.17), 0.9, 0.05, 0.8, 18); LEAF = pbr('yaprak', (0.3, 0.6, 0.25), 0.8, 0.1, 0.5, 6, rgb2=(0.62, 0.66, 0.2))
SEAT = pbr('sandalye', (0.97, 0.47, 0.13), 0.35, 0.12, 0.05, 25); LEG = pbr('ayak', (0.2, 0.22, 0.26), 0.3, 0.05, 0.0, 1, metal=0.8)
STONE = pbr('tas', (0.65, 0.63, 0.6), 0.8, 0.1, 0.6, 9); BLADE = pbr('ot', (0.36, 0.66, 0.28), 0.9, 0.1, 0.0, 1, rgb2=(0.5, 0.72, 0.32))

# zemin: alt bölünmüş + displacement (gürültü dokusu)
bpy.ops.mesh.primitive_grid_add(x_subdivisions=120, y_subdivisions=120, size=60); ground = add(bpy.context.object, GRASS)
tx = bpy.data.textures.new('tepe', 'CLOUDS'); tx.noise_scale = 4.0
d = ground.modifiers.new('disp', 'DISPLACE'); d.texture = tx; d.strength = 0.18; d.mid_level = 0.5
box((0, 1.5, 0.02), (22, 13, 0.06), CONC, bevel=0.03)
# okul
box((0, 14, 4), (26, 5, 8), WALL); box((0, 14, 8.3), (27, 6, 0.6), ROOF, bevel=0.1)
for fl in range(2):
    for i in range(9): box((-10.5 + i * 2.6, 11.45, 2.2 + fl * 3.3), (1.5, 0.12, 1.8), GLASS_W, bevel=0.02)
box((0, 11.4, 1.3), (2.6, 0.14, 2.6), pbr('kapi', (0.38, 0.23, 0.14), 0.5, 0.1, 0.3, 12))
# ağaçlar: displacement ile düzensiz taç
for (x, y, s) in ((-13, 6, 1.0), (-14, -4, 1.1), (13, 5, 1.0), (14, -5, 1.2), (-9, 9, 0.9), (10, 9, 0.9)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.25 * s, depth=2.6 * s, location=(x, y, 1.3 * s)); add(bpy.context.object, TRUNK)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1.8 * s, location=(x, y, 3.4 * s)); cr = add(bpy.context.object, LEAF)
    tt = bpy.data.textures.new('tac', 'VORONOI'); tt.noise_scale = 0.6; dd = cr.modifiers.new('d', 'DISPLACE'); dd.texture = tt; dd.strength = 0.6
# 24 sandalye (4x6)
for i in range(4):
    for j in range(6):
        x, y = j * 1.3 - 3.25, i * 1.4 - 1.0
        box((x, y, 0.45), (0.6, 0.55, 0.07), SEAT, bevel=0.03); box((x, y + 0.27, 0.8), (0.6, 0.05, 0.6), SEAT, bevel=0.03)
        for dx in (-0.25, 0.25):
            for dy in (-0.22, 0.22): box((x + dx, y + dy, 0.22), (0.04, 0.04, 0.44), LEG)
# havuz/çeşme: su kırılması
bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1.6, depth=0.5, location=(7.5, -2.5, 0.25)); add(bpy.context.object, STONE)
bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1.4, depth=0.2, location=(7.5, -2.5, 0.42)); water = bpy.context.object
W = bpy.data.materials.new('su'); N, L = nodes(W); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (0.6, 0.85, 0.95, 1)
b.inputs['Roughness'].default_value = 0.03; b.inputs['Transmission Weight'].default_value = 0.55; b.inputs['Base Color'].default_value = (0.25, 0.6, 0.8, 1); b.inputs['IOR'].default_value = 1.33
wn = N.new('ShaderNodeTexNoise'); wn.inputs['Scale'].default_value = 6; wb = N.new('ShaderNodeBump'); wb.inputs['Strength'].default_value = 0.25
L.new(wn.outputs['Fac'], wb.inputs['Height']); L.new(wb.outputs['Normal'], b.inputs['Normal']); add(water, W)
for k,v in (('use_raytrace_refraction',True),('surface_render_method','DITHERED')):
    try: setattr(W,k,v)
    except Exception: pass
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.18, depth=0.3, location=(7.5, -2.5, 0.35)); add(bpy.context.object, pbr('kirmizi_tas', (0.75, 0.3, 0.25), 0.6, 0.1, 0.3, 10))
# çay ocağı tezgâhı + demlik + hacimsel buhar
box((-8, -3.5, 0.5), (1.6, 0.9, 1.0), pbr('tezgah', (0.55, 0.34, 0.2), 0.6, 0.1, 0.4, 14), bevel=0.04)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.28, location=(-8, -3.5, 1.25)); add(bpy.context.object, pbr('demlik', (0.85, 0.85, 0.88), 0.18, 0.05, 0.0, 1, metal=1.0))
bpy.ops.mesh.primitive_cube_add(size=1, location=(-8, -3.5, 2.1)); steam = bpy.context.object; steam.scale = (0.7, 0.7, 1.5)
V = bpy.data.materials.new('buhar'); N, L = nodes(V); N.remove(N['Principled BSDF']); vol = N.new('ShaderNodeVolumePrincipled')
nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3.0; nz.inputs['Detail'].default_value = 8
gr = N.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (0.5, 0.5, 0.35)
L.new(tc.outputs['Generated'], mp.inputs['Vector']); L.new(mp.outputs['Vector'], gr.inputs['Vector'])
mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; L.new(nz.outputs['Fac'], mul.inputs[0]); L.new(gr.outputs['Fac'], mul.inputs[1])
m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = 3.0; L.new(mul.outputs[0], m2.inputs[0]); L.new(m2.outputs[0], vol.inputs['Density'])
vol.inputs['Color'].default_value = (1, 1, 1, 1); L.new(vol.outputs[0], N['Material Output'].inputs['Volume']); add(steam, V)
# lamba direkleri: pratik ışıklar (yayan ampul + nokta ışık)
GLOW = bpy.data.materials.new('ampul'); N, L = nodes(GLOW); N.remove(N['Principled BSDF']); em = N.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1, 0.8, 0.45, 1); em.inputs['Strength'].default_value = 12; L.new(em.outputs[0], N['Material Output'].inputs['Surface'])
for x in (-10, 10):
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.07, depth=3.2, location=(x, -6, 1.6)); add(bpy.context.object, LEG)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=(x, -6, 3.3)); add(bpy.context.object, GLOW)
    bpy.ops.object.light_add(type='POINT', location=(x, -6, 3.3)); bpy.context.object.data.energy = 120; bpy.context.object.data.color = (1, 0.8, 0.5)
# çim tutamları: instance scattering (geometri düğümleri)
bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.035, depth=0.28, location=(0, -100, 0)); blade = add(bpy.context.object, BLADE)
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -6.6, 0.1)); patch = bpy.context.object; patch.scale = (24, 2.4, 1)
ng = bpy.data.node_groups.new('sac', 'GeometryNodeTree'); ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
gi, go = ng.nodes.new('NodeGroupInput'), ng.nodes.new('NodeGroupOutput'); dist = ng.nodes.new('GeometryNodeDistributePointsOnFaces'); dist.inputs['Density'].default_value = 60
inst = ng.nodes.new('GeometryNodeInstanceOnPoints'); oi = ng.nodes.new('GeometryNodeObjectInfo'); oi.inputs['Object'].default_value = blade
rv = ng.nodes.new('FunctionNodeRandomValue'); rv.data_type = 'FLOAT_VECTOR'; rv.inputs['Min'].default_value = (-0.3, -0.3, 0); rv.inputs['Max'].default_value = (0.3, 0.3, 6.28)
sv = ng.nodes.new('FunctionNodeRandomValue'); sv.inputs['Min'].default_value = 0.6; sv.inputs['Max'].default_value = 1.4
ng.links.new(gi.outputs[0], dist.inputs['Mesh']); ng.links.new(dist.outputs['Points'], inst.inputs['Points']); ng.links.new(oi.outputs['Geometry'], inst.inputs['Instance'])
ng.links.new(rv.outputs['Value'], inst.inputs['Rotation']); ng.links.new(sv.outputs['Value'], inst.inputs['Scale']); ng.links.new(inst.outputs[0], go.inputs[0])
gm = patch.modifiers.new('sac', 'NODES'); gm.node_group = ng
# yapraklar: parçacık sistemi (eylül sonu, sararmış yapraklar)
bpy.ops.mesh.primitive_plane_add(size=0.12, location=(0, -100, 0)); leafp = add(bpy.context.object, pbr('kuruyaprak', (0.9, 0.55, 0.15), 0.6))
bpy.ops.mesh.primitive_plane_add(size=1, location=(-4, 2, 7)); em_ = bpy.context.object; em_.scale = (12, 8, 1); em_.hide_render = True
ps = em_.modifiers.new('yaprak', 'PARTICLE_SYSTEM').particle_system.settings
ps.count = 160; ps.frame_start = -120; ps.frame_end = 200; ps.lifetime = 260; ps.render_type = 'OBJECT'; ps.instance_object = leafp; ps.particle_size = 1.0
ps.normal_factor = 0.0; ps.factor_random = 0.4; ps.use_rotations = True; ps.rotation_factor_random = 1.0; ps.angular_velocity_factor = 3.0; ps.effector_weights.gravity = 0.05
ps.use_dynamic_rotation = True; ps.brownian_factor = 0.4; ps.physics_type = 'NEWTON'
# ışık: softbox anahtar (alan ışığı) + güneş + gökyüzü + atmosferik saçılma
bpy.ops.object.light_add(type='AREA', location=(-6, -10, 8)); key = bpy.context.object; key.data.size = 2.5; key.data.energy = 1800; key.data.color = (1, 0.95, 0.88)
key.rotation_euler = (Vector((0, 0, 0)) - key.location).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(52), math.radians(8), math.radians(-40))); sun = bpy.context.object; sun.data.energy = 3.2; sun.data.angle = math.radians(0.8); sun.data.color = (1, 0.93, 0.82)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; WN, WL = w.node_tree.nodes, w.node_tree.links
sky = WN.new('ShaderNodeTexSky'); WL.new(sky.outputs[0], WN['Background'].inputs[0]); WN['Background'].inputs[1].default_value = 0.6
try: sky.sky_type = 'NISHITA'; sky.sun_elevation = math.radians(38)
except Exception: pass
wv = WN.new('ShaderNodeVolumeScatter'); wv.inputs['Density'].default_value = 0.0025; WL.new(wv.outputs[0], WN['World Output'].inputs['Volume'])  # havada derinlik/sis
# kamera: eğri (spline) yol + minyatür alan derinliği (tilt-shift hissi)
bpy.ops.curve.primitive_bezier_curve_add(); path = bpy.context.object
sp = path.data.splines[0].bezier_points; sp[0].co = (14, -20, 15); sp[0].handle_left = (16, -18, 15); sp[0].handle_right = (10, -22, 15)
sp[1].co = (-12, -19, 12); sp[1].handle_left = (-7, -22, 13); sp[1].handle_right = (-15, -16, 12)
for p in sp: p.handle_left_type = p.handle_right_type = 'FREE'
path.data.path_duration = 240
bpy.ops.object.empty_add(location=(0, 1.0, 0.5)); tgt = bpy.context.object
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam; cam.data.lens = 62
fp = cam.constraints.new('FOLLOW_PATH'); fp.target = path; fp.use_curve_follow = False
path.data.eval_time = 0; path.data.keyframe_insert('eval_time', frame=1); path.data.eval_time = 240; path.data.keyframe_insert('eval_time', frame=240)
tr = cam.constraints.new('TRACK_TO'); tr.target = tgt; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cam.data.dof.use_dof = True; cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = 0.5
# motor
sc.render.engine = 'BLENDER_EEVEE'; ee = sc.eevee; ee.taa_render_samples = SAMPLES
for k, v in (('use_raytracing', True), ('use_shadows', True), ('volumetric_tile_size', '4'), ('volumetric_samples', 64), ('shadow_ray_count', 2), ('shadow_step_count', 8), ('use_gtao', True)):
    try: setattr(ee, k, v)
    except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = 960, 540
sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = 0.8
try: sc.view_settings.look = 'AgX - Base Contrast'
except Exception: pass
sc.frame_start, sc.frame_end = 1, 240
for f in FR:
    sc.frame_set(f); sc.render.filepath = f'{OUT}_{f:04d}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('KARE', f, round(time.time() - t, 1), flush=True)
