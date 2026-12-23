from gi.repository import Gimp,Gio
from pathlib import Path
root=Path.cwd()/'assets'/'textures'
im=Gimp.file_load(Gimp.RunMode.NONINTERACTIVE,Gio.File.new_for_path(str(root/'crew.png')))
im.scale(256,64)
Gimp.file_save(Gimp.RunMode.NONINTERACTIVE,im,Gio.File.new_for_path(str(root/'badge.png')))
im.delete()
print("Crew badge exported",root)
