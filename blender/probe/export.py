import bpy, pathlib, sys, math
folder=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.18,depth=.05,rotation=(0,math.pi/2,0))
o=bpy.context.object
o.name='SM_AceLapProbe'
bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
b=o.modifiers.new('Machined edges','BEVEL')
b.width=.006
b.segments=3
o.data.materials.append(bpy.data.materials.new('ProbeMetal'))
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Probe.blend'))
bpy.ops.export_scene.fbx(filepath=str(folder/'SM_AceLapProbe.fbx'),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',mesh_smooth_type='FACE',bake_anim=False,add_leaf_bones=False)
print('FBX_OK',o.dimensions[:])

