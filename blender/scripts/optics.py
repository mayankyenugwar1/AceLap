# Local coordinates are metres on the lens, +depth faces out of the car.
def optics_pack(body,k,chin,dark,black,led,tail):
    for o in list(body.children):
        if o.type=='MESH' and (o.data.materials[0] in (led,tail) or o.name.startswith(('Lamp surround','Smoked light bridge','Lens panel','Oval bucket','Blade light well','Lens rib','Reverse bezel','Reverse lens','Repeater bezel','Amber repeater'))):
            bpy.data.objects.remove(o,do_unlink=True)
    silver=material('Reflector',(.45,.51,.58),.93,.19)
    clear=material('Crystal',(.33,.47,.59),.16,.14)
    red=material('Ruby',(.49,.003,.008),.21,.19)
    beam=material('BiLED',(.48,.63,.77),.45,.15)
    lacquer=material('OpticBlack',(.008,.011,.015),.48,.18)
    diffuser=material('LightPipe',(.36,.415,.46),.08,.26)
    core=material('Filament',(.82,.023,.003),.06,.24)
    reverse=bpy.data.materials['ReverseLamp']
    # Span, centreline height, half-height, upsweep, optical profile.
    noses=[
      (.365,.885,.524,.094,.04,0),(.38,.884,.556,.105,.016,1),
      (.355,.891,.471,.085,.059,2),(.48,.872,.552,.103,.009,3),
      (.548,.856,.544,.137,.013,4),(.396,.847,.545,.092,.004,5),
      (.376,.89,.555,.116,0,6),(.398,.876,.554,.101,.032,7),
      (.433,.919,.578,.104,.088,8),None,(.571,.895,.712,.157,0,10)]
    backs=[
      (.235,.845,.675,.083,.021),(.18,.86,.678,.074,.037),
      (.292,.875,.668,.078,-.018),(.436,.86,.664,.102,.017),
      (.253,.838,.68,.074,.012),(.368,.865,.665,.098,0),
      (.356,.864,.667,.097,.006),(.055,.852,.688,.067,.033),
      (.166,.889,.705,.091,.004),None,(0,.879,.712,.052,.005)]
    for s in (-1,1):
        sig=bpy.data.materials['SignalL' if s>0 else 'SignalR']
        for front in [True,False]:
            lo,hi,h,ry,rise=(noses[k] if front else backs[k])[:5]
            cx=(lo+hi)/2;rx=(hi-lo)/2
            def pt(u,v,d):
                x=cx+rx*u;y=h+ry*v+rise*u
                if not front and k==10:return (s*x,.747+.055*v-.046*x*x,-2.286-d+.022*x*x)
                if not front:return (s*x,y,-(2.292 if k==8 else 2.268 if k!=10 else 2.286)-d+.012*x*x)
                z=chin(x)+.009-.031*v
                if k==8:z=2.199-.103*u-.063*v
                if k==10:z=2.146-.117*v-.02*u*u
                return s*x,y,z+d
            def ellipse(x,y,w,b,n=28,start=0,end=2*pi):
                return [(x+w*cos(t),y+b*sin(t)) for t in [start+(end-start)*j/n for j in range(n)]]
            if front:
                poly=[
                  [(-1,-.52),(-.62,.84),(.84,1),(1,.4),(.77,-.97),(-.54,-.84)],
                  ellipse(0,0,1,1,40),[(-1,.16),(-.66,.76),(1,1),(.73,-.97),(-.47,-.69)],
                  [(-1,.82),(.75,1),(1,.65),(.94,-1),(.48,-.95),(-1,-.46)],
                  ellipse(0,0,1,1,40),[(-1,-.74),(-.89,.83),(.84,1),(1,.64),(.95,-.78),(.63,-1),(-.78,-.94)],
                  [(-1,-.46),(-.92,.67),(-.58,1),(.71,.96),(1,.45),(.93,-.69),(.55,-1),(-.65,-.92)],
                  [(-1,-.45),(-.45,.81),(.46,1),(1,.32),(.78,-.73),(-.14,-1)],
                  [(-1,-.09),(-.75,.57),(.82,1),(.98,.92),(.65,-.56),(.08,-.94),(-.46,-.88)],None,ellipse(0,0,1,1,48)][k]
            else:
                cut=[.31,.22,.37,.17,.29,.16,.19,.24,.13,0,.08][k]
                poly=[(-1,-.61),(-1+cut,.92),(.84,1),(1,.52),(.93,-.89),(-.68,-1)] if k!=10 else [(-1,-.56),(-1,.58),(.81,.64),(1,1),(.93,-.7),(.55,-1)]
            def ring(r,d):
                return [pt(-1 if k==10 and not front and u==-1 else u*r,v*r,d) for u,v in poly]
            if front:
                loft('Painted aperture return',[ring(1.158,-.136),ring(1.091,-.038),ring(1.047,.012),ring(1.005,.016),ring(.996,-.013)],bpy.data.materials['Paint'],body,True,True)
            loft('Recessed lamp cassette',[ring(1.04,-.119),ring(1.045,-.008),ring(1,.003)],lacquer,body,False)
            loft('Anodised edge',[ring(1,0),ring(1,.027),ring(.959,.031),ring(.955,.002)],lacquer,body,True,True)
            loft('Lens seal',[ring(.959,.018),ring(.955,.031),ring(.948,.032),ring(.946,.016)],silver,body,True,True)
            loft('Moulded cover',[ring(.945,.029),ring(.913,.046),ring(.72,.055),ring(.42,.061),ring(.18,.063)],clear if front else red,body)
            def guide(path,mat,r=.009,d=.021):
                pts=[pt(u,v,d) for u,v in path]
                # Rectangular extruded light pipe with mitred bends.
                loops=[]
                for j,p in enumerate(pts):
                    a=pts[max(0,j-1)];b=pts[min(len(pts)-1,j+1)]
                    x,y=b[0]-a[0],b[1]-a[1];scale=r/max(.00001,math.hypot(x,y))
                    loops.append([(p[0]-y*scale*i,p[1]+x*scale*i,p[2]+z) for i,z in [(-1,-.01),(1,-.01),(1,.004),(-1,.004)]])
                loft('Light guide',loops,mat,body,False)
            def arc(u,v,w,b,a=0,e=2*pi):
                return ellipse(u,v,w,b,24,a,e)+[(u+w*cos(e),v+b*sin(e))]
            if front:
                paths=[
                 [[(-.82,-.44),(-.56,.52),(.77,.69),(.68,.22)]],
                 [arc(0,0,.835,.76,-.19,3.46)],
                 [[(-.78,.19),(.79,.72),(.54,-.57)],[(.51,-.55),(.24,-.52)]],
                 [[(-.85,.53),(.58,.66),(.77,.44),(.73,-.72),(.53,-.71)]],
                 [arc(0,0,.78,.78,-.46,5.15)],
                 [[(-.83,-.42),(-.79,.54),(-.11,.6),(-.06,-.25)],[(.08,-.24),(.14,.61),(.77,.65),(.77,-.5)]],
                 [arc(x,0,.31,.67,-.65,3.8) for x in (-.44,.44)],
                 [[(-.76,-.34),(-.39,.54),(.36,.71),(.75,.33)], [(-.61,-.49),(-.16,-.72),(.25,-.61)]],
                 [[(-.48,-.67),(.06,-.2),(.6,-.06),(.84,.76)],[(.06,-.2),(-.22,.59)]],None,
                 [[(i*.28,j*.36),(i*.5,j*.36)] for i in (-1,1) for j in (-1,1)]][k]
                for path in ([] if k==10 else paths):
                    width=.016 if k==8 else .017 if k==10 else .0105
                    guide(path,diffuser,width+.004,.016)
                    guide(path,led,width,.024)
                if k==8:
                    for x in [-.67,-.51,-.35]:
                        for y in [-.08,.24]:
                            def hexagon(r,d):return [pt(u,v,d) for u,v in ellipse(x,y,r,r*2.28,6)]
                            loft('Matrix reflector',[hexagon(.064,.005),hexagon(.064,.02),hexagon(.049,.021),hexagon(.044,.01)],silver,body,False,True)
                            loft('Matrix pixel',[hexagon(.038,.007),hexagon(.033,.014)],beam,body,False)
                if k==10:
                    guide(arc(0,0,.858,.862),silver,.003,.018)
                    for i in (-1,1):
                        for j in (-1,1):
                            def cell(r,d):
                                return [pt(i*.396+math.copysign(abs(cos(t))**.52,cos(t))*r*.17,j*.365+math.copysign(abs(sin(t))**.52,sin(t))*r*.117,d) for t in [q*pi/10 for q in range(20)]]
                            loft('Quad bezel',[cell(1.26,.005),cell(1.16,.021),cell(1,.022),cell(.92,.011)],silver,body,True,True)
                            loft('Quad light',[cell(.94,.012),cell(.9,.023),cell(.69,.026)],led,body)
                    for j in range(32):
                        t=j*pi/16
                        guide([(r*cos(t),r*sin(t)) for r in (.68,.79)],lacquer,.003,.013)
                units=[[(-.25,-.11),(.23,-.09)],[(-.23,-.13),(.24,-.13)],[(-.15,-.22),(.25,-.1)],[(-.45,-.04),(.1,-.03)],[(0,0)],[(-.46,-.07),(.44,-.06)],[(-.44,0),(.44,0)],[(-.19,-.03),(.29,.036)],[(.31,.427)],None,[(0,0)]][k]
                radius=[.038,.046,.031,.041,.064,.043,.061,.043,.037,0,.051][k]
                for u,v in units:
                    def circle(r,d):return [pt(x,y,d) for x,y in ellipse(u,v,r*radius/rx,r*radius/ry,24)]
                    loft('Parabolic cup',[circle(.45,.005),circle(.98,.016),circle(1,.024),circle(.86,.024),circle(.56,.013)],silver,body,True,True)
                    loft('Focus barrel',[circle(.86,.014),circle(.81,.029),circle(.7,.032),circle(.66,.011)],lacquer,body,True,True)
                    loft('Focus lip',[circle(.76,.031),circle(.72,.033),circle(.69,.031)],silver,body,True,True)
                    loft('Bi LED iris',[circle(.68,.016),circle(.65,.028),circle(.51,.036),circle(.31,.041),circle(.12,.043)],beam,body)
                if k==8:guide([(-.23,-.715),(.096,-.68)],sig,.004)
                elif k==10:guide([(x,-.86*sqrt(1-x*x)) for x in [-.38,-.23,0,.23,.38]],sig,.004)
                else:guide([(-.24,-.79 if k==4 else -.61),(.16,-.79 if k==4 else -.63)],sig,.005)
            else:
                paths=[
                 [[(-.8,-.4),(-.55,.56),(.73,.63),(.78,.14),(.28,-.18)]],
                 [[(-.78,-.18),(-.61,.44),(.76,.64)], [(-.42,-.16),(.7,.21)]],
                 [[(-.78,-.32),(-.44,.48),(.81,.49),(.34,-.21),(-.17,-.27)]],
                 [[(-.65,.53),(.7,.61),(.74,-.31),(.31,-.31)], [(-.57,.13),(.26,.17)]],
                 [[(-.76,.07),(.73,.62),(.79,-.19),(.15,-.23)]],
                 [arc(x,.12,.294,.57) for x in (-.39,.39)],
                 [[(x,-.37),(x+.17,.56)] for x in (-.63,-.18,.27)],
                 [[(-.8,.04),(.22,.55),(.8,.5),(.41,-.12),(-.15,-.22)]],
                 [[(x-.215,.07),(x,.07),(x+.19,.61)] for x in (-.5,.015,.526)]+[[(x,.07),(x+.19,-.43)] for x in (-.5,.015,.526)],None,
                 [[(-1,.13),(.65,.13),(.87,.48)],[(.28,-.29),(.74,-.19)]]][k]
                if k==10:
                    # Continuous bowed lens, taper to the outer quarter panels.
                    paths=[[(i/16-1,.19) for i in range(32)]]
                for path in paths:
                    w=.014 if k in (6,8) else .0115
                    guide(path,tail,w,.019)
                    guide(path,core,w*.39,.027)
                if k==10 and s==1:
                    for mat,w,d in [(tail,.014,-2.322),(core,.005,-2.329)]:
                        block('Bridge diode',(0,.757,d),(.087,2*w,.007),mat,body,.002)
                guide([(-.59,-.64),(-.24,-.64)],reverse,.006)
                guide([(.31,-.674),(.74,-.657)],sig,.006)
