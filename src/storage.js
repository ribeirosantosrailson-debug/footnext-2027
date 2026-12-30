// Compact arrays per roster keep all four saves and a separate recovery slot within WebView storage.
const BACKUP='footnext_recovery_v1'
const clean=(s,max=60)=>String(s??'').replace(/[<>"\x00-\x1f]/g,'').trim().slice(0,max)
const assertData=ok=>{if(!ok)throw Error('Dados de carreira inválidos')}
function pack(g){
  const clubs=g.clubs.map(({roster,players,...club})=>{
    const keys=[...new Set(players.flatMap(p=>Object.keys(p)))]
    return {...club,keys,rows:players.map(p=>keys.map(k=>p[k]??null))}
  })
  return JSON.stringify({...g,clubs})
}
function unpack(raw){
  const g=typeof raw==='string'? JSON.parse(raw):JSON.parse(JSON.stringify(raw))
  for(const c of g.clubs)if(c.rows){
    c.players=c.rows.map(row=>Object.fromEntries(c.keys.map((key,i)=>[key,row[i]])))
    delete c.rows;delete c.keys
  }
  return g
}
function readJSON(raw){
  assertData(raw.length<4600000)
  return JSON.parse(raw,(k,v)=>{
    assertData(!['__proto__','constructor','prototype'].includes(k))
    if(typeof v==='string')return v.replaceAll('<','‹').replaceAll('>','›').replaceAll('"','”')
    if(typeof v==='number')assertData(Number.isFinite(v))
    if(['primary','secondary','accent','awayColor','thirdColor'].includes(k)&&v)assertData(/^#[0-9a-f]{3,8}$/i.test(v))
    return v
  })
}
function validateCareer(g){
  assertData(g&&[3,4,5,6,7].includes(g.version)&&Array.isArray(g.clubs)&&g.clubs.length<=250)
  if(g.rules){
    assertData([45,60,90,120].includes(g.rules.minutes)&&[1,2,4].includes(g.rules.speed))
    assertData([-1,0,1,2].includes(g.rules.difficulty))
    for(const key of ['goals','cards','injuries','market','growth']){
      assertData(Number.isInteger(g.rules[key])&&g.rules[key]>=0&&g.rules[key]<=200)
    }
  }
  for(const key of ['music','crowd','fx']){
    const level=g.settings?.[key]??0
    assertData(Number.isFinite(level)&&level>=0&&level<=100)
  }
  const ids=new Set(), players=new Set(),own=g.clubs.find(c=>c.id===g.userClubId)
  assertData(own&&own.leagueId===g.activeLeagueId&&Number.isInteger(g.season)&&g.season>=1)
  for(const c of g.clubs){
    assertData(!ids.has(c.id)&&/^[\w-]+$/.test(c.id)&&LEAGUES.some(l=>l.id===c.leagueId)&&typeof c.name==='string'&&
      c.stats&&Array.isArray(c.players)&&c.players.length>=11&&Number.isFinite(c.cash)&&Number.isFinite(c.capacity))
    if(!Object.hasOwn(TACTIC_STYLES,c.tacticStyle))c.tacticStyle='balanced'
    if(c.plan){
      assertData(['mixed','left','center','right'].includes(c.plan.side))
      for(const k of ['press','line','pace'])assertData([0,1,2].includes(c.plan[k]))
    }
    ids.add(c.id)
    for(const p of c.players){
      assertData(typeof p.name==='string'&&typeof p.id==='string'&&!players.has(p.id)&&/^[\w-]+$/.test(p.id)&&
        Object.hasOwn(POS_ORDER,p.pos)&&Number.isFinite(p.ovr)&&Number.isFinite(p.stamina)&&Number.isFinite(p.salary))
      players.add(p.id)
    }
    if(!Object.hasOwn(FORMATIONS,c.formation))c.formation='4-3-3'
    delete c.roster
  }
  assertData(Array.isArray(g.fixtures)&&g.fixtures.length>0&&g.fixtures.length<=100&&Number.isInteger(g.round)&&g.round>=0&&g.round<=g.fixtures.length)
  for(const round of g.fixtures) {
    assertData(Array.isArray(round)&&round.every(m=>ids.has(m.homeId)&&ids.has(m.awayId)&&m.homeId!==m.awayId))
    assertData(round.some(m=>[m.homeId,m.awayId].includes(own.id)))
  }
  for(const k of ['market','youth'])if(g[k]){
    assertData(Array.isArray(g[k]))
    for(const p of g[k])assertData(p&&typeof p.id==='string'&&typeof p.name==='string'&&Object.hasOwn(POS_ORDER,p.pos))
  }
  for(const info of Object.values(g.world||{})){
    assertData(Number.isInteger(info.played)&&info.played>=0&&info.played<=100&&Array.isArray(info.scores)&&info.scores.length===info.played)
  }
  g.totalRounds=g.fixtures.length
  for(const k of ['trophies','news','market','youth','incomingOffers','jobOffers','transferFeed','career','history','bills','watch','memories']){
    g[k]??=[]; assertData(Array.isArray(g[k]))
  }
  g.finances??={lastWage:0,lastSponsor:0,lastGate:0}
  if(!g.cup)g.cup=buildCupBracket(g.clubs.filter(c=>c.leagueId===g.activeLeagueId).map(c=>c.id))
  assertData(Array.isArray(g.cup.rounds)&&g.cup.rounds.every(r=>Array.isArray(r.matches)&&r.matches.every(m=>(!m.homeId||ids.has(m.homeId))&&(!m.awayId||ids.has(m.awayId)))))
  if(!g.continental)g.continental=buildContinentalForLeague(g.activeLeagueId)
  assertData(Array.isArray(g.continental)&&g.continental.every(t=>t.format==='groups'?Array.isArray(t.groups):Array.isArray(t.teams)))
  if(!Array.isArray(g.freeCoaches))g.freeCoaches=generateFreeCoaches()
  return upgrade(g)
}
function checkpoint(){
  try{if(state)localStorage.setItem(BACKUP,pack(state));return true}
  catch{showToast('Libere espaço para a cópia de segurança.','error');return false}
}
function restore(){
  const raw=localStorage.getItem(BACKUP)
  if(!raw)return showToast('Nenhuma cópia disponível.')
  try{
    const before=validateCareer(unpack(raw))
    if(checkpoint())activate(before)
  }catch{showToast('Cópia indisponível.','error')}
}
function activate(g){
  state=upgrade(g)
  uiState.tab='home';uiState.selectedSwapId=null;uiState.viewRound=Math.min(g.round+1,g.totalRounds)
  closeLayer();renderApp();saveGame()
}
async function exportJSON(obj,name='footnext_2027_save.json'){
  const data=JSON.stringify(obj), plugins=window.Capacitor?.Plugins
  try{
    if(window.Capacitor?.isNativePlatform()&&plugins?.Filesystem&&plugins.Share){
      const {uri}=await plugins.Filesystem.writeFile({directory:'CACHE',path:name,data,encoding:'utf8'})
      await plugins.Share.share({title:'FootNext 2027',files:[uri]})
    }else{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}))
      a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    }
  }catch{showToast('Exportação cancelada ou indisponível.','warn')}
}
let importingKit=false
async function importFile(e){
  const file=e.target.files[0],kit=importingKit; importingKit=false;e.target.value=''
  if(!file)return
  const before=state
  try{
    assertData(file.size<6000000)
    const parsed=readJSON(await file.text())
    if(kit)return importKit(parsed)
    const g=validateCareer(parsed)
    if(!checkpoint())return
    activate(g)
    showToast('Carreira importada.','success')
  }catch{
    state=before;closeLayer();renderApp()
    showToast('Arquivo incompatível. A carreira atual foi mantida.','error')
  }
}
