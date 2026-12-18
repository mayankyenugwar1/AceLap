import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
const html=read('dist/index.html')
 .replace(/<script type="module" crossorigin src="(.+?)"><\/script>/,(_,file)=>'<script type="module">'+read('dist/'+file).replaceAll('</script','<\\/script')+'</script>')
 .replace(/<link rel="stylesheet" crossorigin href="(.+?)">/,(_,file)=>'<style>'+read('dist/'+file)+'</style>')
fs.writeFileSync('AceLap.html',html+'\n<!--\n'+read('node_modules/three/LICENSE')+'\n-->')

