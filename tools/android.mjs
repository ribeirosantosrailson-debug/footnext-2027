import {readFileSync,writeFileSync,rmSync, readdirSync, mkdirSync} from 'node:fs'
const {version}=JSON.parse(readFileSync('package.json'))
const gradle='android/app/build.gradle'
const code=version.split('.').reduce((n,k)=>n*1000+Number(k),0)
writeFileSync(gradle,readFileSync(gradle,'utf8').replace(/versionCode \d+/,'versionCode '+code)
  .replace(/versionName ["'][^"']+["']/,'versionName "'+version+'"'))
const path='android/app/src/main/res/'
for(const dir of readdirSync(path).filter(n=>n.startsWith('mipmap-'))){
  for(const f of readdirSync(path+dir)) if(f.startsWith('ic_launcher')) rmSync(path+dir+'/'+f)
}
mkdirSync(path+'mipmap',{recursive:true})
const icon=`<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><path android:fillColor="#080f17" android:pathData="M0,0H108V108H0Z"/><path android:fillColor="#67ffb6" android:pathData="M34,32L84,32L76,43L29,43ZM28,49L67,49L59,60L42,60L35,77L21,77Z"/><path android:fillColor="#ffffff" android:pathData="M67,59L78,59L70,77L59,77Z"/></vector>`
for(const file of ['ic_launcher','ic_launcher_round']) writeFileSync(path+'mipmap/'+file+'.xml',icon)
for(const dir of readdirSync(path).filter(n=>n.startsWith('drawable'))){
  for(const f of readdirSync(path+dir))if(f==='splash.png')rmSync(path+dir+'/'+f)
}
writeFileSync(path+'drawable/splash.xml','<layer-list xmlns:android="http://schemas.android.com/apk/res/android"><item android:drawable="@mipmap/ic_launcher"/></layer-list>')
