"""AceLap original roadside asset kit. Unit Y-up coordinates are converted to Blender Z-up."""
import bpy,random,os,math
from math import sin,cos,pi
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
def face(points,col):
    start=len(v)
    v.extend((x,-z,y) for x,y,z in points)
    faces.append(tuple(range(start,start+len(points))))
    colors.extend([(*col,1)]*len(points))
def bands(rows,col):
    for i,(a,b) in enumerate(zip(rows,rows[1:])):
        for j in range(len(a)):
            face([a[j-1],b[j-1],b[j],a[j]],col(i,j))
def ring(y,r,n,x=0,z=0):
    return [(x+r*cos(t*2*pi/n),y,z+r*sin(t*2*pi/n)) for t in range(n)]
def grey(x):return (x,x,x)
def plant(palm):
    n=7 if far else 10
    if palm:
        bands([ring(t,.034-.013*t,n,.055*sin(t*3)) for t in [-.12,0,.28,.52,.8,1]],lambda i,j:(.24,.143,.075))
    else:
        bands([ring(-.13,.064,n),ring(.29,.041,n),ring(.99,.008,n)],lambda i,j:(.111,.066,.032))
        # Layered inner needles behind the branch sprays.
        core=[]
        for j in range(11):
            y=.11+j*.09
            core.append([(x,y+random.uniform(-.04,.02),z) for x,_,z in ring(y,(.94-y*.9)*(.38 if j%2 else .67),7)])
        bands(core,lambda i,j:(.018,.065+.004*i,.032))
    levels=3 if palm else (8 if far else 12)
    for j in range(levels):
        f=j/levels
        h=.985+f*.04 if palm else .17+f*.87+random.uniform(-.023,.023)
        count=(4 if far else 6) if palm else (5 if far else 9)
        for k in range(count):
            a=2*pi*k/count+j*2.399+random.uniform(-.18,.18)
            size=random.uniform(.78,1.16)*(.57-.2*f if palm else (1-f)**.72)
            def pt(t,w,lift=0):
                l=size*t
                slope=(.32+.38*f)*t-.51*t*t if palm else (.011*t-.079*t*t)*(1-f)+.016*t
                return (l*cos(a)-w*sin(a),h+slope+lift,l*sin(a)+w*cos(a))
            if not palm: h=.17+f*.87+random.uniform(-.034,.034)
            c=random.uniform(.55,1)*(.8+.42*f)
            col=(.072*c,.22*c,.064*c) if palm else (.047*c,.107*c,.043*c)
            for side in [-1,1]:
                if far:
                    face([pt(0,0),pt(.44,side*size*.4,-.02),pt(.84,side*size*.26,-.033),pt(1,0)],col)
                    continue
                if not palm:
                    # Swept needle clusters overlap the central bough, leaving broken silhouettes.
                    for q in range(7):
                        t=q*.132
                        w=side*size*random.uniform(.21,.34)*(1-.71*t)
                        tint=random.uniform(.76,1.19)
                        face([pt(t,0),pt(t+.064,w*.72,-.014),pt(t+.235,w,-.032),pt(t+.166,0)],tuple(x*tint for x in col))
                    continue
                sections=9
                for q in range(sections):
                    t=q/sections;u=t+1/sections
                    w=size*side*(.16 if palm else .42)*(.6+.42*sin(t*pi))*(1-t**3)
                    face([pt(t,0),pt(t+.07,w*.57,-.015),pt(u+.06,w,-.03),pt(u,0)],tuple(x*random.uniform(.77,1.1) for x in col))
def rock(sand,variant):
    n=14 if far else 30
    rows=[]
    heights=[-.72,-.28,.22,.44,.5] if far else [-.72,-.39,-.24,-.17,-.15,-.13,0,.06,.085,.1,.25,.28,.31,.44,.48,.51]
    for j,y in enumerate(heights):
        row=[]
        for i in range(n):
            a=i*2*pi/n
            phi=a+variant*1.74
            t=y+.5
            r=(.82+.11*cos(3*phi)+.083*sin(5*phi+t)+.066*cos(9*phi-t*2))
            if sand:
                r*=1-.31*t+.04*sin(45*y)+.027*cos(71*y)-.21*max(0,t-.91)*9
                h=y+.021*sin(phi*3+y)+.022*cos(phi*5)+.064*cos(phi)*t
                r+=.045*cos(phi*11+y*5)+.026*sin(phi*14-y*3)
            else:
                r*=(1-(.68 if variant else .39)*max(0,t)**2)*(.91+.1*sin(8*phi+2*y))
                r+=.043*sin(19*y+phi*3)+.032*sin(y*53+phi*7)+.026*cos(11*phi+y*4)
                h=y+.073*sin(phi*4+2*y)+.041*cos(phi*7+y)+(.07 if variant else -.03)*sin(a+y)
            row.append((r*cos(a)+(.12 if sand else .31)*t,h,r*sin(a)+.09*sin(3*y)))
        rows.append(row)
    bands(rows,lambda i,j:grey((.8+.16*cos(i*2)+.1*sin(i*4)) if sand else .66+.08*cos(j*4)+.1*sin(i*4+j*.25)+random.random()*.15))
    for j in range(n):face([rows[-1][j],rows[-1][j-1],(.14 if sand else .31,.50,0)],grey(.85))
def scrub():
    for j in range(10 if far else 38):
        a=j*2.4;h=random.uniform(.33,1);r=random.uniform(.2,.85)
        x,z=cos(a),sin(a)
        face([(0,-.25,0),(x*r-.1*z,h*.6,z*r+.1*x),(x*r*1.23,h,z*r*1.23),(x*r+.1*z,h*.6,z*r-.1*x)],grey(.45+random.random()*.55))
for name in ['Fir','Palm','Scrub','Bluff','Butte','Crag','Spire']:
    for far in [False,True]:
        random.seed(100+len(name))
        v=[];faces=[];colors=[]
        if name in ('Fir','Palm'):plant(name=='Palm')
        elif name=='Scrub':scrub()
        else:rock(name in ('Bluff','Butte'),name in ('Butte','Spire'))
        key=name+('Far' if far else 'Near')
        mesh=bpy.data.meshes.new(key);mesh.from_pydata(v,[],faces);mesh.update()
        attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        for i,c in enumerate(colors):attr.data[i].color=c
        obj=bpy.data.objects.new(key,mesh);bpy.context.collection.objects.link(obj)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/source/Roadside.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'assets/models/Roadside.glb'),export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True)
