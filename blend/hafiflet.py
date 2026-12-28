import bpy, sys
n, ratio = sys.argv[sys.argv.index('--')+1], float(sys.argv[sys.argv.index('--')+2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f'/home/claude/varlik/ph/m/{n}/{n}.gltf')
tot0=tot1=0
for o in list(bpy.context.scene.objects):
    if o.type!='MESH': continue
    tot0+=len(o.data.polygons)
    m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio
    bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d'); tot1+=len(o.data.polygons)
bpy.ops.wm.save_as_mainfile(filepath=f'/home/claude/varlik/ph/lite/{n}.blend')
print('HAFIF',n,tot0,'->',tot1,flush=True)
