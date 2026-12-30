(() => {
  'use strict'
  const bundled=__BUNDLED__
  const source='https://raw.githubusercontent.com/ribeirosantosrailson-debug/footnext-2027/main/updates/'
  const embedded=document.getElementById('packed')?.textContent
  let active=bundled, db, staged, loading, done=false
  const weight=v=>v.split('.').reduce((n,k)=>1000*n+Number(k),0)
  const request=(operation)=>new Promise((ok,fail)=>{
    if(!db) return fail(Error('Sem armazenamento local'))
    const tx=db.transaction('builds','readwrite')
    const result=operation(tx.objectStore('builds'))
    tx.oncomplete=()=>ok(result?.result)
    tx.onabort=tx.onerror=()=>fail(Error('Sem espaço local'))
  })
  const get=key=>request(s=>s.get(key))
  const set=(key,value)=>request(s=>s.put(value,key))
  const valid=m=>m && m.app===bundled.app && m.channel==='stable' && m.api===bundled.api &&
    /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(m.version) && /^[0-9a-f]{64}$/.test(m.sha256) && m.bytes>0 && m.bytes<12000000
  async function verify({meta,body}){
    if(!valid(meta)||body.byteLength!==meta.bytes) throw Error('Pacote incompleto')
    const h=await crypto.subtle.digest('SHA-256',body)
    if(Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')!==meta.sha256) throw Error('Conteúdo divergente')
  }
  async function fetchRemote(file){
    const c=new AbortController(), timer=setTimeout(()=>c.abort(),16000)
    try{
      const r=await fetch(source+file,{cache:'no-store',credentials:'omit',redirect:'error',signal:c.signal})
      if(!r.ok)throw Error('Canal indisponível')
      return await r.arrayBuffer()
    } finally { clearTimeout(timer) }
  }
  async function check(){
    if(!db||!crypto.subtle) throw Error('Atualização indisponível neste dispositivo')
    const meta=JSON.parse(new TextDecoder().decode(await fetchRemote('stable.json')))
    if(!valid(meta)) throw Error('Canal incompatível com este instalador')
    if(weight(meta.version)<=weight(active.version)) return ''
    if(await get('blocked')===meta.sha256) throw Error('Pacote em recuperação. Versão anterior mantida.')
    const candidate={meta,body:await fetchRemote(meta.version+'.js')}
    await verify(candidate)
    await set('candidate',candidate)
    staged=meta.version
    document.dispatchEvent(new Event('otastaged'))
    return staged
  }
  function run(body,onFail){
    let ref
    const script=document.createElement('script')
    script.onerror=onFail
    if(body)script.src=ref=URL.createObjectURL(new Blob([body],{type:'text/javascript'}))
    else script.src='updates/'+bundled.version+'.js'
    script.onload=()=>{if(ref)URL.revokeObjectURL(ref);if(!done) onFail()}
    document.body.append(script)
  }
  function stock(){
    active=bundled
    run(embedded,()=>{document.body.textContent='Falha ao abrir o pacote local. Reabra o jogo.'})
  }
  window.FootNext={
    get staged(){return staged},
    check:()=>loading|| (loading=check().finally(()=>{loading=null})),
    ready(v){
      if(v!==active.version)throw Error('Versão divergente')
      done=true
      if(db){
        request(s=>{
          if(active!==bundled)s.put(active.sha256,'healthy')
          s.delete('trying')
        }).catch(()=>{})
        setTimeout(()=>window.FootNext.check().catch(()=>{}),2400)
      }
    }
  }
  async function start(){
    try{
      db=await new Promise((ok,fail)=>{
        const open=indexedDB.open('fn-channel',1)
        open.onupgradeneeded=()=>open.result.createObjectStore('builds')
        open.onsuccess=()=>ok(open.result)
        open.onerror=open.onblocked=()=>fail(Error())
        setTimeout(()=>fail(Error()),2500)
      })
      const trying=await get('trying')
      if(trying)await request(s=>{s.put(trying,'blocked');s.delete('trying')})
      const candidate=await get('candidate')
      const healthy=await get('healthy')
      const blocked=await get('blocked')
      for(const item of [candidate,await get('current'),await get('previous')]){
        if(!item||!valid(item.meta)||item.meta.sha256===blocked||weight(item.meta.version)<=weight(bundled.version))continue
        try {await verify(item)} catch{continue}
        const current=await get('current')
        await request(s=>{
          if(current && current.meta.sha256===healthy && current.meta.sha256!==item.meta.sha256)s.put(current,'previous')
          s.put(item,'current')
          s.delete('candidate')
          s.put(item.meta.sha256,'trying')
        })
        active=item.meta
        run(item.body,()=>location.reload())
        return
      }
    }catch{}
    stock()
  }
  start()
})()
