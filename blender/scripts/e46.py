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
for name,color in {P:'90959f',C:'1e2b39',D:'080b10',B:'00bfff',G:'163344',S:'a6adba',L:'e6faff',R:'f3051c','ReverseLamp':'d7dde5','StockWing':'10202f','Rubber':'17181b','Forged':'242832','StockSpoke':'9099a5','Cabin':'192336','Ceramic':'59606a','LipKit':'17212b','WingKit':'213142','PipeKit':'aaaaaa','WheelKit':'636372','SideRing':'353535','SillKit':'111111','ArchKit':'222222','HoodKit':'121212','DiffuserKit':'121212','Ruby':'c11121','White':'ffffff','Navy':'113e89'}.items():
 m=bpy.data.materials.new(name);m.use_nodes=True;m.use_backface_culling=False
 sh=m.node_tree.nodes.get('Principled BSDF')
 rgb=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 sh.inputs['Base Color'].default_value=rgb
 sh.inputs['Metallic'].default_value=.83 if name in [S,'Forged','StockSpoke','Ceramic'] else .58 if name in [P,'Navy'] else .06
 sh.inputs['Roughness'].default_value=.87 if name=='Rubber' else .108 if name==G else .24 if name!=D else .68
 if name in [P,B,G,'Navy']:sh.inputs['Coat Weight'].default_value=.88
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
# Independent E46 shell. Local axes x across, y up, +z front.
wheels=[1.372,-1.394]
blue='Navy'
def skin(rows,top=False):
 o=grid(P,rows)
 uv=o.data.uv_layers.new(name='Film')
 for l in o.data.loops:
  x,mz,y=o.data.vertices[l.vertex_index].co
  uv.data[l.index].uv=((2.4-mz)/4.8,.5-abs(x)/2.4 if top else .5+(y+.05)/3.2)
 return o
def arch(z):return min(abs(z-w) for w in wheels)
def width(z):return .923+.051*exp(-((z+1.72)/.51)**2)+.138*exp(-(arch(z)/.459)**4)-.05*max(0,abs(z)-2)**2*10
def shoulder(z):return .946-.036*z-.125*max(0,z-1.28)**2-.058*max(0,-z-1.62)
def hood(z,t):
 return shoulder(z)+.023*(1-t*t)+.047*exp(-((t-.81)/.17)**2)*exp(-(arch(z)/.58)**2)-.051*t**14+.033*exp(-(t/.367)**6)*max(0,min(1,(z-.81)*5,(2.14-z)*2))
def base(z):
 d=arch(z)
 return .38+sqrt(max(0,.405**2-d*d)) if d<.405 else .112
def sx(z,y):
 return width(z)+.011*sin(pi*y)-.098*max(0,(y-.763)/.25)**2-.028*max(0,.473-y)
def sidepoint(z,y):return (s*sx(z,y),y,z)
zs=sorted(set([-2.22+4.41*i/190 for i in range(191)]+[z+.405*cos(pi*t) for z in wheels for t in steps(48)]+[z+d for z in wheels for d in [-.406,.406]]))
# Smooth rolled shoulders meeting the hood and quarter panels
for s in [-1,1]:
 def line(m,pts,r=.006):tube(m,curve([(s*x,y,z) for x,y,z in pts]),r)
 def face(m,pts):panel(m,[(s*x,y,z) for x,y,z in pts])
 def top(z,t):return (s*t*sx(z,hood(z,1)),hood(z,t),z)
 skin([[top(z,t) for t in steps(36)] for z in zs],True)
 skin([[sidepoint(z,base(z)+(hood(z,1)-base(z))*t) for t in steps(18)] for z in zs])
 for z in wheels:
  arc=[(z+.405,.115)]+[(z+.405*cos(t*pi),.38+.405*sin(t*pi)) for t in steps(48)]+[(z-.405,.115)]
  edge=[sidepoint(q,h) for q,h in arc]
  grid(D,[edge,[(s*.721,y,q) for x,y,q in edge]])
  tube(blue,edge,.013);tube('ArchKit',edge,.03)
  panel(D,[(s*.715,y,q) for x,y,q in edge])
 for a,b in [(-2.22,-1.8),(-.98,.96),(1.8,2.19)]:
  skin([[(s*(sx(z,y)+x),y,z) for x,y in [(0,.565),(.016,.559),(.017,.532),(.003,.524)]] for z in [a+t*(b-a) for t in steps(36)]])
 skin([[(s*(sx(z,y)+x),y,z) for x,y in [(0,.254),(.012,.228),(.029,.148),(.025,.112)]] for z in [-.98+t*1.94 for t in steps(48)]])
 block('SillKit',s*.995,.115,0,.095,.048,1.89)
 for strip in [[(-.508,.935),(-.491,.53),(-.41,.294),(-.345,.257),(.8,.256),(.835,.321),(.849,.821),(.794,.875)],[(.838,.28),(-.897,.28)]]:
  tube(D,curve([(s*(sx(z,y)+.005),y,z) for z,y in strip]),.0035)
 block(S,s*.94,.818,-.346,.027,.034,.165,.012)
 oval(D,(s*.94,.815,-.357),(.013,.034,.086))
 block(D,s*.963,.69,.971,.037,.066,.241,.019)
 for i in range(3):block(S,s*.985,.666+i*.023,.97,.019,.007,.239,0)
 # Twin recessed rear outlets, with a separate optional polished rim
 x=s*.641
 for material,r,z in [(D,.064,-2.312),(S,.061,-2.332),('PipeKit',.064,-2.347)]:
  tube(material,[(x+r*cos(t*2*pi),.139+r*sin(t*2*pi),z) for t in steps(40)],.007,8)
 grid('Ceramic',[[(x+.057*cos(t*2*pi),.139+.057*sin(t*2*pi),z) for t in steps(40)] for z in [-2.274,-2.338]])
 oval(D,(x,.139,-2.305),(.057,.057,.004))
 for dx in [.21,.42,.79]:
  panel(C,[(s*dx,.09,-1.97),(s*dx,.17,-2.288),(s*dx,.075,-2.302),(s*dx,.05,-2.14)])
 rail=[(.842,.888,.846),(.741,1.185,.342),(.672,1.312,.032),(.681,1.317,-.72),(.716,1.25,-.989),(.842,.985,-1.563)]
 line(P,rail,.036)
 line(D,[(.841,.895,.791),(.732,1.173,.323),(.682,1.283,.029),(.692,1.284,-.711),(.734,1.218,-.942),(.799,1.087,-1.243),(.831,1.04,-1.279),(.841,.965,-1.205)],.018)
 upper=curve(rail[:5]+[(.823,1.055,-1.287),(.844,.958,-1.209)])
 grid(G,[[(s*x,y,z) for x,y,z in upper],[(s*.842,.921-z*.035,z) for x,y,z in upper]])
 line(D,[(.844,.891,.843),(.844,.941,-.512),(.844,.964,-1.22)],.012)
 for a in [0,.048]:line(D,[(.683,1.301,-.487-a),(.843,.927,-.487-a)],.025)
 face(P,[(.689,1.316,-.722),(.734,1.215,-.942),(.82,1.047,-1.28),(.842,.96,-1.2),(.842,.951,-1.666),(.774,1.081,-1.438)])
 line(D,[(.853,.889,.709),(1,.97,.656)],.026)
 oval(P,(s*1.018,.996,.66),(.108,.056,.084));oval('Ceramic',(s*1.018,.996,.603),(.091,.042,.027))
 for z in [1.05,1.14,1.23,1.32,1.41,1.5]:
  x=.482
  y=hood(z,x/width(z))
  block(D,s*x,y+.005,z,.266,.017,.057,.007)
  block('Ceramic',s*x,y+.013,z-.022,.267,.01,.012,.003)
 block('HoodKit',s*.316,.946,1.195,.058,.026,.46)
 tube(D,[(s*.706,hood(z,.706/sx(z,hood(z,1)))+.004,z) for z in zs if z>.855],.004)
 # Laminated front lamp housings with twin round projectors
 def fascia(m,pts,z):face(m,[(x,y,z-.067*x*x) for x,y in pts])
 fascia(D,[(.327,.556),(.38,.716),(.77,.731),(.878,.691),(.904,.571),(.867,.545),(.609,.543),(.558,.563),(.495,.541)],2.286)
 for x in [.473,.661]:
  z=2.291-.067*x*x
  oval('Ceramic',(s*x,.637,z),(.089,.077,.018))
  oval(D,(s*x,.637,z+.01),(.074,.07,.015))
  oval(L,(s*x,.637,z+.019),(.043,.043,.014))
  tube(S,[(s*(x+.068*cos(t*2*pi)),.637+.062*sin(t*2*pi),z+.022) for t in steps(36)],.004)
 for i in range(7):block(S,s*(.77+i*.016),.625,2.254-.003*i,.009,.101-i*.005,.013,0)
 # Individual kidney recesses, bright trim and vertical blades
 kidney=curve([(.023,.704,2.33),(.274,.707,2.312),(.307,.68,2.309),(.263,.55,2.316),(.195,.534,2.32),(.055,.535,2.33),(.022,.56,2.331),(.023,.704,2.33)])
 face(D,kidney);tube(S,[(s*x,y,z) for x,y,z in kidney],.011)
 for i in range(10):block('Forged',s*(.045+.025*i),.622,2.337-.0018*i,.009,.147 if i<9 else .111,.013,.003)
 fascia(D,[(.483,.181),(.511,.328),(.769,.326),(.809,.216),(.757,.17)],2.327)
 for i in range(12):block('Ceramic',s*(.522+i*.02),.246,2.317-.003*i,.004,.126,.006,0)
 # Stepped red lamps and inset reverse lenses
 def tail(m,ps,d=0):face(m,[(x,y,-2.285+.044*x*x-d) for x,y in ps])
 tail(R,[(.449,.639),(.493,.747),(.654,.752),(.869,.79),(.914,.626),(.48,.624)])
 tail('ReverseLamp',[(.49,.72),(.517,.775),(.657,.777),(.723,.867),(.843,.854),(.877,.776),(.674,.762),(.654,.721)],.009)
 line(D,[(.718,.91,-2.252),(.646,.764,-2.264),(.581,.612,-2.268),(.511,.599,-2.269)],.005)
 for i in range(4):line('Ruby',[(.47,.64+i*.021,-2.267),(.672,.645+i*.021,-2.25),(.893,.646+i*.021,-2.235)],.003)
 block(D,s*.72,.273,-2.302,.386,.094,.025,.022)
 for i in range(4):block('Ceramic',s*.721,.244+i*.018,-2.318,.364,.005,.004,0)
 block(C,s*.52,.137,-2.171,.028,.141,.331)
 block('DiffuserKit',s*.43,.128,-2.192,.026,.157,.352)
 for m,h in [('StockWing',1.376),('WingKit',1.428)]:
  block(m,s*.231,.989,-2.034,.081,.026,.287)
  for z in [-2.11,-1.973]:oval(S,(s*.231,1.006,z),(.011,.008,.011),8,4)
  face(m,[(.231,.983,-2.09),(.231,.987,-1.905),(.231,h,-2.084),(.231,h,-2.207)])
  block(m,s*.982,h-.013,-2.119,.021,.156,.353,.01)
  grid(m,[[(s*t*.983,h+.016*t*t+.033*sin(a*pi)-.057*a,-2.276+.322*a+.039*t*t) for a in steps(10)] for t in steps(22)])
 # White cage, bucket bolsters and cockpit
 for a,b in [((.732,.389,.707),(.654,1.248,-.036)),((.654,1.248,-.036),(.642,1.248,-.621)),((.642,1.248,-.621),(.737,.214,-.632)),((.642,1.248,-.621),(-.728,.44,-1.24)),((.752,.31,.661),(.752,.871,-.63))]:
  tube('White',[(x*s,y,z) for x,y,z in [a,b]],.024)
 block('Cabin',s*.375,.687,-.349,.381,.727,.142,.06)
 block('Cabin',s*.375,.401,-.079,.416,.157,.606,.05)
 for a in [-1,1]:oval(blue,(s*.375+a*.17,.718,-.291),(.063,.317,.139))
block(C,0,.777,.664,1.62,.219,.441,.055)
block('White',0,.455,.144,.224,.251,.95,.043)
block(D,0,.127,0,1.68,.079,4.38)
# Panoramic surfaces
for m,keys in [(G,[(.91,.894,.845),(.41,1.189,.74),(.089,1.346,.671)]),(P,[(.105,1.344,.692),(-.317,1.379,.693),(-.692,1.36,.704),(-.89,1.307,.731)]),(G,[(-.867,1.313,.729),(-1.209,1.172,.76),(-1.596,.976,.861)])]:
 rows=[[(w*t,y-.04*t*t,z-.06*t*t) for t in [a*2-1 for a in steps(44)]] for z,y,w in curve(keys)]
 if m==P:skin(rows,True)
 else:grid(m,rows)
block(blue,0,.721,2.177,1.804,.061,.133,.027)
block(P,0,.61,2.163,1.835,.281,.105,.046)
block(blue,0,.615,2.195,.765,.271,.106,.036)
block(P,0,.456,2.187,1.942,.139,.285,.049)
block(P,0,.257,2.183,1.954,.275,.215,.037)
block(P,0,.138,2.214,1.979,.117,.279,.024)
block('LipKit',0,.088,2.219,2.01,.036,.298)
block(C,0,.081,2.178,1.972,.018,.308)
panel(D,[(-.437,.376,2.309),(.437,.376,2.309),(.366,.183,2.309),(-.366,.183,2.309)])
for j in range(7):block('Ceramic',0,.197+j*.025,2.315,.73+.019*j,.003,.004,0)
block(blue,0,.731,-2.164,1.814,.487,.139,.041)
# Rounded rear valance with rolled shoulder, rub rail and lower lip.
profile=curve([(.127,.952,2.251),(.16,.981,2.283),(.204,.994,2.288),(.295,.991,2.295),(.398,.998,2.311),(.418,1,2.326),(.496,1,2.321),(.537,.991,2.298),(.554,.97,2.244)],5)
def return_edge(y,w,z,t):
 x=2*t-1
 return (x*w,y+.012*x*x,-z+.012*x*x+.177*x**16)
grid(blue,[[return_edge(y,w,z,t) for t in steps(80)] for y,w,z in profile])
for s in [-1,1]:
 grid(blue,[[(s*w,y+.012,-z+.189),(s*(w-.018),y+.012,-2.011)] for y,w,z in profile])
for y,w,z in [(.407,.993,2.323),(.543,.973,2.294)]:
 tube(D,[return_edge(y,w,z,t) for t in steps(72)],.004)
for s in [-1,1]:
 tube(D,curve([(s*.403,.586,-2.275),(s*.486,.782,-2.267),(s*.526,.96,-2.245),(s*.606,.986,-1.63)]),.004)
tube(D,[((t-.5)*.81,.588,-2.273) for t in steps(20)],.004)
oval(D,(0,1.362,-.673),(.033,.03,.055))
tube(D,[(0,1.375,-.675),(0,1.483,-.764)],.007)
tube(D,[(.827*t,.967-.041*t*t,-1.608-.06*t*t) for t in [2*u-1 for u in steps(48)]],.012)

panel(P,[(-.502,.972,-2.257),(.502,.972,-2.257),(.393,.603,-2.269),(-.393,.603,-2.269)])
block(P,0,.785,-2.285,.748,.038,.065,.017)
block(C,0,.093,-2.093,1.824,.048,.305)
for y,z in [(.863,-2.282),(.751,2.244)]:
 oval(D,(0,y,z),(.048,.048,.012))
 for i in range(4):panel(blue if i%2 else 'White',[(0,y,z+.014*(1 if z>0 else -1))]+[(.039*cos(a),y+.039*sin(a),z+.014*(1 if z>0 else -1)) for a in [(i+t)*pi/2 for t in steps(9)]])
# Return the bumper corners into the fenders and taper the trunk cap
for o in list(body.children):
 if o.type!='MESH':continue
 if o.name.startswith('Paint') and len(o.data.vertices)==8:
  for v in o.data.vertices:
   x,mz,h=v.co
   if -mz>2 and abs(x)>.91:v.co[1]+=.036
   if mz>2 and h>.74:v.co[1]-=.004
# Keep plain paint in a neutral texel of the colour mask
for o in list(body.children):
 if o.type=='MESH' and o.data.materials[0]==mats[P] and not o.data.uv_layers:
  uv=o.data.uv_layers.new()
  for pt in uv.data:pt.uv=(.5,.94)
for s in [1,-1]:
 for z in wheels:
  parent=assembly('Wheel_'+('F' if z>0 else 'R')+('L' if s>0 else 'R'),(s*.92,.38,z))
  def ring(m,x,r,b,d):
   grid(m,[[(s*(x+b*cos(2*pi*u)),(r+d*sin(2*pi*u))*cos(2*pi*t),(r+d*sin(2*pi*u))*sin(2*pi*t)) for t in steps(64)] for u in steps(10)])
  grid('Rubber',[[(s*x,r*cos(2*pi*u),r*sin(2*pi*u)) for u in steps(80)] for x,r in [(-.146,.265),(-.144,.344),(-.124,.376),(-.108,.38),(.083,.38),(.119,.368),(.133,.338),(.134,.27),(-.146,.265)]])
  ring(S,.135,.271,.006,.006);ring('SideRing',.136,.336,.004,.005)
  ring('Forged',.116,.279,.019,.012);ring(S,.135,.281,.003,.003)
  oval('Ceramic',(s*.081,0,0),(.015,.229,.229),40,10)
  oval('Forged',(s*.12,0,0),(.029,.068,.068),24,8)
  ring(B,.148,.034,.003,.003)
  for j in range(10):
   a=j*pi*.2
   def pt(r,t,x):return (s*x,r*cos(a+t),r*sin(a+t))
   oval(S,pt(.051,0,.142),(.01,.009,.009),8,4)
   for k in [-1,1]:
    tube('StockSpoke',[pt(.057,k*.104,.14),pt(.126,k*.074,.121),pt(.274,k*.069,.13)],.011,6)
    tube('WheelKit',[pt(.04,0,.118),pt(.27,k*.12+.23,.132)],.017)
   for j1 in range(3):oval(D,pt(.201,j1*.21,.095),(.003,.005,.005),6,4)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/source/E46.blend'))
bpy.ops.export_scene.gltf(filepath=str(root/'assets/models/E46.glb'),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False)



