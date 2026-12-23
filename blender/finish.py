from gi.repository import Gimp,Gio
from pathlib import Path
root=Path.cwd()/'assets'/'textures'
def export(src,dest,w,h):
 im=Gimp.file_load(Gimp.RunMode.NONINTERACTIVE,Gio.File.new_for_path(str(root/src)))
 Gimp.context_set_interpolation(Gimp.InterpolationType.NOHALO)
 im.scale(w,h)
 Gimp.file_save(Gimp.RunMode.NONINTERACTIVE,im,Gio.File.new_for_path(str(root/dest)))
 im.delete()
 print('Rendered',dest,w,h)
export('motorsport-master.png','motorsport.png',1024,1024)
export('height8.png','surface-tone.png',1024,512)
