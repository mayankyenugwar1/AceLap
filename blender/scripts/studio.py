exec(compile((project/'blender/scripts/optics.py').read_text(),'optics.py','exec'))
# Surface development in unshifted axle space. Preserve fit.ts wheel and exhaust sockets.
def studio(body,paint,dark,black,silver,glass,led,tail,weave,accent,rotor,kit):
    k=variant
    # haunch, nose taper, belt concavity, roof crown, cabin setback, deck height
    hip,taper,cove,crown,offset,deck=[
      (.058,.105,.027,-.028,.04,.035),(.061,.186,.034,.026,-.11,.044),
      (.063,.082,.058,.018,.098,-.023),(.048,.125,.021,-.021,.08,.011),
      (.072,.171,.047,.067,.067,.012),(.047,.062,.018,.044,-.042,.048),
      (.062,.044,.029,.032,-.095,.056),(.054,.174,.039,.022,-.076,.031),
      (.038,.059,.046,-.012,.045,.024),None,(.054,.126,.022,.024,.018,.016)][k]
    discard=('Side gill','Side intake fin','Racing inlay','Rear louvre','Bonnet vent','Front canard','Splitter slat','Grille vane','Radiator fin','Brake duct','Front intake','Front splitter','Daylight blade','LED projector','DRL housing','Door shut','Door seam','Intake bridge','Wing tip','Wing riser','Deck plane','Wing extension','Deck strut','Wing sail','Ducktail','Twin foil','Quarter fin','Quarter shutter','Fastback buttress','Hood scoop','Grille bar','Fender return','Plate crest','Rear aero channel','Mesh spine','Louvre','Engine louver','Front scoop','Blade strut','Air curtain','Radiator')
    for ob in list(body.children):
        if ob.name.startswith(discard):
            bpy.data.objects.remove(ob,do_unlink=True)
    def wave(z,at,r):return math.exp(-((z-at)/r)**2)
    def warp(x,y,z,canopy=False):
        ax=abs(x)
        front=max(0,min(1,(z-1.62)/.60))
        haunch=wave(z,-1.38,.47)
        xx=x*(1+hip*haunch+.036*wave(z,1.36,.38)-cove*wave(z,-.17,.68)*wave(y,.49,.22))
        if ax<.74:xx=x
        yy=y+deck*wave(z,-1.91,.49)*min(1,max(0,(y-.59)*4))
        zz=z-taper*front*ax**2
        if canopy:
            t=max(0,min(1,(y-.88)*3.8))
            yy+=crown*t
            zz+=offset*t
            xx*=1-(.032 if k in (1,2,4,7,8,10) else .009)*t
        if abs(xx)>1.064:xx=math.copysign(1.064+.069*math.tanh((abs(xx)-1.064)/.069),xx)
        return xx,yy,zz
    for ob in body.children:
        if ob.type!='MESH':continue
        if ob.data.materials[0] in kit.values() and ob.data.materials[0]!=kit['Cabin']:continue
        if ob.name.startswith(('Tail pipe','Rolled exhaust','Fixed caliper','Wing','GT airfoil','Swan neck','Reverse','Plate','Lens rib')):continue
        canopy=ob.name.startswith(('Panoramic','Roof','Pillar','Glazing','Canopy','B pillar','Window split','Wiper'))
        for p in ob.data.vertices:
            x,v,y=p.co
            if ob.name.startswith(('Sculpted shell','Monocoque')) and abs(x)>.7 and y>.71:
                y+=hip*.85*wave(-v,-1.4,.55)*wave(abs(x),.92,.17)
            p.co=xyz(warp(x,y,-v,canopy))
            if k==10 and ob.name.startswith(('Oval bucket','Ellipse LED','Projector','Matrix lamp')):
                p.co.y-=.051
                if ob.name.startswith('Oval bucket'):ob.data.materials[0]=black
        ob.data.update()
    def shape(name,pts,m,depth=.024,r=.005):
        return loft(name,[[(s*x,y,z+d) for x,y,z in pts] for d in (-depth,0)],m,body,False,False,r)
    def chin(x):return (2.355 if k==8 else 2.313 if k==10 else 2.251)-taper*x*x
    def strip(name,points,r,m,parent=body):
        for a,b in zip(points,points[1:]):link(name,a,b,r,m,parent)
    def wing(h,span,depth):
        m=kit['StockWing']
        loft('Cambered foil',[[(x*span,h+.055*abs(x)**3+dy,-2.004+z*depth) for dy,z in [(.03,-.55),(-.011,-.47),(-.024,.33),(.001,.51),(.029,.05)]] for x in [-1,-.82,-.58,-.28,0,.28,.58,.82,1]],m,body)
        for side in (-1,1):
            x=side*span*.59
            strip('Wing pylon',[(x,.826,-1.76),(x,h-.039,-1.917),(x,h,-2.015)],.027,m)
            block('End fence',(side*span,h+.045,-2.01),(.026,.134,depth*1.12),m,body,.011)
    if k<8:
        if k in (0,2,4,5):
            wing([1.105,0,1.019,0,1.286,1.178][k],[.941,0,1.012,0,1.054,.893][k],.236 if k!=4 else .31)
        elif k==3:
            block('Hatch spoiler',(0,1.26,-1.827),(1.59,.061,.263),kit['StockWing'],body,.025)
        else:
            h=sample(shell,-2.12)[1]+deck
            loft('Kamm lip',[[(x,h+dy-.068*x*x,-2.135+z) for dy,z in [(-.092,.108),(.032,-.084),(.076,-.105),(.011,.088)]] for x in [-.86,-.61,-.32,0,.32,.61,.86]],kit['StockWing'],body)
    if k==8:
        for j in range(6):
            z=-1.89+.152*j
            y=max(sample(shell,z)[1],sample(roof,z)[1])+.036
            loft('V12 shutter',[[(x,y+.025*(1-abs(x))+.25*d,z+d-.13*abs(x)) for d in (-.052,.052)]+[(x,y-.025,z+.056-.13*abs(x)),(x,y-.047,z-.058-.13*abs(x))] for x in [-.59,-.31,0,.31,.59]],weave,body)
    if k==10:
        block('Upper plane',(0,1.441,-2.082),(1.97,.032,.155),kit['StockWing'],body,.013)
        block('Lens panel',(0,.711,-2.267),(1.63,.092,.026),dark,body,.011)
    for s in (-1,1):
        sig=material('SignalL' if s>0 else 'SignalR',(.31,.103,.008),.12,.24)
        block('Repeater bezel',(s*.756,.568,-2.25),(.178,.045,.104),dark,body,.009)
        block('Amber repeater',(s*.756,.568,-2.306),(.152,.017,.014),sig,body,.004)
        # Rolled bumper corners close the sides of the radiator ducts.
        def bumper(edge,cap):
            return [(s*x,h,z) for x,h,z in [(.46,.159,edge),(.81,.155,edge),(.922,.205,edge),(.914,cap*.72,edge),(.863,cap*.95,edge),(.764,cap,edge),(.594,cap-.053,edge),(.452,cap-.114,edge)]]
        cap=[.593,.642,.53,.608,.651,.61,.662,.655,.475,0,.636][k]
        z=chin(.74)
        loft('Bumper roll',[bumper(z-.337,cap+.064),bumper(z-.098,cap),bumper(z-.031,cap-.026)],paint,body)
        if k==10:
            loft('Front haunch',[[(s*(x+rx*cos(a)),y+ry*sin(a),f-.114*sin(a)) for a in [j*pi/24 for j in range(48)]] for x,y,f,rx,ry in [(.776,.576,1.63,.214,.255),(.754,.634,1.87,.213,.22),(.733,.681,2.036,.186,.185),(.733,.693,2.116,.172,.165)]],paint,body)
            shape('Tail vent',[(.508,.304,-2.275),(.826,.33,-2.275),(.866,.489,-2.275),(.497,.467,-2.275)],black,-.124)
            for j in range(3):block('Tail slat',(s*.677,.34+j*.048,-2.282),(.293,.014,.025),weave,body,.004)
        if k==8:
            shape('Rear cooling port',[(.447,.279,-2.275),(.844,.32,-2.275),(.881,.49,-2.275),(.508,.496,-2.275)],black,-.115)
            for j in range(5):
                x=.522+j*.061
                link('Cooling rib',(s*x,.323,-2.281),(s*(x+.05),.477,-2.281),.011,dark,body)

        # Swept splitter and inset ducts conform to each nose.
        loft('Chin blade',[[(s*x,y,chin(x)+d) for y,d in [(.117,.018),(.162,.024),(.18,-.045),(.147,-.294),(.119,-.266)]] for x in [0,.22,.43,.62,.78,.9,.958]],weave,body)
        edge=[.43,.58,.32,.411,.385,.47,.635,.54,.268,.4,.394][k]
        high=[.409,.41,.334,.455,.375,.439,.47,.435,.32,.4,.357][k]
        for j,points in enumerate([[(0,.188),(edge,.188),(edge-.059,high),(0,high+.018)],[(edge+.058,.197),(.891,.189),(.842,high+.049),(edge+.033,high-.023)]]):
            pts=[(x,y,chin(x)+.008) for x,y in points]
            shape('Radiator throat',pts,black,.146)
            strip('Chamfer',[(s*x,y,z+.003) for x,y,z in pts+[pts[0]]],.012,weave if k not in (1,7) else silver)
        for j in range(3):
            y=.222+.046*j
            a=edge+.071;b=.84
            link('Side louver',(s*a,y,chin(a)+.018),(s*b,y+.018,chin(b)+.018),.008,dark,body)
        for j in range(7):
            x=(edge-.09)*(j+.5)/7
            link('Grille inset',(s*x,.205,chin(x)+.006),(s*x,high-.017,chin(x)+.006),.007,silver if k==7 else dark,body)
        if k in (8,10,4,0,2,3,6):
            x=.312 if k!=10 else .28
            def vent(z,w,h):
                return [warp(s*(x+dx),sample(shell,z)[1]+h+dy,z) for dx,dy in [(-w,0),(w,0),(w,-.048),(-w,-.048)]]
            loft('Air extractor',[vent(z,w,.044) for z,w in [(1.227,.107),(1.31,.139),(1.601,.119),(1.74,.066)]],black,body)
            for j in range(4):
                z=1.3+.095*j
                loft('Extractor vane',[vent(z,.111,.051),vent(z+.039,.11,.065)],weave,body)
        if k==10:
            for j in range(6):
                z=1.12+.068*j
                block('RS fender gill',(s*.86,sample(shell,z)[2]+.011,z),(.167,.028,.046),weave,body,.009)
        for axle in [1.36,-1.37]:
            loops=[]
            for i in range(41):
                t=i*pi/40;z=axle+.431*cos(t)
                w=sample(shell,z)[0]+(.031 if k<8 else .008)
                loops.append([warp(s*(w+x),.38+r*sin(t),axle+r*cos(t)) for x,r in [(-.082,.41),(.003,.414),(.021,.43),(.007,.456),(-.055,.482)]])
            loft('Wheel arch flange',loops,paint,body)
        # Recessed belt line and tapered blade within the door.
        def side(z,h,delta=.0):
            w=sample(shell,z)[0]+.012
            return warp(s*(w+delta),h,z)
        strip('Door reveal',[side(z,h) for z,h in [(-.493,.736),(-.535,.622),(-.501,.312),(-.393,.26),(.535,.254),(.664,.34),(.704,.618),(.661,.746)]],.004,black)
        link('Flush handle',side(-.426,.684),side(-.273,.689),.018,dark,body)
        link('Handle edge',side(-.418,.693,.012),side(-.295,.696,.012),.007,silver,body)
        if k in (0,2,4,8,10):
            loft('Rear brake inlet',[[side(z,h,d) for d,h in [(-.054,.28),(.026,.273),(.04,top),(-.06,top+.031)]] for z,top in [(-.86,.784),(-.761,.732),(-.584,.48),(-.548,.32)]],black,body)
            strip('Intake lip',[side(z,h,.046) for z,h in [(-.85,.797),(-.746,.741),(-.585,.49),(-.549,.311)]],.022,paint)
        else:
            for j in range(3):
                z=.78-.064*j
                link('Fender exit',side(z,.662),side(z-.072,.441+j*.032),.016,weave,body)
        # Side glass weather seal, rear screen and rear undertray.
        strip('Chrome surround',[warp(s*w*.858,h-.069,z,True) for z,w,h in roof[1:-1]],.011,silver if k in (1,5,7) else dark)
        for j in range(3):
            x=.102+j*.175
            shape('Rear channel',[(x,.123,-2.317),(x+.03,.123,-2.317),(x+.032,.27,-2.317),(x,.264,-2.317)],weave,-.245)
        for z in [-.48,-.34]:
            block('Seat bolster',(s*.546,.873,z),(.094,.348,.128),kit['Cabin'],body,.035)
    # Sectioned forged spokes rather than cylindrical rods.
    for label,center in wheels.items():
        p=bpy.data.objects[label];s=1 if center[0]>0 else -1
        for o in list(p.children):
            if o.name.startswith('Split spoke'):bpy.data.objects.remove(o,do_unlink=True)
        n=[5,9,6,7,5,8,5,12,5,0,10][k]
        for i in range(n):
            a=i*pi*2/n
            for branch in ([-1,1] if k in [0,2,4,6,8] else [1]):
                bend=[.175,.081,.278,-.12,.245,.107,.086,-.096,.245,0,.104][k]*branch
                loft('Milled spoke',[[(s*(x+dx),r*cos(a+b+q),r*sin(a+b+q)) for dx,q in [(-.021,-w),(.004,-w),(.012,-.62*w),(.012,.58*w),(.003,w),(-.021,w)]] for x,r,b,w in [(.15,.039,0,.31),(.137,.104,bend*.08,.162),(.148,.208,bend*.74,.076),(.128,.284,bend,.064)]],kit['StockSpoke'],p)
        tread=[]
        for j in range(42):
            t=pi*j/21
            for a in (-1,1):
                tread.extend([(a*x,r*cos(t+b),r*sin(t+b)) for x,r,b in [(.058,.3806,0),(.058,.3806,.014),(.104,.3799,.078),(.104,.3799,.064)]])
        part('Tread grooves',tread,[(i,i+1,i+2,i+3) for i in range(0,len(tread),4)],black,p)

    optics_pack(body,k,chin,dark,black,led,tail)
