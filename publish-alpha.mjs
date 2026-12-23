// Run from the existing AceLap checkout. Default mode is read-only.
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,lstatSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {join,delimiter} from 'node:path'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
// A terminal opened before Git for Windows was installed has an old PATH.
// Keep the fallback local to this process and its build/check subprocesses.
if(process.platform==='win32'){
 const dirs=[process.env.ProgramW6432,process.env.ProgramFiles,process.env['ProgramFiles(x86)'],
   process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA,'Programs')]
 const bin=dirs.filter(Boolean).map(dir=>join(dir,'Git','cmd')).find(dir=>existsSync(join(dir,'git.exe')))
 if(bin)process.env.PATH=bin+delimiter+(process.env.PATH||'')
}
const probe=spawnSync('git',['--version'],{encoding:'utf8'})
if(probe.status!==0){
 console.error('Git could not start ('+(probe.error?.code||probe.status)+'). No files were staged or pushed.')
 console.error('Install Git for Windows in PowerShell with: winget install --id Git.Git --exact --source winget')
 console.error('After installation run: node .\\publish-alpha.mjs --publish')
 process.exit(1)
}
console.log(probe.stdout.trim())
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024}).trim()
const origin='https://github.com/mayankyenugwar1/AceLap.git'
const base='3047cf955bded34fd0655555570c4770926c75d8'
const files=['.gitignore','README.md','SECURITY.md','CONTRIBUTING.md','ROADMAP.md','CHANGELOG.md','ASSET_CREDITS.md','logo.svg','BridgeOpt-grid.jpg','LakeOpt-drive.jpg','CanyonOpt-drive.jpg','Launch-AceLap.bat','windows-launch.mjs','serve.mjs','offline.js','package.json','package-lock.json','vite.config.ts','netlify.toml','finish-check.mjs','weather-test.mjs','release-check.mjs','deploy-smoke.cjs','publish-alpha.mjs','fleet-check.cjs']
const safe=/^(src\/[\w-]+\.(?:css|ts)|assets\/(?:textures|audio|models|licenses|hdri|environment)\/[\w.-]+\.(?:glb|wav|svg|png|jpg|md|txt|mtz|bmp|pgm)|blender\/(?:scripts\/[\w-]+\.py|source\/[\w-]+\.blend|[\w-]+\.(?:mjs|py)))$/
const list=git('ls-files','-z','--cached','--others','--exclude-standard','--','src','assets','blender').split('\0').filter(f=>safe.test(f))
files.push(...list)
const sensitive=/(?:-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|(?:password|api[_-]?key|token|secret)\s*[:=]\s*['"][^'"]{12,}['"]|https?:\/\/[^/\s]+:[^/\s]+@)/i
for(const f of files){
 assert(existsSync(f)&&lstatSync(f).isFile(),f)
 assert(lstatSync(f).size<95*1024*1024,f)
 if(/\.(ts|js|cjs|mjs|py|toml|json|md|svg|bat|css)$/i.test(f))assert(!sensitive.test(readFileSync(f,'utf8')),f)
}
for(const id of git('rev-list',base).split('\n')){
 const matches=spawnSync('git',['grep','-IlE','gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,}|BEGIN .*PRIVATE KEY|AKIA[0-9A-Z]{16}',id])
 assert.equal(matches.status,1,'Review Git history before publishing '+id)
}
assert.equal(git('branch','--show-current'),'main')
assert.equal(git('diff','--cached','--name-only'),'','Review existing staged changes first')
assert.equal(git('status','--porcelain','--','index.html','tsconfig.json'),'')
assert.equal(git('ls-files','-z','--others','--exclude-standard','src','assets/models','assets/audio','assets/textures').split('\0').filter(f=>f&&!files.includes(f)).length,0,'Review unlisted assets')
console.log('Checked release inputs:',files.length,'and previous commits:',git('rev-list','--count',base))
if(!process.argv.includes('--publish')&&!process.argv.includes('--verify'))process.exit(0)
const run=(command,args)=>execFileSync(command,args,{stdio:'inherit'})
if(git('remote').split(/\s+/).includes('origin')){
 assert.equal(git('remote','get-url','origin'),origin)
 assert.equal(git('remote','get-url','--push','--all','origin'),origin)
}else {
 assert(!process.argv.includes('--verify'),'No origin configured')
 git('remote','add','origin',origin)
}
const head=git('rev-parse','HEAD')
const bootstrap='ed04db6e24c924a22cfc48c3161035d71c769fc6'
const subject='Fix README-only Netlify deploy by publishing the Vite game and assets'
const identity=['-c','user.name=AceLap Local Recovery','-c','user.email=acelap@localhost']
const verify=process.argv.includes('--verify')
run('git',['fetch','--no-tags','origin','refs/heads/main'])
const upstream=git('rev-parse','FETCH_HEAD')
if(upstream!==head){
 assert.equal(upstream,bootstrap,'GitHub main changed since inspection. Review changes before publishing.')
 assert.equal(git('ls-tree','-r','--name-only',bootstrap),'README.md')
 const normalize=s=>s.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
 assert.equal(normalize(git('show',bootstrap+':README.md')),normalize(readFileSync('README.md','utf8')),'Review differing GitHub README first')
}
if(head===base){
 assert(!verify,'Release has not been committed')
 assert.equal(upstream,bootstrap)
 run(process.execPath,['node_modules/typescript/bin/tsc','--noEmit'])
 run(process.execPath,['node_modules/vite/bin/vite.js','build'])
 run(process.execPath,['release-check.mjs'])
 git('add','--',...files)
 git(...identity,'commit','-m',subject)
}else{
 const release=git('rev-parse','HEAD^')===base?head:git('rev-parse','HEAD^1')
 assert.equal(git('rev-parse',release+'^'),base)
 assert.equal(git('log','-1','--format=%s',release),subject)
 if(head!==release)assert.equal(git('rev-parse','HEAD^2'),bootstrap)
}
assert.equal(git('diff','--name-only','HEAD','--',...files),'','Release files changed since commit')
if(!verify && git('rev-parse','HEAD^')===base){
 // Only the inspected, equivalent README is present on the independent remote branch.
 git(...identity,'merge','--allow-unrelated-histories','-s','ours','-m','Join the GitHub README history with the complete AceLap build',bootstrap)
}
git('merge-base','--is-ancestor',bootstrap,'HEAD')
const id=git('rev-parse','HEAD')
if(!process.argv.includes('--verify'))run('git',['push','--set-upstream','origin','main'])
const remote=git('ls-remote','origin','refs/heads/main').split(/\s+/)[0]
assert.equal(remote,id,'GitHub main differs from local HEAD')
run('git',['fetch','--no-tags','origin','refs/heads/main'])
assert.equal(git('rev-parse','FETCH_HEAD'),remote)
const uploaded=new Set(git('ls-tree','-r','--name-only','-z','FETCH_HEAD').split('\0').filter(Boolean))
for(const f of [...files,'index.html','tsconfig.json'])assert(uploaded.has(f),'Missing from GitHub: '+f)
assert.equal(git('diff','--name-only','FETCH_HEAD','--',...files),'','Local release files differ from GitHub')
console.log('Verified',uploaded.size,'files on GitHub including all release inputs')
console.log('Verified GitHub main:',remote)
