const {test}=require('node:test')
const assert=require('node:assert/strict')
const {webcrypto,createHash}=require('node:crypto')
const {runInNewContext}=require('node:vm')
const {readFileSync}=require('node:fs')
const boot=readFileSync('src/boot.js','utf8')
const manifest=JSON.parse(readFileSync('updates/stable.json'))
const hash=body=>createHash('sha256').update(Buffer.from(body)).digest('hex')
test('manifesto publicado corresponde ao pacote e ao instalador',()=>{
  const bundle=readFileSync('updates/'+manifest.version+'.js')
  assert.equal(bundle.length,manifest.bytes)
  assert.equal(hash(bundle),manifest.sha256)
  assert(readFileSync('index.html','utf8').includes(JSON.stringify(manifest)))
})
test('OTA rejeita corrupção, ativa na reabertura e volta ao último pacote saudável',async()=>{
  const builds=new Map()
  const db={transaction:()=>{
    const tx={objectStore:()=>({
      get:key=>({result:builds.get(key)}),
      put:(value,key)=>{builds.set(key,value)},
      delete:key=>{builds.delete(key)}
    })}
    queueMicrotask(()=>tx.oncomplete())
    return tx
  }}
  let meta,body
  function offer(version){
    body=new TextEncoder().encode(version).buffer
    meta={...manifest,version,bytes:body.byteLength,sha256:hash(body)}
  }
  function launch(){
    return new Promise((ok,reject)=>{
      const window={}
      const ctx={
        window,TextDecoder,AbortController,Blob,Event,crypto:webcrypto,setTimeout(){},clearTimeout(){},
        URL:{createObjectURL:()=> 'blob:mock',revokeObjectURL(){}},
        indexedDB:{open:()=>{const r={result:db};queueMicrotask(()=>r.onsuccess());return r}},
        fetch:async url=>({ok:true,arrayBuffer:async()=>url.endsWith('.json')?new TextEncoder().encode(JSON.stringify(meta)).buffer:body}),
        location:{reload:()=>ok({version:'reload'})},
        document:{
          getElementById(){},createElement:()=>({}),dispatchEvent(){},
          body:{append:async script=>{
            try{
              const version=script.src==='blob:mock'?builds.get('current').meta.version:manifest.version
              if(version!=='901.1.2')window.FootNext.ready(version)
              script.onload()
              ok({version,check:window.FootNext.check})
            }catch(e){reject(e)}
          }}
        }
      }
      runInNewContext(boot.replace('__BUNDLED__',JSON.stringify(manifest)),ctx)
    })
  }
  const first=await launch()
  assert.equal(first.version,manifest.version)
  offer('901.1.1')
  meta.sha256='0'.repeat(64)
  await assert.rejects(first.check(),/divergente/)
  assert(!builds.has('candidate'))
  offer('901.1.1')
  assert.equal(await first.check(),'901.1.1')
  assert(!builds.has('current'))
  const second=await launch()
  assert.equal(second.version,'901.1.1')
  offer('901.1.2')
  await second.check()
  assert.equal((await launch()).version,'reload')
  const back=await launch()
  assert.equal(back.version,'901.1.1')
  await assert.rejects(back.check(),/recuperação/)
})
