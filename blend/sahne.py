# MAT.6.1.1 stil karesi: okul bahçesi, 24 sandalye 4x6 dizilim. Workbench (hızlı, çizgi-film benzeri), saydam arka plan.
import bpy, math, json, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def mat(name, rgb):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.diffuse_color = (*rgb, 1); return m
def box(loc, size, m, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot)); o = bpy.context.object; o.scale = size; o.data.materials.append(m); return o
def cyl(loc, r, d, m, v=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=loc); o = bpy.context.object; o.data.materials.append(m); return o
def cone(loc, r, d, m, v=12):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, depth=d, location=loc); o = bpy.context.object; o.data.materials.append(m); return o
def sphere(loc, r, m):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=loc); o = bpy.context.object; o.data.materials.append(m); return o

GRASS, CONC, WALL, ROOF, WIN, TRUNK, LEAF, LEAF2 = mat('cim', (0.36, 0.66, 0.32)), mat('beton', (0.83, 0.82, 0.78)), mat('duvar', (0.96, 0.86, 0.66)), mat('cati', (0.75, 0.25, 0.2)), mat('cam', (0.45, 0.68, 0.9)), mat('govde', (0.45, 0.3, 0.18)), mat('yaprak', (0.27, 0.58, 0.28)), mat('yaprak2', (0.4, 0.68, 0.3))
SEAT, LEG, LINE, CONE = mat('sandalye', (0.95, 0.47, 0.14)), mat('ayak', (0.25, 0.27, 0.32)), mat('cizgi', (1, 1, 1)), mat('koni', (1.0, 0.55, 0.1))

box((0, 0, -0.05), (60, 60, 0.1), GRASS)
box((0, 2, 0.0), (22, 14, 0.04), CONC)              # bahçe zemini
# okul binası
box((0, 14, 4), (26, 5, 8), WALL); box((0, 14, 8.3), (27, 6, 0.6), ROOF)
for fl in range(2):
    for i in range(9): box((-10.5 + i * 2.6, 11.45, 2.2 + fl * 3.3), (1.5, 0.1, 1.8), WIN)
box((0, 11.4, 1.3), (2.6, 0.12, 2.6), mat('kapi', (0.35, 0.22, 0.14)))
# ağaçlar
for (x, y) in ((-13, 6), (-14, -4), (13, 5), (14, -5), (-9, 9), (10, 9)):
    cyl((x, y, 1.2), 0.25, 2.4, TRUNK); sphere((x, y, 3.2), 1.7, LEAF); sphere((x + 0.6, y - 0.4, 3.9), 1.1, LEAF2)
# 24 sandalye: 4 sıra x 6 sütun
chairs = []
for i in range(4):
    for j in range(6):
        x, y = j * 1.3 - 3.25, i * 1.4 - 1.5
        s = box((x, y, 0.45), (0.6, 0.55, 0.08), SEAT); box((x, y + 0.26, 0.8), (0.6, 0.06, 0.6), SEAT)
        for dx in (-0.25, 0.25):
            for dy in (-0.22, 0.22): box((x + dx, y + dy, 0.22), (0.05, 0.05, 0.44), LEG)
        chairs.append((x, y))
for x in (-6, 6): cone((x, -4.5, 0.3), 0.25, 0.6, CONE)

bpy.ops.object.camera_add(location=(7.5, -12.5, 4.2)); cam = bpy.context.object
d = Vector((-0.5, 0.5, 1.3)) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 32; sc.camera = cam
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading
sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_shadows = True; sh.shadow_intensity = 0.45; sh.show_cavity = True; sh.cavity_type = 'BOTH'
sh.show_object_outline = True; sh.object_outline_color = (0.1, 0.1, 0.12); sc.display.light_direction = (0.5, -0.4, 0.75)
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
sh.studio_light = 'outdoor.sl' if 'outdoor.sl' in [l.name for l in bpy.context.preferences.studio_lights] else sh.studio_light
sh.show_specular_highlight = False
sh.cavity_ridge_factor = 0.6; sh.cavity_valley_factor = 0.8
sc.display.render_aa = '8'
sc.render.filepath = '/home/claude/blend/kare.png'; bpy.ops.render.render(write_still=True)
# karakter yerleri (yer düzlemindeki ayak noktaları) -> ekran koordinatları
spots = {'aras': (-4.6, -3.6), 'kenan': (-3.6, -4.1), 'leyla': (3.4, -4.2)}
out = {}
for k, (x, y) in spots.items():
    p = world_to_camera_view(sc, cam, Vector((x, y, 0))); top = world_to_camera_view(sc, cam, Vector((x, y, 1.45)))
    out[k] = [p.x * 1280, (1 - p.y) * 720, (p.y - top.y) * -720]
json.dump(out, open('/home/claude/blend/yerler.json', 'w'))
