"""Fabricated roof trusses and hanging fixture housings. Coordinates in showroom metres."""
import bpy, math, os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
def bar(a,b,r):
    a,b=[Vector((x,-z,y)) for x,y,z in (a,b)]
    bpy.ops.mesh.primitive_cylinder_add(vertices=8,radius=r,depth=(a-b).length,location=(a+b)/2)
    obj=bpy.context.object
    obj.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
for z in [-5.6,-1.9,2.3]:
    for y in [4.28,4.62]:
        for dz in [-.1,.1]: bar((-9,y,z+dz),(9,y,z+dz),.032)
    for i in range(36):
        x=i*.5-9
        for s in [-1,1]:
            bar((x,4.28,z+s*.1),(x+.5,4.62,z+s*.1),.013)
            bar((x,4.62,z+s*.1),(x+.5,4.28,z+s*.1),.013)
        bar((x,4.28,z-.1),(x,4.28,z+.1),.018)
    for x in [-2.35,2.35]:
        for side in [-1,1]:
            bar((x+side*.91,4.56,z),(x+side*.91,3.99,z),.009)
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,3.967))
        bpy.context.object.dimensions=(2.36,.42,.095)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.join()
obj=bpy.context.object
obj.name='Galvanized steel'
mat=bpy.data.materials.new('Brushed graphite')
mat.diffuse_color=(.148,.161,.184,1)
mat.metallic=.69
mat.roughness=.36
obj.data.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('blender/source/WorkshopRig.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/models/WorkshopRig.glb'),export_format='GLB')
