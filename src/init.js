function settings(){
  const s=state?.settings||preferences
  layer('Preferências',grid(select('Qualidade','graphics',list(['Baixo','Médio','Alto']),s.graphics),select('Tema','theme',list(['Menta','Azul','Ouro']),s.theme))+
    check('Áudio','audio',s.sound)+input('Música','music',s.music,'range',0,100)+input('Torcida','crowd',s.crowd,'range',0,100)+input('Efeitos','fx',s.fx,'range',0,100)+
    check('Vibração no gol','haptics',s.haptics)+check('Finalizações interativas','interactive',s.interactive)+
    btn('Aplicar','prefs','','btn-primary wide')+title('Atualizações','v'+VERSION)+
    tip('Canal estável · A versão nova entra na próxima abertura.')+
    '<div id="status">'+(FootNext.staged?'Pronta para instalar · '+FootNext.staged:'')+'</div>'+
    btn('Verificar atualização','check','','btn-secondary wide')+
    (state?btn('Central de mods','mod','','btn-secondary wide'):''))
}
handle('settings',settings)
handle('prefs',()=>{
  Object.assign(state?.settings||preferences,{sound:$('audio').checked,theme:val('theme'),graphics:val('graphics'),crowd:num('crowd'),fx:num('fx'),music:num('music'),haptics:$('haptics').checked,interactive:$('interactive').checked})
  saved('Preferências aplicadas.')
})
handle('check',async()=>{
  const el=$('status'); el.textContent='Verificando…'
  try{
    const v=await FootNext.check()
    el.textContent=v?'Pronta para instalar · '+v:'Você está na versão atual.'
  }catch{el.textContent='Não foi possível atualizar. Você pode continuar jogando offline.'}
})
document.addEventListener('otastaged',()=>showToast('Atualização preparada para a próxima abertura.'))
$('savesModalBtn').onclick=openSavesModal
$('modMenuBtn').onclick=openModMenu
$('soundToggleBtn').onclick=settings
$('importFileInput').onchange=importFile
$('importFileInput').addEventListener('cancel',()=>{importingKit=false})
for(const [id,name,label] of [['savesModalBtn','save','Carreiras'],['modMenuBtn','adjust','Central de mods'],['soundToggleBtn','settings','Preferências e atualizações']]){
  $(id).title=label;$(id).setAttribute('aria-label',label);$(id).innerHTML=icon(name)
}
document.querySelectorAll('.tab-btn').forEach(b=>{
  const badge=b.querySelector('#marketBadge'),pill=b.querySelector('.tab-pill')
  pill.innerHTML=icon(b.dataset.tab,21)
  if(badge)pill.append(badge)
  b.onclick=()=>nav(b.dataset.tab)
})
state=loadGame()
renderApp()
