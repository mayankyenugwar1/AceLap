"""Ace R1 Meridian. Construction coordinates are (lateral, height, forward), metres."""
import bpy, bmesh, sys, math, struct, json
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

def generate():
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
    # Longitudinal stations: forward, half beam, spine and fender heights.
    stations=[(-2.21,.82,.84,.82),(-2.13,.95,.9,.9),(-1.91,1.01,.88,.965),
              (-1.37,1.037,.86,1.01),(-.94,.994,.82,.93),(-.55,.956,.805,.84),
              (.24,.935,.786,.81),(.85,.976,.78,.9),(1.36,1.01,.735,.934),
              (1.82,.98,.645,.795),(2.08,.91,.58,.65),(2.22,.77,.545,.54)]
    if variant in (5,6,7):
        # Square shoulders on the touring coupe, bluff muscle nose and tapered grand tourer.
        stations=[(z,w*(1+(.055 if variant==6 else .042 if variant==5 else -.07)*min(1,abs(z)/2)**5),h+max(0,z-.8)*[.077,.104,.036][variant-5],f+max(0,z-1.25)*[.078,.095,.032][variant-5]) for z,w,h,f in stations]
    rings=[]
    for A,B in zip(stations,stations[1:]):
        for j in range(10 if B!=stations[-1] else 11):
            z,w,h,f=[a+(b-a)*j/10 for a,b in zip(A,B)]
            w+=.024*math.exp(-((abs(z)-1.42)/.46)**2)
            f+=.034*math.exp(-((abs(z)-1.35)/.52)**2)
            dist=min(abs(z-1.36),abs(z+1.37))
            low=.17 if dist>.435 else .38+sqrt(max(0,.435**2-dist**2))
            shoulder=max(f-.115,low+.06)
            side=[(.32*w,h-.006),(.56*w,h-.012),(.72*w,h*.45+f*.55),(.825*w,f+.004),(.886*w,f),
                  (.945*w,f-.024),(.99*w,shoulder), (w,.6*shoulder+.4*low),
                  (.982*w,low+.026),(.953*w,low),(.74*w,low-.008),(.715*w,.16)]
            rings.append([(x,y,z) for x,y in side]+[(-x,y,z) for x,y in reversed(side)])
    loft('Sculpted shell',rings,paint,body)
    # Wraparound tinted canopy with a roof blade and an exposed painted perimeter.
    roof=[(-1.62,.68,.895),(-1.28,.76,1.002),(-.84,.785,1.224),(-.61,.786,1.302),
          (-.4,.782,1.328),(.04,.777,1.315),(.25,.778,1.276),(.62,.794,1.096),(1.06,.817,.813)]
    rings=[]
    if variant==5: roof=[(z,w,.89+(h-.89)*1.028 if -.85<z<.26 else h) for z,w,h in roof]
    if variant==7: roof=[(z-.18*max(0,-z),w,h) for z,w,h in roof]
    for z,w,h in roof:
        edge=[(.48*w,h),(.75*w,h-.022),(.85*w,h-.069),(w,.825 if z<.7 else .77),(.97*w,.675)]
        rings.append([(x,y,z) for x,y in edge]+[(-x,y,z) for x,y in reversed(edge)])
    loft('Panoramic glazing',rings,glass,body)
    loft('Roof panel',[[(x*w,h+.012-.039*x*x,z) for x in (-.8,-.55,0,.55,.8)]+[(.78*w,h-.05,z),(-.78*w,h-.05,z)] for z,w,h in roof[2:7]],paint,body)
    block('Rear recess',(0,.595,-2.206),(1.68,.337,.083),dark,body,.035)
    block('Smoked light bridge',(0,.716,-2.256),(1.61,.035,.027),glass,body,.01)
    block('Rear diffuser',(0,.247,-2.19),(1.81,.185,.166),dark,body,.037)
    block('Front splitter',(0,.165,2.134),(1.84,.065,.245),dark,body,.024)
    block('Front intake',(0,.335,2.226),(1.08,.217,.05),black,body,.022)
    block('Deck plane',(0,1.07,-1.994),(1.963,.052,.235),dark,body,.022)
    for i in range(-3,4):
        block('Diffuser strake',(i*.137,.206,-2.22),(.021,.179,.212),black,body,.006)
    for s in (-1,1):
        for a,b in zip(roof[1:6],roof[2:7]):
            link('Canopy rail',(s*a[1]*.81,a[2]-.033,a[0]),(s*b[1]*.81,b[2]-.033,b[0]),.029,paint,body)
        link('A post',(s*.633,1.245,.25),(s*.677,1.049,.62),.035,paint,body)
        link('A post lower',(s*.677,1.049,.62),(s*.78,.77,1.035),.035,paint,body)
        link('C post',(s*.635,1.206,-.84),(s*.82,.862,-1.34),.059,paint,body)
        link('Window split',(s*.67,1.24,-.48),(s*.791,.82,-.55),.018,dark,body)
        link('Mirror stay',(s*.765,.88,.62),(s*1.01,.962,.58),.026,dark,body)
        block('Mirror',(s*1.012,.97,.571),(.222,.1,.14),paint,body,.048)
        block('Mirror lens',(s*1.015,.977,.501),(.159,.062,.015),silver,body,.007)
        block('Sill',(s*.94,.175,0),(.133,.128,1.82),dark,body,.026)
        block('Sill accent',(s*1.007,.2,0),(.014,.021,1.65),silver,body,.005)
        block('Handle',(s*.959,.726,-.398),(.029,.037,.205),dark,body)
        for j in range(4):
            block('Side gill',(s*(.975+j*.006),.499,-.635-j*.06),(.032,.279,.03),dark,body,.008)
        block('Wing riser',(s*.57,.96,-1.99),(.052,.211,.115),dark,body)
        block('Wing tip',(s*.97,1.07,-1.994),(.025,.126,.251),paint,body,.009)
        block('Lamp surround',(s*.579,.646,-2.252),(.512,.114,.03),black,body)
        for track in () if variant>=5 else (((.12,.635),(.43,.687),(.77,.7),(.825,.651),(.718,.598),(.49,.606)),((.39,.644),(.66,.66),(.71,.643))):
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
        for x in (.598,.794):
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
        count=[5,8,6,7,9,10,5,12][variant]
        lathe("Sidewall rib",[(.14,.317),(.144,.322),(.14,.328)],dark)
        for i in range(count):
            a=i*pi*2/count
            for d in (-1,1):
                link('Split spoke',(s*.144,.045*cos(a),.045*sin(a)),(s*.128,.282*cos(a+d*[.215,.07,.15,.27,.09,.035,.122,.05][variant]),.282*sin(a+d*[.215,.07,.15,.27,.09,.035,.122,.05][variant])),.018,silver,pivot)
            block('Wheel nut',(s*.17,.043*cos(a),.043*sin(a)),(.012,.017,.017),dark,pivot,.005)
        for i in range(16):
            a=i*pi/8
            block('Rotor slot',(s*.082,.194*cos(a),.194*sin(a)),(.006,.013,.013),black,pivot,.002)
        block('Fixed caliper',(center[0]+s*.097,.38,center[2]-.172),(.047,.223,.096),amber,body,.019)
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
        for j in range(5):
            block('Bonnet shutter',(s*.262,.768-.018*j,1.33+j*.09),(.223,.048,.072),kit['HoodKit'],body,.012)
        link('Swan neck',(s*.51,.852,-1.84),(s*.56,1.205,-2.016),.035,kit['WingKit'],body)
        for x in (.598,.794):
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
    for ob in body.children:
        for vertex in ob.data.vertices:
            x,nz,y=vertex.co; z=-nz
            wing=ob.name.startswith(('GT airfoil','Swan neck','Wing','Twin foil','Deck plane'))
            if ob.name.startswith(('GT airfoil','Swan neck')): pass
            elif wing:
                y=.88+(y-.88)*[1,1,.71,1.39,1.74,1.17,.63,.36][variant]
            elif y>.86 and -1.78<z<1.14:
                cabin=min(1,(y-.86)*2.1)
                y=.86+(y-.86)*[1,.91,.78,1.16,.85,1.21,1.17,.99][variant]
                z+=cabin*[0,-.185,.16,-.08,.09,-.107,-.19,-.22][variant]
                x*=1+cabin*[0,.035,-.11,.015,-.058,.033,.054,-.012][variant]
            if z>1.78:
                z+=(z-1.78)*[0,.13,-.14,-.09,.17,-.06,.045,.045][variant]
                y+=max(0,y-.32)*(z-1.78)*[0,-.22,-.33,.31,-.32,.42,.27,.12][variant]
            if ob.name.startswith('Sculpted shell'):
                y+=max(0,y-.83)*math.exp(-((abs(z)-1.37)/.49)**2)*[.09,.24,.35,.09,.18,-.2,.07,-.06][variant]
            vertex.co=(x,-z,y)
        ob.data.update()
    bpy.context.scene.render.fps=60
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(source))

for variant,model in enumerate(['AceR1','PhantomGT','VortexX','Nightblade','ApexRS','Vector36','Ironvale','Solace']):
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
    
    