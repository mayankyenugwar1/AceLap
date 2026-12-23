import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'

// Ground-plane reflection for the flat night circuit. Reproject with the stored
// texture matrix on skipped updates and break up highlights with the road grain.
export function wetLane(scene:T.Scene,geo:T.BufferGeometry,road:T.MeshStandardMaterial,quality:number){
 if(quality<2)return
 const width=quality===3?896:512
 const r=new Reflector(geo.clone().rotateX(Math.PI/2),{textureWidth:width,textureHeight:width*.5625,multisample:0,clipBias:.001})
 r.rotation.x=-Math.PI/2;r.position.y=.006
 const m=r.material as T.ShaderMaterial
 m.side=T.DoubleSide;m.transparent=true;m.depthWrite=false
 r.userData.water=m.uniforms.water={value:0}
 m.uniforms.grain={value:road.normalMap}
 m.uniforms.wet={value:road.roughnessMap}
 m.vertexShader='varying vec2 lane;\n'+m.vertexShader.replace('vUv =','lane=uv*4.; vUv =')
 m.fragmentShader='varying vec2 lane; uniform float water; uniform sampler2D grain; uniform sampler2D wet;\n'+m.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 float rough=texture2D(wet,lane).g;
 vec2 grit=texture2D(grain,lane).rg-.5;
 vec2 coord=vUv.xy/vUv.w+grit*vec2(.012,.056);
 vec2 blur=vec2(.0019,.003+.015*rough);
 vec4 base=(texture2D(tDiffuse,coord)*2.+texture2D(tDiffuse,coord+blur)+texture2D(tDiffuse,coord-blur))*.25;`)
 .replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4(base.rgb*1.12,water*(.028+.30*(1.-smoothstep(.12,.3+.64*water,rough))))')
 let frame=0
 const render=r.onBeforeRender.bind(r)
 r.onBeforeRender=(...args)=>{if(frame++%(quality===3?2:4)===0){
 const reflection=(r as unknown as {getReflectionCamera:(camera:T.Camera)=>T.Camera}).getReflectionCamera(args[2])
 reflection.layers.set(1)
 render(...args)
 }}
 r.userData.release=()=>r.getRenderTarget().dispose()
 r.name='puddles';scene.add(r)
}