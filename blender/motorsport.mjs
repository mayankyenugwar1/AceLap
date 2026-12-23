import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../assets/textures/',import.meta.url)))
const bin=resolve(process.env.USERPROFILE,'AppData/Local/Programs/GIMP 3/bin/gegl.exe')
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 1024 1024" font-family="Arial" font-weight="900">'
const colors=['ff6951','60d8fe','ffc75c','ce7eff','c7ed50','56dbd5','eb4658','c6b793','ff9137','508aff','f7dc58','15bdf5']
for(let i=0;i<12;i++){
 const x=i%2*512,y=(i>>1)*128,c='#'+colors[i]
 svg+='<g transform="translate('+x+' '+y+')"><path fill="#131b27" d="M8 116L41 12H493L460 116Z"/><path fill="'+c+'" d="M12 111L43 17H175L145 111ZM190 93H455L452 100H188Z"/>'
 svg+='<text x="120" y="93" transform="skewX(-12)" font-size="69" text-anchor="middle" fill="#121621">'+[11,24,38,46,55,62,70,81,12,46,96,16][i]+'</text>'
 svg+='<text x="185" y="76" fill="white" font-style="italic" font-size="40">'+['VECTOR','GHOST','APEX','NIGHT','CORSA','SPRINT','FORGE','SOLACE','V12  SVX','M3  GTR','992  RS','DIVO'][i]+'</text>'
 for(let j=0;j<=i%4;j++)svg+='<path fill="'+c+'" transform="translate('+(-15*j)+' 0)" d="M437 80L454 28H465L448 80Z"/>'
 svg+='</g>'
}
svg+='<g fill="#171a20"><rect x="0" y="768" width="1024" height="256"/></g>'
for(let j=0;j<32;j++){
 const x=j*32
 svg+='<rect x="'+(x+1)+'" y="770" width="30" height="124" rx="9" fill="#8794a3"/><rect x="'+(x+4)+'" y="781" width="24" height="93" rx="9" fill="#fefefe"/><rect x="'+(x+6)+'" y="786" width="5" height="75" fill="#b9c3d4"/>'
 for(let k=0;k<4;k++)svg+='<circle cx="'+(x+16)+'" cy="'+(912+k*32)+'" r="15" fill="#747474"/><circle cx="'+(x+16)+'" cy="'+(912+k*32)+'" r="11" fill="#fff"/>'
}
svg+='</svg>'
writeFileSync('motorsport.svg',svg)
execFileSync(bin,['-o','motorsport-master.png','--','gegl:svg-load','path=motorsport.svg','width=2048','height=2048'],{windowsHide:true})
