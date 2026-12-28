import bpy, sys, os, math
from mathutils import Vector
K='/home/claude/varlik/kenney/3d/'
L=[l.split(':') for l in sys.argv[sys.argv.index('--')+1].split(',')]
for kit,name in L:
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    p=f'{K}{kit}/'
    f=[os.path.join(r,x) for r,_,fs in os.walk(p) for x in fs if x==name+'.glb']
    if not f: print('YOK',kit,name); continue
    bpy.ops.import_scene.gltf(filepath=f[0])
    obs=[o for o in sc.objects if o.type=='MESH']
    pts=[o.matrix_world@Vector(c) for o in obs for c in o.bound_box]
    mn=Vector((min(p.x for p in pts),min(p.y for p in pts),min(p.z for p in pts))); mx=Vector((max(p.x for p in pts),max(p.y for p in pts),max(p.z for p in pts)))
    c=(mn+mx)/2; r=(mx-mn).length/2
    bpy.ops.object.camera_add(location=c+Vector((1,-1.3,0.9)).normalized()*r*2.6); cam=bpy.context.object; sc.camera=cam
    cam.rotation_euler=(c-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.lens=50
    bpy.ops.object.light_add(type='SUN',rotation=(math.radians(50),0,math.radians(-35))); bpy.context.object.data.energy=3.5
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.75,0.85,0.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=0.8
    sc.render.engine='BLENDER_EEVEE'; sc.eevee.taa_render_samples=4; sc.render.resolution_x=sc.render.resolution_y=260
    sc.view_settings.view_transform='AgX'
    sc.render.filepath=f'/home/claude/blend/katalog/{kit}__{name}.png'; bpy.ops.render.render(write_still=True); print('OK',name,flush=True)
