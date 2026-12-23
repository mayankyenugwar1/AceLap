import bpy, math, pathlib
from math import sin,cos,pi,sqrt,exp
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
def assembly(name,p=(0,0,0)):
 o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o);o.location=p[0],-p[2],p[1];return o
body=parent=assembly('Body')
P,C,D,B,G,S,L,R='Paint','Carbon','Intake','Coachline','SmokeGlass','Steel','Headlamp','StopLamp'
mats={}
for name,color in {P:'90959f',C:'1e2b39',D:'080b10',B:'00bfff',G:'163344',S:'a6adba',L:'e6faff',R:'f3051c','ReverseLamp':'888888','StockWing':'10202f','Rubber':'17181b','Forged':'242832','StockSpoke':'9099a5','Cabin':'192336','Ceramic':'59606a','LipKit':'17212b','WingKit':'213142','PipeKit':'aaaaaa','WheelKit':'636372','SideRing':'353535','SillKit':'111111','ArchKit':'222222','HoodKit':'121212','DiffuserKit':'121212','Ruby':'c11121','White':'ffffff','Navy':'14298a'}.items():
 m=bpy.data.materials.new(name);m.use_nodes=True;m.use_backface_culling=False
 sh=m.node_tree.nodes.get('Principled BSDF')
 rgb=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 sh.inputs['Base Color'].default_value=rgb
 sh.inputs['Metallic'].default_value=.83 if name in [S,'Forged','StockSpoke','Ceramic'] else .58 if name==P else .06
 sh.inputs['Roughness'].default_value=.87 if name=='Rubber' else .24 if name!=D else .68
 if name in [P,B,G]:sh.inputs['Coat Weight'].default_value=.88
 if name in [R,L,B]:sh.inputs['Emission Color'].default_value=rgb;sh.inputs['Emission Strength'].default_value=.075 if name==B else 1.5
 mats[name]=m
def mesh(m,v,f,smooth=True):
 a=bpy.data.meshes.new(m);a.from_pydata([(x,-z,y) for x,y,z in v],[],f);a.update()
 for face in a.polygons:face.use_smooth=smooth
 o=bpy.data.objects.new(m,a);bpy.context.collection.objects.link(o);o.parent=parent;a.materials.append(mats[m]);return o
def grid(m,rows):
 n=len(rows[0]);return mesh(m,[p for r in rows for p in r],[(k,k+1,k+n+1,k+n) for i in range(len(rows)-1) for k in range(i*n,i*n+n-1)])
def panel(m,pts):
 return mesh(m,pts,[tuple(range(len(pts)))],False)
def steps(n):return [i/n for i in range(n+1)]
def oval(m,p,r,n=24,k=10):
 x,y,z=p;a,b,c=r
 grid(m,[[(x+a*sin(t*pi)*cos(u*2*pi),y+b*cos(t*pi),z+c*sin(t*pi)*sin(u*2*pi)) for u in steps(n)] for t in steps(k)])
def tube(m,pts,r=.009,n=6):
 rows=[];u=None
 for i,p in enumerate(pts):
  d=(Vector(pts[min(i+1,len(pts)-1)])-Vector(pts[max(0,i-1)])).normalized()
  if u==None:u=d.orthogonal().normalized()
  b=d.cross(u).normalized();u=b.cross(d).normalized()
  rows.append([Vector(p)+r*(u*cos(a*2*pi)+b*sin(a*2*pi)) for a in steps(n)])
 grid(m,rows)
def block(m,x,y,z,w,h,d,bev=.008):
 vs=[(x+a*w/2,y+b*h/2,z+c*d/2) for c in [-1,1] for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 o=mesh(m,vs,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],False)
 if bev:
  mod=o.modifiers.new('edge','BEVEL');mod.width=bev;mod.segments=3
def curve(points,n=8):
 p=[Vector(q) for q in [points[0]]+points+[points[-1]]];r=[]
 for i in range(1,len(p)-2):
  a,b,c,d=p[i-1:i+3]
  for t in steps(n)[:-1]:r.append(tuple(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))))
 return r+[points[-1]]
# Stations from tail to nose, with pronounced rear haunches and recessed hood.
stations=curve([(-2.26,.948,.831,.83),(-2.08,1.034,.875,.917),(-1.46,1.065,.929,.984),(-.98,1.036,.925,.962),(-.4,.981,.873,.89),(.28,.968,.835,.837),(.86,1.003,.794,.856),(1.36,1.048,.721,.888),(1.73,1.036,.668,.824),(2.0,.998,.586,.691),(2.18,.937,.548,.571),(2.265,.848,.537,.509)],16)
wheels=[1.335,-1.375]
def nose(x,z):return z-max(0,(z-1.72)/.545)**2*.202*x*x+max(0,(-z-1.85)/.41)**2*.105*x*x
def crown(a,c,h):return c+(h-c)*a**2+.043*sin(pi*a)**2+.028*exp(-((a-.797)/.105)**2)-.032*a**16
for s in [-1,1]:
 def side(m,pts):panel(m,[(s*x,y,z) for x,y,z in pts])
 def line(m,pts,r=.009):tube(m,curve([(s*x,y,z) for x,y,z in pts]),r)
 grid(P,[[(s*w*a,crown(a,c,h),nose(w*a,z)) for a in steps(36)] for z,w,c,h in stations])
 def section(z,w,c,h):
  dist=min(abs(z-q) for q in wheels)
  bottom=.15 if dist>.424 else .38+sqrt(max(0,.424**2-dist**2))
  top=crown(1,c,h)
  return [(s*(w+.013*sin(t*pi)-(.046 if dist>.424 else .004)*t**3-.077*exp(-((z+.55)/.42)**2)*sin(pi*t)),top*(1-t)+bottom*t,nose(w,z)) for t in steps(12)]
 grid(P,[section(*p) for p in stations])
 for q in wheels:
  arc=[(s*(1.032+.014*cos(t*pi/2)),.38+.414*sin(t*pi),q+.414*cos(t*pi)) for t in steps(56)]
  grid(D,[arc,[(x*.75,y,z) for x,y,z in arc]])
  tube('ArchKit',arc,.031)
  panel(D,[(s*.742,y,z) for x,y,z in arc]+[(s*.742,.14,q-.405),(s*.742,.14,q+.405)])
 # Sculpted undercut sill and vertical inlet
 side(C,[(1.029,.151,.93),(.99,.463,.86),(1.009,.457,.534),(.999,.313,.413),(.977,.329,-.476),(1.005,.577,-.895),(1.019,.145,-.955)])
 side(B,[(1.036,.174,.886),(1,.216,.63),(1.003,.304,.504),(.998,.314,-.52),(1.014,.485,-.897),(1.034,.194,-.891)])
 side(D,[(1.025,.55,-.88),(.985,.56,-.61),(.98,.325,-.447),(1.021,.463,-.88)])
 line(B,[(.991,.461,.9),(.997,.466,.592),(.976,.412,.48)],.008)
 block(C,s*1.009,.141,-.02,.094,.057,1.835)
 block('SillKit',s*1.048,.134,-.02,.083,.058,1.84)
 for i,col in enumerate(['Ruby','White','Navy']):block(col,s*1.018,.273,.79-.063*i,.012,.049,.063,.002)
 # Glazed canopy, sweeping C surround and floating side blades
 outline=[(.851,.842,.887),(.726,1.052,.534),(.632,1.181,.167),(.646,1.193,-.365),(.734,1.123,-.793),(.845,.981,-.994),(.925,.782,-.932),(.97,.645,-.676),(.977,.581,-.214),(.984,.532,.573)]
 line(P,outline[:6],.039)
 lip=[(.766,1.152,-.761),(.864,1.068,-.935),(1.009,.964,-1.045),(1.055,.848,-1.013),(1.022,.712,-.896),(.97,.652,-.688)]
 inner=[(.765,1.151,-.76),(.802,1.04,-.69),(.851,.94,-.663),(.992,.847,-.656),(.959,.738,-.661),(.97,.652,-.686)]
 grid(D,[curve([(s*x,y,z) for x,y,z in a]) for a in [lip,inner]])
 line(S,lip+[(.94,.599,-.266),(.98,.554,.22),(.997,.53,.594)],.007)
 line(C,[(.995,.53,.594),(.992,.674,.722),(.991,.815,.76)],.005)
 top=curve(outline[:6])
 grid(G,[top,[(s0+.083,.825+.052*i/(len(top)-1),z) for i,(s0,y,z) in enumerate(top)]]) if s==1 else grid(G,[[(-x,y,z) for x,y,z in top],[(-x-.083,.825+.052*i/(len(top)-1),z) for i,(x,y,z) in enumerate(top)]])
 line(D,[(.771,1.151,-.672),(.846,.907,-.643),(.872,.889,-.63)],.021)
 side(D,[(.759,1.1,-.794),(.847,.99,-.982),(.951,.796,-.922),(.987,.68,-.676),(.923,.891,-.645)])
 line(D,[(.891,.847,.772),(.974,.762,.761),(.984,.547,.616),(.994,.412,.483)],.005)
 line(C,[(.855,.83,.704),(1.03,.927,.59)],.025);oval(C,(s*1.038,.934,.594),(.105,.049,.132))
 oval(G,(s*1.037,.938,.496),(.084,.036,.032))
 for i in range(3):
  z=1.02+i*.079
  line(D,[(.901,.886,z),(.971,.88,z+.011),(1.018,.852,z+.021)],.021)
  line(B,[(.917,.905,z),(.981,.894,z+.012),(1.012,.871,z+.021)],.005)
 # shoulder creases
 line(D,[(.395,.594,2.207),(.584,.699,1.823),(.67,.804,1.342),(.749,.836,.887)],.004)
 line('HoodKit',[(.236,.706,1.69),(.3,.783,1.299),(.352,.826,.99)],.032)
 # front intake bridge and bent LED blades
 side(C,[(.267,.158,2.275),(.253,.525,2.263),(.896,.534,2.115),(.965,.408,2.07),(.985,.142,2.099)])
 side(D,[(.3,.226,2.282),(.304,.465,2.277),(.832,.475,2.172),(.944,.234,2.142)])
 for j in range(9):
  y=.236+j*.026
  line(C,[(.33,y,2.285),(.592,y,2.24),(.907-j*.009,y,2.163)],.004)
 side(B,[(.25,.138,2.327),(.273,.23,2.307),(.795,.219,2.198),(.913,.416,2.147),(.997,.164,2.156),(.937,.126,2.195)])
 line(C,[(.269,.491,2.288),(.588,.49,2.242),(.837,.492,2.18),(.927,.394,2.163),(.982,.199,2.153)],.021)
 line(D,[(.52,.579,2.19),(.691,.61,2.117),(.814,.642,2.016),(.89,.739,1.847)],.035)
 line(L,[(.502,.568,2.238),(.59,.573,2.211),(.758,.602,2.123),(.861,.676,2.02),(.942,.802,1.806)],.019)
 for i in range(4):oval(L,(s*(.563+i*.06),.62+i*.011,2.206-i*.037),(.019,.008,.016),10,6)
 line(C,[(0,.121,2.359),(.35,.117,2.329),(.878,.109,2.227),(.99,.119,2.141),(.996,.135,1.85)],.021)
 line('LipKit',[(0,.098,2.39),(.4,.094,2.356),(.977,.091,2.23),(1.04,.13,1.91)],.02)
 # Rear channel, 22 individually modeled light blades per side and split diffuser.
 side(D,[(0,.817,-2.271),(.87,.824,-2.2),(.981,.688,-2.147),(.98,.163,-2.148),(0,.138,-2.276)])
 line(C,[(0,.805,-2.296),(.405,.81,-2.29),(.867,.826,-2.212),(.969,.703,-2.173)],.026)
 for i in range(11):
  x=.357+i*.055
  for j in range(2):
   y=.643+.006*i+j*.048+(.012 if i%2 else 0)
   oval(R,(s*x,y,-2.309+.109*x*x),(.021+i*.0019,.011,.022),10,5)
 for i in range(9):
  y=.563+i*.022
  line(C,[(0,y,-2.28),(.47,y,-2.264),(.9,y,-2.204)],.004)
 side(B,[(.373,.491,-2.299),(.635,.476,-2.281),(.887,.417,-2.231),(.979,.532,-2.179),(.933,.334,-2.212),(.818,.332,-2.263)])
 side(C,[(.395,.511,-2.301),(.571,.586,-2.286),(.883,.627,-2.221),(.76,.524,-2.265)])
 line(C,[(0,.467,-2.311),(.265,.468,-2.313),(.521,.577,-2.301),(.878,.627,-2.235)],.022)
 line(C,[(.253,.142,-2.299),(.292,.404,-2.31),(.389,.47,-2.295),(.821,.333,-2.266),(.943,.139,-2.204)],.026)
 for x in [.3,.595,.777]:
  block(C,s*x,.238,-2.133,.022,.235,.33)
  block('DiffuserKit',s*x,.159,-2.263,.043,.121,.16)
 block('ReverseLamp',s*.737,.267,-2.222,.137,.017,.022)
 for x in [.062,.186]:
  block(S,s*x,.338,-2.275,.122,.113,.085,.018)
  block(D,s*x,.338,-2.319,.105,.097,.018,.014)
  block('PipeKit',s*x,.338,-2.322,.124,.117,.02,.008)
  block(D,s*x,.338,-2.334,.093,.085,.008,.003)
 for m in ['StockWing','WingKit']:
  y=1.123 if m=='StockWing' else 1.26
  tube(m,[(s*.429,.81,-1.964),(s*.493,y,-2.092)],.038)
  grid(m,[[(s*t*.942,y-.038*t*t+.027*sin(pi*a)+.032*a,-1.962-a*.302+.08*t*t) for a in steps(9)] for t in steps(25)])
  line(m,[(.32,y,-2.236),(.808,y-.05,-2.152),(.932,y-.027,-2.124),(.942,y,-2.014)],.015)
  line(m,[(0,y+.032,-2.264),(.52,y+.019,-2.24),(.935,y-.007,-2.184)],.015)
 block(C,s*.299,.945,-1.585,.487,.066,.731,.028)
 for i in range(7):block('Ceramic',s*.268,.992,-1.79+.076*i,.294,.029,.044)
 oval('Cabin',(s*.39,.686,-.368),(.237,.423,.14))
 for a in [-1,1]:oval(B,(s*.39+a*.169,.713,-.322),(.048,.337,.108),12,8)
 block('Cabin',s*.396,.46,-.039,.453,.179,.62,.055)
# Roof, front glass, rear buttresses
def canopy(m,keys):
 grid(m,[[(w*t,y-.057*t*t,z-.112*t*t) for t in [2*a-1 for a in steps(42)]] for z,y,w in curve(keys,12)])
canopy(G,[(1.093,.808,.859),(.841,.956,.796),(.46,1.131,.708),(.19,1.222,.644)])
canopy(P,[(.207,1.221,.666),(-.13,1.25,.674),(-.49,1.234,.685),(-.83,1.18,.739),(-1.12,1.081,.806),(-1.52,.944,.818)])
canopy(G,[(-.658,1.22,.525),(-1.02,1.147,.553),(-1.39,.991,.573)])
for s in [-1,1]:
 grid(P,[[(s*(w+t*(.962-w)),y*(1-t)+h*t+.035*sin(pi*t),z) for t in steps(12)] for z,y,w,h in curve([(-.81,1.128,.74,.884),(-1.12,1.067,.662,.926),(-1.48,.978,.596,.977),(-1.981,.888,.528,.914)],9)])
 tube(P,curve([(s*.856,.83,.93),(s*.738,1.06,.55),(s*.644,1.18,.12),(s*.67,1.171,-.42)]),.033)
oval(C,(0,1.24,-.476),(.199,.075,.461))
oval(D,(0,1.264,-.116),(.151,.042,.067))
tube(C,curve([(0,1.272,-.398),(0,1.212,-1.037),(0,1.1,-1.629),(0,1.133,-2.063)]),.024)
tube(B,curve([(0,.611,2.306),(0,.684,1.66),(0,.774,1.21),(0,.82,1.05)]),.006)
block(D,0,.137,0,1.72,.084,4.34)
block(C,0,.236,-2.18,1.81,.184,.17)
block(D,0,.377,2.068,1.666,.29,.245)
# Extruded horseshoe with grille lattice and oval medallion
horseshoe=[(-.237,.174,2.332),(-.266,.343,2.34)]+[(.266*cos(a*pi),.375+.253*sin(a*pi),2.34-.033*sin(a*pi)) for a in reversed(steps(48))]+[(.266,.343,2.34),(.237,.174,2.332)]
panel(D,[(x,y,z-.013) for x,y,z in horseshoe])
tube(C,horseshoe,.021,10);tube(B,[horseshoe[0],horseshoe[-1]],.013)
for i in range(17):
 y=.201+i*.024;w=min(.239,sqrt(max(0,.238**2-max(0,y-.372)**2)))
 tube('Ceramic',[(-w,y,2.334-.043*max(0,y-.38)),(w,y,2.334-.043*max(0,y-.38))],.002,4)
for i in range(-8,9):
 x=i*.027
 tube(C,[(x,.198,2.335),(x,.373+sqrt(.233**2-x*x),2.329)],.003,4)
oval(S,(0,.521,2.342),(.063,.034,.012));oval('Ruby',(0,.521,2.35),(.058,.028,.009))
for s in [1,-1]:
 for z in wheels:
  parent=assembly('Wheel_'+('F' if z>0 else 'R')+('L' if s>0 else 'R'),(s*.92,.38,z))
  def ring(m,x,r,b,d):
   grid(m,[[(s*(x+b*cos(2*pi*u)),(r+d*sin(2*pi*u))*cos(2*pi*t),(r+d*sin(2*pi*u))*sin(2*pi*t)) for t in steps(64)] for u in steps(10)])
  grid('Rubber',[[(s*x,r*cos(2*pi*u),r*sin(2*pi*u)) for u in steps(80)] for x,r in [(-.146,.265),(-.144,.344),(-.124,.376),(-.108,.38),(.083,.38),(.119,.368),(.133,.338),(.134,.27),(-.146,.265)]])
  ring(B,.134,.322,.004,.009);ring('SideRing',.136,.336,.004,.005)
  ring('Forged',.116,.279,.019,.012);ring(S,.135,.281,.003,.003)
  oval('Ceramic',(s*.081,0,0),(.015,.229,.229),40,10)
  oval('Forged',(s*.12,0,0),(.029,.068,.068),24,8)
  ring(B,.148,.034,.003,.003)
  for j in range(5):
   a=j*pi*.4
   def pt(r,t,x):return (s*x,r*cos(a+t),r*sin(a+t))
   oval(S,pt(.051,0,.142),(.01,.009,.009),8,4)
   for k in [-1,1]:
    tube('StockSpoke',[pt(.046,k*.29,.126),pt(.146,k*.19,.115),pt(.274,k*.378,.126)],.012,6)
    tube('WheelKit',[pt(.04,0,.118),pt(.27,k*.12+.23,.132)],.017)
   for j1 in range(6):oval(D,pt(.201,j1*.21,.095),(.003,.005,.005),6,4)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/source/Divo.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'assets/models/Divo.glb'),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False)

