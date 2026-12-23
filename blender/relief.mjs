import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../assets/textures/',import.meta.url)))
const side=512,w=side*4,h=side*2,data=Buffer.alloc(w*h)
let seed=8291
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
const fields=[4,8,16,32,64,128,256].map(n=>Array.from({length:n*n},()=>rnd()-.5))
function field(i,x,y){
 const n=4<<i,u=x*n/side,v=y*n/side,a=Math.floor(u),b=Math.floor(v),t=u-a,s=v-b
 const f=(j,k)=>fields[i][(j&(n-1))+n*(k&(n-1))]
 return (f(a,b)*(1-t)+f(a+1,b)*t)*(1-s)+(f(a,b+1)*(1-t)+f(a+1,b+1)*t)*s
}
const {sin,cos,abs,min,max,PI}=Math
for(let j=0;j<h;j++){
 const line=rnd()*31
 for(let i=0;i<w;i++){
 const x=i%side,y=j%side,u=x*PI/256,v=y*PI/256,g=rnd()-.5
 const f=field(0,x,y)*42+field(1,x,y)*31+field(2,x,y)*18+field(3,x,y)*13
 const d=field(5,x,y),e=field(6,x,y)
 let a=128
 switch((i>>9)+4*(j>>9)){
 case 0:{
  const p=x+y,q=x-y+512,k=((p>>4)+(q>>4))%4<2?p:q
  a=94+65*sin(PI*(k%16)/16)+13*cos(PI*k)+8*g;break}
 case 1:a=134+f*.37+31*d+14*e+10*g-42*max(0,1-abs(d+.32)*20);break
 case 2:a=112+e*22+g*24+6*cos(u*58)+f*.2;break
 case 3:a=112+line+g*13+field(6,x*.25,y)*24;break
 case 4:a=119+f*.45+42*d+e*70+63*g-(g<-.44?35:0);break
 case 5:a=154+f*.86+13*d+29*e+26*g-(e<-.39?56:0);break
 case 6:{
  const b=y>>5,z=(x+48*(b%2))%128
  const seam=min(z,128-z,y%32,32-y%32)+1.4*d
  a=78+min(1,seam/3)*(63+16*sin(b*7+(x>>7)*9))+f*.54+g*22+e*25;break}
 case 7:a=126+f*1.27+d*28+e*24+g*19+17*sin(6*v+3*sin(u*2)+f*.042)-27*max(0,1-abs(sin(7*u+2*cos(v)+f*.035))*8);break
 }
 data[j*w+i]=Math.min(255,Math.max(0,a))
 }}
writeFileSync('relief.pgm',Buffer.concat([Buffer.from('P5\\n2048 1024\\n255\\n'.replaceAll('\\n','\n')),data]))
import {png} from './png.mjs'
png('height8.png',w,h,(x,y)=>Array(3).fill(data[y*w+x]))