import * as T from 'three'

// 0 = running strips, 1 = dipped, 2 = main. No headlight shadows or per-opponent spotlights.
export function beamLevel(mode:number,night:number,rain:number,tunnel:boolean){
 return mode || (tunnel||night>.17||rain>.43?1:0)
}
export function roadBeam(light:T.SpotLight,level:number,origin:T.Vector3,t:T.Vector3){
 const main=level===2
 light.color.setHex(0xfff6e9)
 light.visible=true
 light.distance=main?88:44
 light.angle=main?.305:.49
 light.penumbra=.64
 light.intensity=level?(main?830:315):0
 light.position.copy(origin).addScaledVector(t,2.36).y+=.66
 light.target.position.copy(origin).addScaledVector(t,main?42:19)
}

export function assembly(root:T.Group,reflection:T.Group,id:number){
 if(id===9||id===11)return
 const find=(key:string)=>(root.getObjectByName(key) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>)?.material
 const iris=find('BiLED'),strip=find('Headlamp'),rear=find('StopLamp')
 if(!iris||!strip||!rear)return
 const filament=find('Filament')
 const glow=scatter(root.getObjectByName('Body')!,strip.emissive,id)
 iris.emissive.copy(strip.emissive)
 iris.roughness=.088;iris.metalness=.64
 if(filament)filament.emissive.setHex(0xff2909)
 iris.color.setHex(0x121b24)
 strip.color.setHex(0xb5c1cb)
 rear.color.setHex(0x990610)
 rear.emissive.setHex(0xff0710)
 return (level=0,wet=0,braking=false)=>{
  glow.set(level?(level===2?.5:.36)*(1+wet*.32):.009,braking?.33:level?.2:.055)
  if(filament)filament.emissiveIntensity=braking?5.4:level?2.65:1.53
  iris.emissiveIntensity=[0,3.2,5.1][level]
  strip.emissiveIntensity=level?1.64:1.26
  rear.emissiveIntensity=braking?3.65:level?1.14:.52
  if(reflection.parent)for(const m of reflection.children){
   if(m instanceof T.Mesh){
    m.material.opacity=(braking?.12:level?.041:.012)*(.46+2.55*wet)
    m.scale.y=.42+wet*(braking?1.16:.89)
    m.scale.x=.68+.27*wet
   }
  }
 }
}

// Project the paired cutoff patterns onto the actual road mesh, including changes in grade.
export function beamFootprint(scene:T.Scene){
 const road=scene.getObjectByName('asphalt') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 const m=road.material,previous=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
 const pose={value:new T.Vector4()},mode={value:0}
 m.customProgramCacheKey=()=>key+'-headlight'
 m.onBeforeCompile=(shader,renderer)=>{
  previous(shader,renderer)
  shader.uniforms.lightPose=pose
  shader.uniforms.beamMode=mode
  shader.vertexShader='varying vec2 lampWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   lampWorld=(modelMatrix*vec4(transformed,1.)).xz;
   #include <project_vertex>`)
  shader.fragmentShader='varying vec2 lampWorld;uniform vec4 lightPose;uniform float beamMode;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 ahead=lampWorld-lightPose.xy;
   float longitudinal=dot(ahead,lightPose.zw)-2.1;
   float lateral=abs(dot(ahead,vec2(lightPose.w,-lightPose.z)));
   float high=step(1.5,beamMode);
   float width=.62+max(0.,longitudinal)*mix(.23,.138,high);
   vec2 x=(lateral+vec2(-.69,.69))/width;
   vec2 cones=exp(-x*x*1.45);
   float cutoff=1.-smoothstep(9.+high*16.,30.+high*37.,longitudinal);
   float beam=min(1.,beamMode)*smoothstep(.15,4.,longitudinal)*cutoff*dot(cones,vec2(.64));
   outgoingLight+=beam*(vec3(.058,.059,.06)+diffuseColor.rgb*1.08)*(1.+.21*high);
   #include <opaque_fragment>`)
 }
 return (level:number,pos:T.Vector3,t:T.Vector3)=>{
  pose.value.set(pos.x,pos.z,t.x,t.z)
  mode.value=level
 }
}

// One depth-tested pass per car. Derive emitter locations from the actual light
// guides so wheel travel, body roll and the showroom rotation stay in sync.
function scatter(body:T.Object3D,shade:T.Color,id:number){
 const positions:number[]=[],quad:number[]=[],sizes:number[]=[]
 for(const front of [true,false]){
  const g=(body.getObjectByName(front?'BiLED':'StopLamp') as T.Mesh).geometry
  const p=g.attributes.position
  for(const side of [-1,1]){
   const box=new T.Box3(),v=new T.Vector3()
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    if(side*v.x>0)box.expandByPoint(v)
   }
   const c=box.getCenter(v)
   c.z=front?box.max.z+.045:box.min.z-.047
   const w=box.max.x-box.min.x
   for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
    positions.push(c.x,c.y,c.z);quad.push(u,v)
    sizes.push(front?Math.max(.42,w*1.55):w*.91,front?(id===10?.39:.29):.135)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('corner',new T.Float32BufferAttribute(quad,2))
 geo.setAttribute('radius',new T.Float32BufferAttribute(sizes,2))
 const gain=new T.Vector2()
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{gain:{value:gain},shade:{value:shade}},
  vertexShader:`
   attribute vec2 corner,radius;
   varying vec2 q;
   varying float facing,front;
   void main(){
    q=corner;
    vec4 center=modelViewMatrix*vec4(position,1.);
    front=step(0.,position.z);
    vec3 axis=normalize(mat3(modelViewMatrix)*vec3(0.,0.,sign(position.z)));
    facing=smoothstep(.28,.96,dot(axis,normalize(-center.xyz)));
    center.xy+=corner*radius;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   uniform vec3 shade;
   uniform vec2 gain;
   varying float facing,front;
   varying vec2 q;
   void main(){
    float r=dot(q,q);
    float halo=exp(-5.5*r)+.83*exp(-24.*r)+.33*exp(-4.*q.x*q.x-215.*q.y*q.y);
    float tail=exp(-4.2*q.x*q.x-9.*q.y*q.y);
    vec3 rgb=mix(vec3(1.,.025,.008)*tail*gain.y,shade*halo*gain.x,front);
    gl_FragColor=vec4(rgb*facing,1.);
   }`
 })
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Lens scatter';mesh.renderOrder=4;body.add(mesh)
 return gain
}
