"""Ace R1 Meridian. Construction coordinates are (lateral, height, forward), metres."""
import ast, bpy, bmesh, sys, math, struct, json
from math import sin, cos, pi, sqrt
from pathlib import Path
from mathutils import Vector
project = Path(__file__).resolve().parents[2]
source = project / "blender/source/AceR1.blend"
target = project / "assets/models/AceR1.glb"
for folder in (source.parent,target.parent,project/'assets/textures'):
    folder.mkdir(parents=True,exist_ok=True)
wheels = {'Wheel_FL':(.92,.38,1.36),'Wheel_FR':(-.92,.38,1.36),
          'Wheel_RL':(.92,.38,-1.37),'Wheel_RR':(-.92,.38,-1.37)}
def xyz(p):
    return (p[0],-p[2],p[1])

def material(name,color,metal=0,rough=.3,light=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=(*color,1)
    for key,value in [('Base Color',(*color,1)),('Metallic',metal),('Roughness',rough),
                      ('Emission Color',(*color,1)),('Emission Strength',light)]:
        bs.inputs[key].default_value=value
    if name in ('Paint','SmokeGlass'):
        bs.inputs['Coat Weight'].default_value=.62
        bs.inputs['Coat Roughness'].default_value=.12
    return m

def group(name,center=(0,0,0)):
    o=bpy.data.objects.new(name,None)
    bpy.context.scene.collection.objects.link(o)
    o.location=xyz(center)
    o.empty_display_size=.12
    return o

def part(name,verts,faces,mat,parent,smooth=False,bevel=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([xyz(v) for v in verts],[],faces)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    o=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(o)
    o.parent=parent
    mesh.materials.append(mat)
    for p in mesh.polygons:
        p.use_smooth=smooth and len(p.vertices)==4
    if bevel:
        mod=o.modifiers.new('Edge radius','BEVEL')
        mod.width=bevel
        mod.segments=2
        mod.harden_normals=True
    return o

def loft(name,loops,mat,parent,smooth=True,closed=False,bevel=0):
    n=len(loops[0])
    faces=[]
    for i in range(len(loops) if closed else len(loops)-1):
        a=i*n
        b=((i+1)%len(loops))*n
        for j in range(n):
            k=(j+1)%n
            faces.append((a+j,a+k,b+k,b+j))
    if not closed:
        faces.extend([list(range(n)),list(range(n*(len(loops)-1),n*len(loops)))])
    return part(name,sum(loops,[]),faces,mat,parent,smooth,bevel)

def block(name,center,size,mat,parent,r=.012,tilt=0):
    a,b,c=center
    w,h,d=[x/2 for x in size]
    loops=[[(a+x*cos(tilt)-y*sin(tilt),b+y*cos(tilt)+x*sin(tilt),c+z)
         for x,y in [(-w,-h),(w,-h),(w,h),(-w,h)]] for z in (-d,d)]
    return loft(name,loops,mat,parent,False,False,r)

def link(name,a,b,r,mat,parent):
    axis=(Vector(b)-Vector(a)).normalized()
    u=axis.orthogonal().normalized()*r
    v=axis.cross(u)
    return loft(name,[[Vector(p)+u*cos(i*pi/5)+v*sin(i*pi/5) for i in range(10)] for p in (a,b)],mat,parent)

def coach(k,body,paint,dark,black,silver,glass,led,tail,weave,accent):
    # Each station defines longitudinal position, half width, centre height and shoulder.
    profiles=[
      [(-2.26,.91,.84,.82),(-2.08,1.04,.91,.91),(-1.38,1.087,.94,1.01),(-.91,1.02,.91,.97),(-.54,.951,.87,.86),(.4,.94,.78,.81),(1.07,1.025,.709,.87),(1.4,1.057,.64,.89),(1.89,1.016,.545,.717),(2.19,.93,.48,.56),(2.34,.53,.405,.42)],
      [(-2.26,.896,.947,.917),(-2.09,.98,.969,.953),(-1.4,1.049,.945,.979),(-.91,.999,.932,.919),(-.35,.968,.929,.916),(.68,.967,.913,.897),(1.37,1.05,.875,.932),(1.91,.985,.826,.832),(2.18,.929,.786,.78),(2.26,.813,.739,.74)],
      [(-2.26,.74,.815,.757),(-2.12,.961,.876,.855),(-1.78,1.032,.889,.939),(-1.39,1.079,.936,1.008),(-.96,1.028,.92,.935),(-.44,.955,.859,.833),(.43,.945,.806,.809),(1.08,1.018,.711,.881),(1.41,1.054,.65,.926),(1.77,1.023,.573,.855),(2.09,.899,.498,.679),(2.277,.631,.465,.469)]]
    roofs=[
      [(-1.65,.68,.94),(-1.14,.724,1.061),(-.58,.676,1.222),(-.27,.654,1.238),(.19,.674,1.197),(1.16,.748,.707)],
      [(-1.52,.704,.945),(-.915,.711,1.39),(-.68,.724,1.431),(.075,.729,1.443),(.33,.731,1.399),(.985,.79,.883)],
      [(-1.88,.627,.883),(-1.53,.652,1.059),(-1.203,.662,1.215),(-.79,.685,1.329),(-.39,.689,1.385),(.006,.683,1.373),(.268,.694,1.301),(.949,.746,.744)]]
    def sample(a,z):
        for i,(u,v) in enumerate(zip(a,a[1:])):
            if z<=v[0]:
                t=max(0,(z-u[0])/(v[0]-u[0]))
                return [x+t*(y-x) for x,y in zip(u[1:],v[1:])]
        return a[-1][1:]
    global shell, roof
    shell=profiles[k]; roof=roofs[k]
    def sections(a):
        return [u[0]+(v[0]-u[0])*i/7 for u,v in zip(a,a[1:]) for i in range(7)]+[a[-1][0]]
    def ring(points,z):
        return [(x,y,z) for x,y in points]+[(-x,y,z) for x,y in points[::-1]]
    rings=[]
    for z in sections(shell):
        w,h,f=sample(shell,z)
        d=min(abs(z-1.36),abs(z+1.37))
        low=.155 if d>.429 else .38+sqrt(.429**2-d*d)
        f=max(f,low+.044)
        waist=max(low+.022,.59*f)
        top=[(.35*w,h),(.59*w,h-.019),(.79*w,f-.033),(.925*w,f),(.977*w,f-.069)] if k==0 else [(.31*w,h),(.55*w,h-.011),(.68*w,.54*h+.46*f),(.78*w,f-.012),(.863*w,f),(.925*w,f-.016),(.97*w,f-.057)]
        rings.append(ring(top+[(w,max(low+.021,f-.128)),(.995*w,waist),(.966*w,low),(.721*w,low),(.707*w,.156)],z))
    loft('Monocoque',rings,paint,body,True,False,0)
    def canopy(z):
        w,h=sample(roof,z);b=sample(shell,z)[1]-.03
        return [(w*.38,h),(w*.8,h-.012),(w,h-.049),(w+.046,h-.094),(.869,b+.01),(.793,b-.055)]
    loft('Panoramic glazing',[ring(canopy(z),z) for z in sections(roof)],glass,body)
    rear,front=[(-.72,.195),(-.935,.327),(-.96,.263)][k]
    loft('Roof',[ring([(w,y+.012) for w,y in canopy(z)[:3]]+[(.66,canopy(z)[2][1]-.014)],z) for z in sections(roof) if rear<=z<=front],paint,body)
    def panel(label,s,pts,mat,axis=2):
        loft(label,[[tuple(v+(d if i==axis else 0) for i,v in enumerate((s*x,y,z))) for x,y,z in pts] for d in (-.009,.009)],mat,body,False,False,.005)
    block('Front splitter',(0,.152,2.109),(1.89,.059,.428),weave,body,.025)
    block('Rear diffuser',(0,.202,-2.174),(1.83,.116,.234),weave,body,.032)
    block('Recess',(0,.487,-2.264),(1.011,.184,.054),dark,body,.025)
    for s in [-1,1]:
        for z1,z2 in [(roof[0][0],rear),(front,roof[-1][0])]:
            prev=None
            for i in range(10):
                z=z1+(z2-z1)*i/9;w,h=sample(roof,z)
                pt=(s*(w+.012),h-.045,z)
                if prev:link('Glazing trim',prev,pt,.031,paint,body)
                prev=pt
        link('B pillar',(s*.873,sample(shell,-.39)[1],-.39),(s*.701,sample(roof,-.42)[1]-.044,-.42),.031,dark,body)
        block('Seat',(s*.36,.91,-.38),(.425,.413,.153),black,body,.06)
        block('Rocker',(s*.942,.176,0),(.136,.078,1.875),weave,body,.019)
        for z in [-1.37,1.36]:
            loft('Fender return',[[(s*(sample(shell,z+.424*cos(a))[0]+x),.38+r*sin(a),z+r*cos(a)) for x,r in [(-.073,.414),(.012,.415),(.018,.433),(-.047,.458)]] for a in [i*pi/36 for i in range(37)]],paint,body)
        for x in outlets:
            for radius,mat,z in [(.088,silver,-2.287),(.071,black,-2.295)]:
                loft('Tail pipe',[[(s*x+radius*cos(i*pi/14),.338+radius*sin(i*pi/14),t) for i in range(28)] for t in (-2.18,z)],mat,body)
        for j in range(3):block('Diffuser fence',(s*(.115+j*.16),.163,-2.19),(.024,.136,.259),weave,body,.006)
        H=[1.059,1.245,1.346][k]
        link('Wing stay',(s*.548,.83,-1.817),(s*.604,H,-2.01),.031,weave,body)
        block('Wing endplate',(s*.988,H+.021,-2.022),(.033,.144,.319),weave,body,.014)
        if k==0:
            panel('Ram air',s,[(.962,.229,-.843),(1.036,.835,-.832),(.974,.707,-.356),(.957,.283,-.584)],black,0)
            link('Intake blade',(s*.981,.266,-.57),(s*.982,.716,-.349),.022,paint,body)
            panel('Front scoop',s,[(.172,.205,2.339),(.895,.207,2.215),(.823,.437,2.241),(.468,.378,2.343)],black)
            panel('Blade light well',s,[(.46,.47,2.302),(.81,.559,2.206),(.92,.732,1.881),(.728,.632,2.04)],dark)
            for a,b in [((.51,.502,2.309),(.749,.569,2.225)),((.749,.569,2.225),(.884,.67,2.041)),((.749,.569,2.225),(.715,.618,2.107))]:
                link('Blade LED',(s*a[0],*a[1:]),(s*b[0],*b[1:]),.017,led,body)
            block('Rear mesh',(s*.496,.701,-2.273),(.81,.219,.034),black,body,.016)
            for j in range(3):
                x=.27+j*.199
                for dy in (-1,1):link('Arrow',(s*x,.702,-2.298),(s*(x+.127),.702+.071*dy,-2.298),.018,tail,body)
            for j in range(5):block('Engine louver',(s*.307,.953+j*.044,-1.598+j*.15),(.577,.044,.114),weave,body,.015)
        if k==1:
            block('Intake surround',(s*.203,.639,2.269),(.35,.221,.068),silver,body,.032)
            block('Intake',(s*.203,.639,2.302),(.312,.196,.036),black,body,.014)
            for j in range(7):block('Vertical fin',(s*(.082+j*.04),.64,2.325),(.012,.175,.019),dark,body,.004)
            block('Lamp recess',(s*.657,.646,2.25),(.516,.19,.076),dark,body,.034)
            for x in (.546,.744):
                loft('Projector halo',[[(s*x+r*cos(i*pi/18),.652+r*sin(i*pi/18),z) for i in range(36)] for r,z in [(.079,2.29),(.076,2.304),(.061,2.304),(.059,2.29)]],led,body,True,True)
            for x,w in [(.233,.449),(.718,.266)]:block('Brake duct',(s*x,.318,2.273),(w,.2,.054),black,body,.023)
            block('Tail lens',(s*.661,.762,-2.272),(.511,.228,.058),dark,body,.022)
            for j in range(3):block('Tail ribbon',(s*.658,.691+j*.064,-2.306),(.465,.034,.018),tail,body,.008)
            for j in range(3):link('Fender gill',(s*.985,.616+j*.032,.627),(s*1.01,.64+j*.032,.868),.012,silver,body)
            link('Belt trim',(s*.98,.5,-.914),(s*.987,.5,.912),.017,dark,body)
        if k==2:
            def oval(r,d):
                return [(s*(.733+r*.147*cos(a)),.682+.149*r*sin(a)+d,2.11-.122*r*sin(a)+d) for a in [i*pi/24 for i in range(48)]]
            loft('Oval bucket',[oval(1.11,-.089),oval(1.08,.023),oval(.89,.039)],dark,body)
            loft('Ellipse LED',[oval(.964,.028),oval(.951,.043),oval(.84,.046),oval(.84,.032)],led,body,True,True)
            for j in (-1,1):block('Projector',(s*(.732+.047*j),.737,2.149),(.047,.044,.046),led,body,.018)
            block('Air curtain',(s*.688,.309,2.213),(.425,.216,.127),black,body,.051)
            block('Radiator',(s*.196,.293,2.277),(.388,.153,.061),dark,body,.022)
            for j in range(4):block('Louvre',(s*.824,.948-j*.008,1.177+.079*j),(.142,.028,.047),weave,body,.012)
            link('Light bar',(0,.713,-2.283),(s*.803,.717,-2.27),.024,tail,body)
            link('Tail hook',(s*.803,.717,-2.27),(s*.903,.805,-2.165),.028,tail,body)
            panel('Quarter scoop',s,[(.98,.38,-.719),(1.023,.738,-.89),(.978,.709,-.478)],black,0)
    loft('Wing foil',[[(x,H+lift+y,-2.022+z) for z,y in [(-.15,.03),(-.14,-.012),(.13,-.027),(.141,.008),(.013,.033)]] for x,lift in [(-.985,.039),(-.58,0),(0,[.057,.0,.021][k]),(.58,0),(.985,.039)]],weave,body)

def sample(a,z):
    for u,v in zip(a,a[1:]):
        if z<=v[0]:
            t=max(0,(z-u[0])/(v[0]-u[0]))
            return [x+t*(y-x) for x,y in zip(u[1:],v[1:])]
    return a[-1][1:]
exec(compile((project/'blender/scripts/studio.py').read_text(encoding='utf-8-sig'),'studio.py','exec'))
def generate():
    global roof,shell
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    paint=material('Paint',(.72,.018,.043),.67,.24)
    dark=material('Graphite',(.014,.019,.029),.58,.29)
    tire=material('Rubber',(.012,.014,.018),0,.68)
    black=material('Intake',(.003,.005,.009),.1,.65)
    silver=material('Forged',(.155,.185,.235),.89,.245)
    rotor=material('Steel',(.16,.19,.23),.75,.39)
    glass=material('SmokeGlass',(.009,.025,.045),.39,.105)
    led=material('Headlamp',(.56,.91,1),.1,.16,3)
    tail=material('StopLamp',(1,.007,.017),.08,.25,1.5)
    amber=material('Ceramic',(.97,.018,.015),.35,.31)
    body=group('Body')
    if variant>=8:
        weave=material('Carbon',(.022,.026,.034),.46,.27)
        accent=material('Coachline',(.95,.016,.022),.41,.19)
        coach(variant-8,body,paint,dark,black,silver,glass,led,tail,weave,accent)
    else:
        stations=[
            [[-2.21,0.82,0.84,0.82],[-2.13,0.95,0.9,0.9],[-1.91,1.01,0.88,0.96],[-1.37,1.01,0.86,0.95],[-0.94,0.98,0.86,0.88],[-0.55,0.97,0.84,0.85],[0.24,0.97,0.83,0.84],[0.85,0.98,0.81,0.88],[1.36,1.01,0.77,0.89],[1.82,0.99,0.7,0.8],[2.08,0.95,0.65,0.72],[2.22,0.83,0.6,0.65]],
            [[-2.21,0.77,0.78,0.76],[-2.13,0.88,0.86,0.83],[-1.91,0.99,0.89,0.93],[-1.37,1.03,0.94,0.99],[-0.94,1,0.93,0.92],[-0.55,0.96,0.89,0.86],[0.24,0.94,0.86,0.86],[0.85,0.97,0.84,0.91],[1.36,1.02,0.81,0.94],[1.82,0.98,0.76,0.85],[2.08,0.93,0.7,0.76],[2.22,0.79,0.66,0.68]],
            [[-2.21,0.88,0.81,0.81],[-2.13,0.99,0.87,0.88],[-1.91,1.02,0.88,0.94],[-1.37,1.03,0.9,0.98],[-0.94,0.99,0.87,0.91],[-0.55,0.95,0.82,0.84],[0.24,0.94,0.78,0.8],[0.85,0.99,0.73,0.84],[1.36,1.02,0.69,0.87],[1.82,0.99,0.61,0.75],[2.08,0.89,0.56,0.67],[2.22,0.69,0.53,0.57]],
            [[-2.21,0.84,0.91,0.89],[-2.13,0.94,0.97,0.95],[-1.91,0.99,0.99,0.99],[-1.37,0.99,0.98,0.98],[-0.94,0.98,0.95,0.93],[-0.55,0.97,0.91,0.9],[0.24,0.96,0.89,0.89],[0.85,0.97,0.85,0.91],[1.36,0.99,0.8,0.93],[1.82,0.97,0.74,0.85],[2.08,0.92,0.7,0.78],[2.22,0.82,0.66,0.7]],
            [[-2.21,0.78,0.8,0.78],[-2.13,0.9,0.85,0.86],[-1.91,0.98,0.91,0.94],[-1.37,1.02,0.96,0.99],[-0.94,1.01,0.93,0.93],[-0.55,0.96,0.85,0.87],[0.24,0.95,0.82,0.84],[0.85,0.97,0.78,0.87],[1.36,1.01,0.74,0.9],[1.82,0.97,0.67,0.78],[2.08,0.88,0.62,0.69],[2.22,0.74,0.58,0.61]],
            [[-2.21,0.91,0.92,0.9],[-2.13,0.97,0.96,0.94],[-1.91,0.99,0.96,0.95],[-1.37,1,0.95,0.94],[-0.94,0.99,0.93,0.91],[-0.55,0.98,0.91,0.9],[0.24,0.98,0.9,0.89],[0.85,0.99,0.89,0.9],[1.36,1,0.86,0.91],[1.82,0.99,0.82,0.85],[2.08,0.97,0.79,0.81],[2.22,0.91,0.75,0.76]],
            [[-2.21,0.92,0.88,0.86],[-2.13,0.99,0.94,0.92],[-1.91,1.02,0.97,0.98],[-1.37,1.04,0.98,1],[-0.94,1.01,0.95,0.94],[-0.55,0.97,0.92,0.9],[0.24,0.96,0.91,0.9],[0.85,0.99,0.9,0.95],[1.36,1.03,0.89,0.97],[1.82,1.02,0.85,0.9],[2.08,0.99,0.81,0.84],[2.22,0.94,0.77,0.79]],
            [[-2.21,0.76,0.83,0.8],[-2.13,0.87,0.9,0.86],[-1.91,0.98,0.92,0.95],[-1.37,1.02,0.95,0.99],[-0.94,0.99,0.93,0.92],[-0.55,0.95,0.88,0.88],[0.24,0.94,0.86,0.87],[0.85,0.96,0.83,0.9],[1.36,1.01,0.8,0.92],[1.82,0.97,0.74,0.83],[2.08,0.91,0.68,0.73],[2.22,0.75,0.63,0.66]]][variant]
        rings=[]
        shell=stations
        for A,B in zip(stations,stations[1:]):
            for j in range(10 if B!=stations[-1] else 11):
                z,w,h,f=[a+(b-a)*j/10 for a,b in zip(A,B)]
                w+=[.024,.032,.035,.017,.031,.014,.029,.026][variant]*math.exp(-((abs(z)-1.42)/.46)**2)
                f+=.034*math.exp(-((abs(z)-1.35)/.52)**2)
                dist=min(abs(z-1.36),abs(z+1.37))
                low=.17 if dist>.435 else .38+sqrt(max(0,.435**2-dist**2))
                shoulder=max(f-.115,low+.06)
                side=[(.32*w,h-.006),(.56*w,h-.012),([.72,.66,.77,.73,.63,.8,.76,.61][variant]*w,h*.45+f*.55),(.825*w,f+.004),(.886*w,f),
                      (.945*w,f-.024),(.99*w,shoulder), (w,.6*shoulder+.4*low),
                      (.982*w,low+.026),(.953*w,low),(.74*w,low-.008),(.715*w,.16)]
                rings.append([(x,y,z) for x,y in side]+[(-x,y,z) for x,y in reversed(side)])
        loft('Sculpted shell',rings,paint,body)
        # Wraparound tinted canopy with a roof blade and an exposed painted perimeter.
        roof=[
            [[-1.62,0.68,0.89],[-1.28,0.76,1],[-0.84,0.78,1.22],[-0.61,0.79,1.3],[-0.4,0.78,1.33],[0.04,0.77,1.32],[0.25,0.78,1.28],[0.62,0.79,1.1],[1.06,0.82,0.81]],
            [[-1.84,0.63,0.89],[-1.42,0.72,1.03],[-1.06,0.75,1.2],[-0.84,0.76,1.26],[-0.62,0.76,1.28],[-0.27,0.76,1.26],[-0.09,0.77,1.22],[0.38,0.79,1.05],[0.78,0.81,0.83]],
            [[-1.47,0.64,0.88],[-0.97,0.7,1.03],[-0.56,0.71,1.17],[-0.34,0.72,1.2],[-0.09,0.73,1.21],[0.22,0.73,1.2],[0.39,0.74,1.16],[0.83,0.78,0.97],[1.36,0.8,0.68]],
            [[-2.08,0.74,0.95],[-1.87,0.78,1.2],[-1.57,0.79,1.38],[-1.21,0.8,1.42],[-0.72,0.81,1.44],[-0.15,0.81,1.43],[0.19,0.8,1.36],[0.67,0.82,1.11],[1.13,0.84,0.81]],
            [[-1.89,0.57,0.9],[-1.47,0.66,1.05],[-0.94,0.71,1.22],[-0.68,0.74,1.28],[-0.33,0.76,1.31],[0.07,0.76,1.29],[0.32,0.77,1.23],[0.71,0.79,1.02],[1.17,0.81,0.73]],
            [[-1.51,0.73,0.94],[-1.21,0.78,1.1],[-0.88,0.8,1.34],[-0.71,0.8,1.38],[-0.43,0.81,1.39],[0.01,0.81,1.38],[0.18,0.81,1.35],[0.58,0.82,1.11],[0.94,0.84,0.87]],
            [[-1.74,0.7,0.96],[-1.31,0.76,1.13],[-0.99,0.78,1.29],[-0.82,0.79,1.33],[-0.53,0.8,1.34],[-0.23,0.8,1.33],[-0.04,0.79,1.3],[0.4,0.81,1.07],[0.82,0.83,0.89]],
            [[-2.01,0.61,0.91],[-1.54,0.71,1.03],[-1.14,0.74,1.17],[-0.86,0.75,1.25],[-0.58,0.76,1.29],[-0.19,0.77,1.28],[0.01,0.77,1.24],[0.41,0.79,1.06],[0.86,0.82,0.81]]][variant]
        rings=[]
        for z,w,h in roof:
            edge=[(.48*w,h),(.75*w,h-.022),(.85*w,h-.069),(w,.825 if z<.7 else .77),(.97*w,.675)]
            rings.append([(x,y,z) for x,y in edge]+[(-x,y,z) for x,y in reversed(edge)])
        loft('Panoramic glazing',rings,glass,body)
        loft('Roof panel',[[(x*w,h+.012-.039*x*x,z) for x in (-.8,-.55,0,.55,.8)]+[(.78*w,h-.05,z),(-.78*w,h-.05,z)] for z,w,h in roof[2:7]],paint,body)
        block('Rear recess',(0,.595,-2.206),(1.68,.337,.083),dark,body,.035)
        block('Smoked light bridge',(0,.716,-2.256),(1.61,.035,.027),glass,body,.01)
        block('Rear diffuser',(0,.247,-2.19),(1.81,.185,.166),dark,body,.037)
        block('Front splitter',(0,.165,2.134),(1.84,.065,.245),dark,body,.024)
        block('Front intake',(0,.335,2.226),([1.08,1.33,.89,1.12,1.21,.96,1.47,1.36][variant],.217,.05),black,body,.022)
        block('Deck plane',(0,1.07,-1.994),(1.963,.052,.235),dark,body,.022)
        for i in range(-3,4):
            block('Diffuser strake',(i*.137,.206,-2.22),(.021,.179,.212),black,body,.006)
        for s in (-1,1):
            for a,b in zip(roof[1:6],roof[2:7]):
                link('Canopy rail',(s*a[1]*.81,a[2]-.033,a[0]),(s*b[1]*.81,b[2]-.033,b[0]),.029,paint,body)
            def rail(i):return (s*roof[i][1]*.815,roof[i][2]-.039,roof[i][0])
            for i in [0,1,6,7]:link('Pillar',rail(i),rail(i+1),.036 if i>2 else .053,paint,body)
            link('Window split',rail(4),(s*.79,.82,roof[4][0]-.09),.022,dark,body)
            block('Sill',(s*.94,.175,0),(.133,.128,1.82),dark,body,.026)
            block('Sill accent',(s*1.007,.2,0),(.014,.021,1.65),silver,body,.005)
            for j in range(4):
                block('Side gill',(s*(.975+j*.006),.499,-.635-j*.06),(.032,.279,.03),dark,body,.008)
            block('Wing riser',(s*.57,.96,-1.99),(.052,.211,.115),dark,body)
            block('Wing tip',(s*.97,1.07,-1.994),(.025,.126,.251),paint,body,.009)
            block('Lamp surround',(s*.579,.646,-2.252),(.512,.114,.03),black,body)
            for track in [
                [[(.12,.635),(.77,.7),(.825,.651),(.718,.598),(.49,.606)]],
                [[(.04,.697),(.65,.697),(.81,.651),(.66,.617),(.4,.62)]],
                [[(.29,.72),(.52,.62),(.82,.705)],[(.52,.62),(.76,.62)]],
                [[(.75,.554),(.8,.74),(.61,.74),(.6,.602)]],
                [[(.16,.607),(.59,.717),(.84,.68)],[(.59,.67),(.81,.64)]],[],[],[]][variant]:
                for a,b in zip(track,track[1:]):
                    link('Folded LED',(s*a[0],a[1],-2.284),(s*b[0],b[1],-2.284),.014,tail,body)
            for j in range(6):
                block('Heat extractor',(s*.585,.431+.021*j,-2.255),(.395-.014*j,.01,.032),silver,body,.003)
            for j in range(2):
                link('Rear aero channel',(s*(.89-j*.06),.39,-2.173),(s*(.912-j*.062),.735,-2.135),.02,dark,body)
            for j in range(3):
                link('LED projector',(s*(.49+.12*j),.487,2.245),(s*(.49+.12*j),.487,2.267),.024,led,body)
            block('DRL housing',(s*.615,.487,2.213),(.43,.117,.072),dark,body,.028,s*.103)
            for y in (.472,.517):
                block('Daylight blade',(s*.613,y,2.251),(.384,.018,.017),led,body,.007,s*.105)
            for j in range(3):
                block('Brake duct',(s*.694,.284+.046*j,2.205),(.237,.023,.068),dark,body,.009)
            for x in outlets:
                for radius,mat,z in [(.088,silver,-2.287),(.071,black,-2.295)]:
                    loft('Tail pipe',[[(s*x+radius*cos(i*pi/14),.338+radius*sin(i*pi/14),t) for i in range(28)] for t in (-2.18,z)],mat,body)
        # Meridian Club Sport trim, fitted to the shell's longitudinal stations.
        weave=material('Carbon',(.022,.026,.034),.46,.27)
        accent=material('Coachline',(.95,.016,.022),.41,.19)
        for s in (-1,1):
            for x,w,mat in [(.103,.079,weave),(.211,.015,accent)]:
                for rows in [[(z,h) for z,_,h,_ in stations[7:]],[(z,h) for z,_,h in roof[2:7]]]:
                    loops=[]
                    for z,h in rows:
                        y=h+(.014 if z<.5 else .002)
                        loops.append([(s*(x+dx),y+dy,z) for dx,dy in [(-w,0),(w,0),(w,.004),(-w,.004)]])
                    loft('Racing inlay',loops,mat,body)
            block('Front canard',(s*.84,.212,2.097),(.235,.026,.318),accent,body,.01)
            block('Rocker line',(s*1.011,.154,.01),(.02,.025,1.78),accent,body,.008)
            for j in range(5):
                block('Bonnet vent',(s*.421,.723-j*.017,1.44+j*.078),(.148,.022,.029),weave,body,.008)
            for j in range(7):
                block('Rear louvre',(s*.55,.888,-1.5-j*.054),(.243,.036,.027),weave,body,.009)
    
            for j in range(9):
                block('Grille vane',(s*(.041+j*.055),.335,2.255),(.012,.166,.014),dark,body,.003,.19)
            link('Door seam',(s*.956,.278,.608),(s*.976,.759,.71),.005,black,body)
            block('Seat',(s*.375,.873,-.328),(.39,.513,.148),dark,body,.061)
        block('Plate mount',(0,.451,-2.264),(.424,.141,.022),silver,body,.009)
        block('Plate centre',(0,.451,-2.28),(.392,.111,.015),black,body,.006)
        for i in range(3):
            block('Plate crest',((i-1)*.054,.45,-2.297),(.03,.076,.012),silver,body,.004,-.38)
    for name,center in wheels.items():
        pivot=group(name,center)
        s=1 if center[0]>0 else -1
        def lathe(label,profile,mat):
            loft(label,[[(s*x,r*cos(i*pi/24),r*sin(i*pi/24)) for i in range(48)] for x,r in profile],mat,pivot,True,True)
        lathe('Sport radial',[(-.14,.294),(-.14,.344),(-.124,.372),(-.1,.38),(-.056,.38),(-.052,.369),(-.046,.369),(-.042,.38),(.042,.38),(.046,.369),(.052,.369),(.056,.38),(.1,.38),(.124,.372),(.14,.344),(.14,.294)],tire)
        for x in (-.072,0,.072):
            lathe('Tread channel',[(x-.005,.379),(x,.381),(x+.005,.379)],black)
        lathe('Diamond rim',[(.099,.274),(.148,.274),(.154,.282),(.148,.303),(.09,.303)],silver)
        lathe('Barrel',[(-.133,.271),(.117,.271),(.118,.29),(-.133,.29)],dark)
        lathe('Brake rotor',[(.055,.044),(.08,.044),(.08,.224),(.055,.224)],rotor)
        lathe('Center lock',[(.113,.002),(.17,.002),(.17,.061),(.113,.061)],silver)
        count=[5,8,6,7,9,10,5,12,5,11,8][variant]
        lathe("Sidewall rib",[(.14,.317),(.144,.322),(.14,.328)],dark)
        for i in range(count):
            a=i*pi*2/count
            for d in (-1,1):
                link('Split spoke',(s*.144,.045*cos(a),.045*sin(a)),(s*.128,.282*cos(a+d*[.215,.07,.15,.27,.09,.035,.122,.05,.285,.055,.155][variant]),.282*sin(a+d*[.215,.07,.15,.27,.09,.035,.122,.05,.285,.055,.155][variant])),.018,silver,pivot)
            block('Wheel nut',(s*.17,.043*cos(a),.043*sin(a)),(.012,.017,.017),dark,pivot,.005)
        lathe('Turned bead',[(.142,.291),(.158,.289),(.158,.294),(.145,.296)],rotor)
        lathe('Hub cap',[(.165,.001),(.175,.001),(.175,.042),(.171,.046)],dark)
        lathe('Lock ring',[(.172,.037),(.177,.039),(.177,.042),(.172,.043)],accent)
        for i in range(22):
            a=i*pi/11
            block('Rotor slot',(s*.082,.194*cos(a),.194*sin(a)),(.006,.013,.013),black,pivot,0)
        block('Fixed caliper',(center[0]+s*.097,.38,(1.36 if center[2]>0 else -1.37)-.172),(.047,.223,.096),amber,body,.019)
    if variant<8:
        for s in (-1,1):
            for i in range(5):
                link('Side intake fin',(s*.966,.29+i*.045,-.72),(s*.971,.29+i*.052,-.43),.009,weave,body)
            for i in range(4):
                link('Splitter slat',(s*.73,.18+i*.03,2.24),(s*.89,.18+i*.046,2.18),.01,weave,body)
            for i in range(6):
                link('Mesh spine',(s*(.244+i*.037),.392,-2.269),(s*(.217+i*.037),.546,-2.269),.006,dark,body)
        # Individual coachwork, shared wheelbase and pivot contract.
        for s in (-1,1):
            block('Sport bolster',(s*.39,.96,-.34),(.31,.38,.15),black,body,.045)
            block('Head restraint',(s*.39,1.122,-.37),(.212,.161,.105),dark,body,.04)
            link('Harness',(s*.34,1.11,-.258),(s*.34,.86,-.21),.023,amber,body)
            if variant==0:
                link('Deck strut',(s*.67,.87,-1.64),(s*.72,1.035,-2),.026,weave,body)
            if variant==1:
                loft('Fastback buttress',[[(s*x,y,z) for x,y in [(w,h),(.87,.84),(.7,.825)]] for z,w,h in [(-.58,.63,1.22),(-1.04,.72,1.14),(-1.42,.735,.997),(-1.88,.81,.91)]],paint,body)
                for j in range(4):
                    block('Quarter shutter',(s*.84,.914,-1.2-.085*j),(.17,.035,.039),weave,body,.009)
            if variant==2:
                loft('Floating side blade',[[(s*x,y,z) for x,y in [(w,.23),(w+.026,h),(.92,h-.02),(.93,.18)]] for z,w,h in [(-.89,1.01,.74),(-.48,1.045,.55),(.12,1.01,.315),(.76,.993,.265)]],paint,body)
                link('Intake ridge',(s*1.02,.725,-.81),(s*1.04,.29,-.3),.034,weave,body)
            if variant==3:
                for j in range(3):
                    block('Quarter fin',(s*(.68+j*.066),.952,-1.67),(.028,.121,.49),weave,body,.01)
                block('Wing extension',(s*1.004,1.066,-1.99),(.135,.056,.283),paint,body)
            if variant==4:
                loft('Wing sail',[[(s*x,y,z) for x,y in [(.84,.88),(.875,h),(.91,h),(.92,.88)]] for z,h in [(-1.32,.947),(-1.74,1.048),(-2.02,1.1)]],weave,body)
                link('Dive plane',(s*.954,.26,1.93),(s*.72,.201,2.24),.03,weave,body)
        if variant==1:
            for ob in list(body.children):
                if ob.name.startswith(('Wing riser','Wing tip','Deck plane')): bpy.data.objects.remove(ob,do_unlink=True)
            block('Ducktail',(0,.91,-2.115),(1.845,.064,.145),paint,body,.024)
        if variant==2: block('Intake bridge',(0,1.328,-.46),(.396,.112,.535),weave,body,.047)
        if variant==3: block('Hood scoop',(0,.773,1.42),(.463,.115,.42),dark,body,.047)
        if variant==4:
            block('Twin foil',(0,1.13,-2.075),(1.94,.032,.122),weave,body,.012)
    block('Instrument console',(0,.843,.546),(1.38,.141,.21),dark,body,.038)
    block('Seat shelf',(0,.829,-.4),(1.35,.058,1.25),black,body)
    # Workshop modules use named material slots so batching preserves the sockets.
    kit={n:material(n,(.045,.061,.082),.64,.25) for n in ['LipKit','DiffuserKit','SillKit','ArchKit','HoodKit','WingKit','PipeKit','Cabin','SideRing','WheelKit','StockWing','StockSpoke']}
    for ob in list(bpy.context.scene.objects):
        if ob.type!='MESH': continue
        for prefixes,name in [(('Wing','Deck plane','Twin foil','Ducktail','Deck strut'),'StockWing'),(('Split spoke',),'StockSpoke'),(('Seat','Head restraint','Sport bolster'),'Cabin')]:
            if ob.name.startswith(prefixes): ob.data.materials[0]=kit[name]
    for s in (-1,1):
        loft('Blade extension',[[(s*x,y,z) for x,y in [(w,.116),(w,.161),(w-.085,.188),(w-.14,.133)]] for z,w in [(1.68,.99),(2.04,1.015),(2.24,.96),(2.29,.69)]],kit['LipKit'],body)
        loft('Rocker',[[(s*x,y,z) for x,y in [(.93,.19),(w,h),(w,.124),(.91,.13)]] for z,w,h in [(-.89,1.064,.32),(-.59,1.073,.214),(.44,1.051,.19),(.88,1.081,.262)]],kit['SillKit'],body)
        for axle in (-1.37,1.36):
            loft('Rolled arch',[[(s*x,.38+r*sin(i*pi/32),axle+r*cos(i*pi/32)) for x,r in [(.92,.43),(1.099,.43),(1.121,.452),(1.08,.486),(.937,.475)]] for i in range(33)],kit['ArchKit'],body)
        for q in range(4):
            x=s*(.12+.129*q)
            loft('Venturi vane',[[(x+dx,y,z) for dx,y in [(-.016,.245),(.016,.245),(.011,h),(-.011,h)]] for z,h in [(-2.307,.115),(-2.18,.093),(-1.89,.15)]],kit['DiffuserKit'],body)
        sampleH=[.666,.889,.688][variant-8] if variant>=8 else .768
        for j in range(5):
            block('Bonnet shutter',(s*.262,(sample(stations,1.33+j*.09)[1] if variant<8 else sampleH-.018*j),1.33+j*.09),(.223,.048,.072),kit['HoodKit'],body,.012)
        link('Swan neck',(s*.51,.852,-1.84),(s*.56,1.205,-2.016),.035,kit['WingKit'],body)
        for x in outlets:
            loft('Titanium collar',[[(s*x+r*cos(i*pi/18),.338+r*sin(i*pi/18),z) for i in range(36)] for z,r in [(-2.25,.092),(-2.318,.095),(-2.322,.077),(-2.284,.075)]],kit['PipeKit'],body,True,True)
        for j in range(3):
            block('Door stitch',(s*.752,.854+j*.018,.025),(.027,.01,.71),kit['Cabin'],body,.003)
        block('Seat insert',(s*.38,.958,-.227),(.21,.225,.037),kit['Cabin'],body,.018)
    loft('GT airfoil',[[(x,1.163+lift+y,-2+z) for z,y in [(-.16,.03),(-.158,.006),(.096,-.026),(.143,.006),(.062,.031)]] for x,lift in [(-1.028,.06),(-.78,0),(0,.012),(.78,0),(1.028,.06)]],kit['WingKit'],body)
    for name,center in wheels.items():
        pivot=bpy.data.objects[name]
        s=1 if center[0]>0 else -1
        lathe('Sidewall print',[(.143,.332),(.145,.34),(.143,.348)],kit['SideRing'])
        for j in range(7):
            a=j*2*pi/7
            loft('Turbine spoke',[[(s*x,r*cos(a+q+b),r*sin(a+q+b)) for x,b in [(.116,-d),(.14,-d),(.149,d),(.119,d)]] for r,q,d in [(.045,0,.32),(.155,.18,.14),(.282,.36,.085)]],kit['WheelKit'],pivot)
    if variant in (5,6,7):
        for s in (-1,1):
            if variant==5:
                for x in (.49,.741):
                    loft('Halo',[[(s*x+r*cos(i*pi/24),.641+r*sin(i*pi/24),z) for i in range(48)] for r,z in [(.099,-2.29),(.092,-2.305),(.068,-2.305),(.065,-2.291)]],tail,body,True,True)
            if variant==6:
                for j in range(3):link('Rear claw',(s*(.44+j*.15),.558,-2.294),(s*(.52+j*.15),.743,-2.294),.027,tail,body)
                if s==1: block('Power dome',(0,.759,1.47),(.54,.153,.6),paint,body,.061)
            if variant==7:
                for j in range(5):block('Grille bar',(s*.274,.263+j*.039,2.269),(.506,.014,.028),silver,body,.003)
                link('Tail sweep',(0,.674,-2.29),(s*.82,.731,-2.29),.019,tail,body)
    reverse=material('ReverseLamp',(.27,.31,.35),.22,.16)
    for side in [-1,1]:
        block('Reverse bezel',(side*.394,.554,-2.281),(.175,.05,.062),black,body,.008)
        block('Reverse lens',(side*.394,.554,-2.314),(.149,.029,.009),reverse,body,.004)
        for j in range(4):
            block('Lens rib',(side*(.34+.035*j),.554,-2.319),(.004,.025,.002),rotor,body,.001)
        block('Harness guide',(side*.38,1.045,-.197),(.158,.039,.028),black,body,.009)
        for d in [-1,1]:
            link('Shoulder belt',(side*.38+d*.054,1.042,-.181),(side*.38+d*.118,.87,-.151),.017,accent,body)
    block('Dashboard',(0,.868,.391),(1.36,.128,.298),dark,body,.04)
    block('Instrument binnacle',(.36,.952,.33),(.332,.081,.121),black,body,.025)
    for j in range(9):
        block('Shift LED',(.266+j*.023,.947,.265),(.014,.009,.008),silver if j<6 else accent,body,.002)
    def rimpoint(i):
        t=i*pi/16
        return (.36+.145*cos(t),.954+.129*sin(t),.143+.038*sin(t))
    for j in range(32):
        link('Leather rim',rimpoint(j),rimpoint(j+1),.016,black,body)
    for j in [0,16,24]:
        link('Wheel spoke',(.36,.954,.143),rimpoint(j),.014,silver,body)
    block('Hub',(.36,.954,.143),(.092,.077,.048),dark,body,.016)
    for s in (-1,1):
        z=roof[-1][0]*.59
        y=sample(shell,z)[1]+.097
        link('Mirror stay',(s*.764,y-.06,z),(s*1.018,y+.05,z-.08),.022,dark,body)
        block('Mirror housing',(s*1.023,y+.062,z-.08),(.203,.086+.005*(variant%5),.14),paint,body,.036)
        block('Mirror lens',(s*1.023,y+.062,z-.15),(.162,.063,.012),silver,body,.005)
        a=-.57-dr; b=min(.81,z+.11)
        def panel(t,h):
            w,_,f=sample(shell,t)
            return (s*(w*(1-.06*max(0,(h-.54)/.24))+.025*math.exp(-((abs(t)-1.42)/.46)**2)),h,t)
        points=[panel(t,h) for t,h in [(a,.78),(a-.05,.56),(a+.04,.29),(.1,.27),(b-.02,.29),(b,.54),(b-.05,.78)]]
        for u,v in zip(points,points[1:]):link('Door shut',u,v,.005,black,body)
        link('Flush latch',panel(a+.04,.707),panel(a+.207,.707),.016,silver,body)
        t=roof[-1][0]-.08
        link('Wiper',(s*.06,sample(roof,t)[1]+.012,t),(s*.551,sample(roof,t-.055)[1]-.008,t-.055),.011,black,body)
    # Profile-specific shoulder highlights and bonnet returns, in unshifted axle space.
    waist,bulge,sweep,split,depth=[
        (.54,.024,.09,.43,.014),(.48,.052,.21,.36,.026),(.62,.043,.13,.49,.022),
        (.58,.019,.04,.41,.019),(.52,.036,.16,.38,.027),(.59,.018,.03,.45,.012),
        (.57,.044,.07,.34,.039),(.49,.048,.22,.33,.028),(.64,.037,.17,.47,.015),
        (.53,.028,.054,.37,.018),(.50,.041,.24,.32,.016)][variant]
    for ob in body.children:
        if not ob.name.startswith(('Monocoque','Sculpted shell')):continue
        for v in ob.data.vertices:
            x,neg,y=v.co;z=-neg
            shoulder=math.exp(-((y-waist)/.141)**2)*max(0,1-(z/.96)**2)**2
            hip=math.exp(-((z+1.39)/.47)**2)*max(0,min(1,(y-.69)*5))
            if abs(x)>.8:v.co.x+=math.copysign(bulge*(hip-.74*shoulder),x)
            if y>.45 and abs(x)<.7 and z>.8:
                v.co.z+=depth*math.exp(-((abs(x)-.31)/.24)**2)*max(0,1-((z-1.48)/.68)**2)
        ob.data.update()
    for s in [-1,1]:
        line=[]
        for j in range(12):
            t=j/11;z=roof[-1][0]+.06+(2.037-roof[-1][0])*t
            x=split-sweep*t
            h=sample(shell,z)[1]+depth*math.exp(-((x-.31)/.24)**2)*max(0,1-((z-1.48)/.68)**2)
            line.append((s*x,h-.006,z))
        for a,b in zip(line,line[1:]):link('Bonnet shut',a,b,.004,black,body)
        for x in outlets:
            loft('Rolled exhaust lip',[[(s*x+r*cos(i*pi/18),.338+r*sin(i*pi/18),z) for i in range(36)] for z,r in [(-2.278,.089),(-2.299,.086),(-2.3,.075),(-2.289,.073)]],rotor,body,True,True)
        if variant<8:
            for j in range(7):
                x=s*(.061+j*.063)
                link('Radiator fin',(x,.252,2.255),(x+s*sweep*.27,.416,2.255),.007,dark,body)
        if variant==10:
            for j in [-1,1]:
                for k in [-1,1]:
                    link('Matrix lamp',(s*(.735+j*.043),.68+k*.047,2.129),(s*(.735+j*.043),.68+k*.047,2.161-k*.035),.022,led,body)
        if variant==8:
            for j in range(4):
                link('Blade strut',(s*(.43+.085*j),.22,2.224),(s*(.5+.085*j),.375,2.17),.012,dark,body)
    studio(body,paint,dark,black,silver,glass,led,tail,weave,accent,rotor,kit)
    for ob in body.children:
        if ob.type!='MESH':continue
        for vertex in ob.data.vertices:
            z=-vertex.co.y
            vertex.co.y-=(df if z>0 else -dr)*max(0,min(1,abs(z)/.86,(2.005-abs(z))/.19))
        ob.data.update()
    bpy.context.scene.render.fps=60
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(source))

for variant,model in enumerate(['AceR1','PhantomGT','VortexX','Nightblade','ApexRS','Vector36','Ironvale','Solace','VortexSVX','BavarianM46','Falcon992']):
    if variant==9: continue  # bespoke shell is exported by e46.py
    if any(arg.startswith('--only=') and model not in arg[7:].split(',') for arg in sys.argv):continue
    df,dr,*outlets=ast.literal_eval((project/'src/fit.ts').read_text().split('=')[1])[variant]
    wheels={name:(x,y,1.36+df if z>0 else -1.37-dr) for name,(x,y,z) in wheels.items()}
    if '--premium' in sys.argv and variant<8: continue
    source=project/'blender/source'/(model+'.blend')
    target=project/'assets/models'/(model+'.glb')
    if '--export-only' not in sys.argv:
        generate()
    else:
        bpy.ops.wm.open_mainfile(filepath=str(source))
    for name in ['Body',*wheels]:
        assert bpy.data.objects.get(name),name
    tmp=target.with_name('model.pending.glb')
    bpy.ops.export_scene.gltf(filepath=str(tmp),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False)
    raw=tmp.read_bytes()
    magic,version,size,count,kind=struct.unpack_from('<4s4I',raw)
    assert magic==b'glTF' and version==2 and size==len(raw)
    doc=json.loads(raw[20:20+count])
    nodes={n.get('name'):n for n in doc['nodes']}
    for name,center in wheels.items():
        assert all(abs(a-b)<.001 for a,b in zip(nodes[name]['translation'],center))
    assert {'Paint','SmokeGlass','Headlamp','StopLamp'} <= {m['name'] for m in doc['materials']}
    tmp.replace(target)
    print('VERIFIED',bpy.app.version_string,source,target,len(raw),'bytes',len(doc['meshes']),'meshes')
    
    