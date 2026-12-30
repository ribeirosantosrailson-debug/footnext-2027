import {readFileSync as read, writeFileSync as write, mkdirSync, copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Script} from 'node:vm'
const {version}=JSON.parse(read('package.json'))
const load=name=>read('src/'+name,'utf8')
const uri=(name,type)=>'data:'+type+';base64,'+read('assets/'+name).toString('base64')
const css=['utilities','studio','match'].map(name=>load(name+'.css')).join('\n')
  .replaceAll(/@font-(\w+)@/g,(_,name)=>uri(name+'.woff','font/woff')).replace('@arena@',uri('arena.webp','image/webp'))
const json=JSON.stringify
const prefix=`(() => {
'use strict'
const VERSION=${json(version)}
const SOUNDS=${json(['theme','stand'].map(n=>uri(n+'.mp3','audio/mpeg')))}
const style=document.createElement('style')
style.textContent=${json(css)}
document.head.append(style)
document.body.innerHTML=${json(load('layout.html'))}
`
const parts='world continental base saves desk season shortcuts storage career engine competitions controls matchday broadcast tournament-ui manager editors tournaments ui init'.split(' ')
const code=prefix+parts.map(n=>'\n// '+n+'\n'+load(n+'.js')).join('\n')+'\nwindow.FootNext.ready(VERSION)\n})()\n'
new Script(code)
const sha256=createHash('sha256').update(code).digest('hex')
const info={app:'com.footnext.manager2027',channel:'stable',api:1,version,sha256,bytes:Buffer.byteLength(code)}
const html=load('shell.html').replace('/*BOOT*/',()=>load('boot.js').replace('__BUNDLED__',json(info)))
mkdirSync('updates',{recursive:true})
mkdirSync('www/updates',{recursive:true})
write('updates/'+version+'.js',code)
write('updates/stable.json',json(info,null,2)+'\n')
write('index.html',html)
write('www/index.html',html)
copyFileSync('updates/'+version+'.js','www/updates/'+version+'.js')
if(process.argv.includes('--portable')){
  write('www/FootNext-'+version+'.html',html.replace('<!--PORTABLE-->',()=>'<script type="text/plain" id="packed">'+code.replace(/<\/script/gi,'<\\/script')+'</script>'))
}
console.log(version,info.bytes,sha256)
