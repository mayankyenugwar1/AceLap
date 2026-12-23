import {readFileSync} from 'node:fs'

// Static hosts need only dist. Keep the engine notice with the distributed game.
export default {
 base:'./',
 build:{target:'esnext',assetsInlineLimit:0,chunkSizeWarningLimit:900},
 plugins:[{
  name:'acelap-notices',
  generateBundle(this:{emitFile:(file:{type:'asset',fileName:string,source:string})=>void}){
   this.emitFile({type:'asset',fileName:'THIRD-PARTY.txt',source:readFileSync('node_modules/three/LICENSE','utf8')+'\n'+readFileSync('ASSET_CREDITS.md','utf8')})
  }
 }]
}
