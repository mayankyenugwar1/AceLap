# Right-handed wheel-local assembly, +X faces outboard. Centre at the axle.
import bpy,math,pathlib
from math import cos,sin,pi
root=pathlib.Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
def shape(name,profiles,rounding):
 verts=[];faces=[]
 for profile in profiles:
  start=len(verts);n=len(profile)//2
  verts.extend([(x,-z,y) for x,y,z in profile])
  faces.extend([tuple(start+i for i in range(n)),tuple(start+n+i for i in reversed(range(n)))])
  for i in range(n):
   j=(i+1)%n
   faces.append((start+i,start+n+i,start+n+j,start+j))
 data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
 o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o)
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
 mod=o.modifiers.new('Machined bevel','BEVEL');mod.width=rounding;mod.segments=3
 bpy.ops.object.select_all(action='DESELECT')
for n in [5,6,7]:
 profiles=[]
 for i in range(n):
  a=i*2*pi/n
  profiles.append([(x+.014*sin(10*r),r*cos(a)-w*sin(a),r*sin(a)+w*cos(a)) for x in [.12,.145] for r,w in [(.03,-.03),(.103,-.028),(.264,-.023),(.273,.025),(.244,.012),(.108,.028),(.032,.031)]])
 shape('Forge'+str(n),profiles,.004)
shape('Caliper',[[(x,y,z) for x in [.084,.107] for y,z in [(-.094,-.178),(-.065,-.218),(.059,-.218),(.094,-.178),(.069,-.142),(-.074,-.142)]]],.009)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/source/GarageHardware.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'assets/models/GarageHardware.glb'),export_format='GLB',export_apply=True,export_animations=False)
