const $=id=>document.getElementById(id)
const actions=new Map()
const handle=(name,fn)=>actions.set(name,fn)
const act=(name,value='')=>`data-fn="${name}" data-arg="${value}"`
const btn=(text,action,value='',cls='btn-secondary')=>`<button type="button" class="action ${cls}" ${act(action,value)}>${text}</button>`
const title=(name,right='')=>`<div class="line section"><h3>${name}</h3><span>${right}</span></div>`
const label=(s,control)=>`<label class="field"><span>${s}</span>${control}</label>`
const input=(caption,id,value='',type='text',low=0,high=9999999999)=>label(caption,`<input id="${id}" type="${type}" value="${clean(value)}" ${type==='number'||type==='range'?`min="${low}" max="${high}"`:'maxlength="60"'}>`)
const number=(caption,id,v,l,h)=>input(caption,id,v,'number',l,h)
const opts=(a,v)=>Object.entries(a).map(([key,text])=>`<option value="${key}" ${key===String(v)?'selected':''}>${text}</option>`).join('')
const list=a=>Object.fromEntries(a.map(k=>[k,k]))
const select=(caption,id,items,v)=>label(caption,`<select id="${id}">${opts(items,v)}</select>`)
const check=(s,id,v)=>`<label class="switch">${s}<input type="checkbox" id="${id}" ${v?'checked':''}></label>`
const num=id=>clamp(Math.round(Number($(id).value)||0),Number($(id).min),Number($(id).max))
const val=id=>clean($(id).value)
const table=(s,v)=>`<div class="line item"><span>${s}</span><b>${v}</b></div>`
const tip=s=>`<p class="note">${s}</p>`
const grid=(...fields)=>'<div class="formGrid">'+fields.join('')+'</div>'
const warn=message=>showToast(message,'warn')
const row=(text,summary,action,arg='',leading='')=>`<button class="row" ${act(action,arg)}>${leading}<div><b>${text}</b><small>${summary}</small></div>${icon('next')}</button>`
const playerOpts=arr=>Object.fromEntries(arr.map(p=>[p.id,`${p.pos} · ${p.name} · ${p.ovr}`]))
function closeLayer(){
  $('modalRoot').classList.add('hidden');$('modalRoot').replaceChildren()
  document.body.classList.remove('locked')
}
function layer(heading,body,back='close',arg=''){
  const root=$('modalRoot')
  root.classList.remove('hidden');document.body.classList.add('locked')
  root.innerHTML=`<div class="modal-backdrop"><section class="sheet" role="dialog" aria-modal="true"><div class="line cap"><h2>${heading}</h2>${back?btn(icon(back==='close'?'x':'back'),back,arg,'iconBtn'):''}</div><div class="sheetBody">${body}</div></section></div>`
}
function saved(msg='Alterações salvas'){
  closeLayer();saveGame();renderApp();showToast(msg,'success')
}
function nav(tab,sub){
  closeLayer();uiState.tab=tab;uiState.selectedSwapId=null
  if(sub)uiState[tab+'Sub']=sub
  window.scrollTo(0,0);renderApp()
}
handle('nav',v=>nav(...v.split('/')))
handle('close',closeLayer)
handle('saves',openSavesModal)
handle('mod',()=>openModMenu())
handle('plan',()=>planSheet())
handle('restore',restore)
handle('export',()=>exportJSON(state))
document.addEventListener('click',e=>{
  const t=e.target.closest('button')
  if(!t)return
  if(t.dataset.fn){
    SFX.click()
    actions.get(t.dataset.fn)?.(t.dataset.arg,t)
  }
  syncAudio()
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')$('modalRoot').querySelector('.cap button')?.click()
})
const themeTrack=new Audio(SOUNDS[0]),standTrack=new Audio(SOUNDS[1])
themeTrack.loop=true
standTrack.ontimeupdate=()=>{if(standTrack.currentTime>5.7)standTrack.currentTime=.35}
function syncAudio(){
  const pref=state?.settings||preferences
  for(const [track,amount] of [[themeTrack,state&&!liveMatch?pref.music:0],[standTrack,liveMatch&&!liveMatch.paused&&!liveMatch.done?pref.crowd*.38:0]]){
    if(!amount||(!state&&!liveMatch)||!pref.sound||document.hidden){track.pause();continue}
    track.volume=amount/100
    if(track.paused)track.play().catch(()=>{})
  }
}
function stadiumSound(kind){
  const s=state?.settings||preferences
  if(kind==='goal'&&s.haptics)navigator.vibrate?.([55,30,90])
  if(!s.sound)return
  if(kind==='goal'){
    const cheer=new Audio(SOUNDS[1]);cheer.currentTime=6;cheer.volume=s.crowd/100;cheer.play().catch(()=>{})
  }else if(kind==='post')playTone(780,.15,'triangle',.12)
  else playTone(98,.08,'triangle',.15)
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&liveMatch&&!liveMatch.done){liveMatch.paused=true;refreshMatch()}
  syncAudio()
})
