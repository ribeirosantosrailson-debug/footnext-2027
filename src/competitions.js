// IDs are shared by the calendar, score sheet and bracket. Never use a display name as the key.
const allNames={lib:'Libertadores',sula:'Sul-Americana',ucl:'Champions League',super:'Supercopa',world:'Mundial de Clubes'}
const enters=(m,id)=>m.homeId===id||m.awayId===id
const clubInfo=(id,career=true)=> (career&&state?getClub(id):null)||knownTeam(id)
const kitInfo=(id,career=true)=>{
  const team=clubInfo(id,career)
  return team.primary?team:{...team,primary:team.p,secondary:separation(team.p,'#ffffff')>175?'#ffffff':'#102239',style:'solid'}
}
function outsideRoster(team){
  // A repeatable squad for each visitor without a domestic roster in the database.
  const pool=NAME_POOLS[({ARG:'es',URU:'es',POR:'br',NED:'de',BEL:'fr',TUR:'de',CZE:'de',AUT:'de',NOR:'en',UKR:'de'})[team.c]||'es']
  let seed=0
  for(const ch of team.id)seed=seed*37+ch.charCodeAt(0)>>>0
  const index=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
  const names=new Set()
  return ['GOL','GOL',...Array(6).fill('ZAG'),...Array(6).fill('MEI'),...Array(4).fill('ATA')].map(pos=>{
    let name
    do{name=pool.f[index(pool.f.length)]+' '+pool.l[index(pool.l.length)]}while(names.has(name))
    names.add(name)
    return [name,pos,clamp(team.ovr+index(9)-5,52,96),19+index(15)]
  })
}
function matchClub(id,career){
  const team=clubInfo(id,career)
  if(career&&team.players){
    prepareClub(team)
    return team
  }
  const c={...team,primary:team.primary||team.p,secondary:team.secondary||'#f4faf7',style:team.style||'solid',
    stadium:team.stadium||'Arena '+team.name,formation:team.formation||'4-3-3',mentality:team.mentality||'balanced',tacticStyle:'balanced',
    players:(team.roster||outsideRoster(team)).map(([name,pos,ovr,age],i)=>({
      ...makePlayer(name,pos,ovr,age),id:id+'_'+i,morale:80,stamina:100
    }))}
  prepareClub(c)
  return c
}
function shootout(){
  return {goals:[0,0],attempts:[[],[]],side:0,done:false}
}
function takePenalty(s,direction=null){
  if(s.done)return
  const i=s.side
  const goal=Math.random()<(direction===null?.74:direction===rand(0,2)?.36:.94)
  s.attempts[i].push(goal)
  if(goal)s.goals[i]++
  const [h,a]=s.goals,n=s.attempts[0].length,k=s.attempts[1].length
  s.done=n<=5?(h>a+5-k||a>h+5-n):(n===k&&h!==a)
  s.side=1-i
}
function finishPenalties(s=shootout()){
  while(!s.done)takePenalty(s)
  return [...s.goals]
}
function scoreResult(homeId,awayId,homeGoals,awayGoals,ko,pens=null){
  const tied=homeGoals===awayGoals
  const result={homeGoals,awayGoals,winnerId:tied?null:homeGoals>awayGoals?homeId:awayId}
  if(tied&&ko){
    result.pens=pens||finishPenalties()
    result.winnerId=result.pens[0]>result.pens[1]?homeId:awayId
  }
  return result
}
function autoScore(a,b,ko,career){
  const strength=id=>{
    const c=clubInfo(id,career)
    return c.players?calcTeamOvr(c):c.ovr||c.prestige||74
  }
  const bias=clamp((strength(a)-strength(b))/145,-.09,.09)
  const rate=(state?.rules||defaults).goals/100
  const shots=prob=>Array.from({length:11},()=>Number(Math.random()<rate*prob)).reduce((s,n)=>s+n,0)
  return scoreResult(a,b,shots(.13+bias),shots(.105-bias),ko)
}
function stage(key,label,data,due=0){
  const cont=!!data.format
  return {key,label,data,due,cont,phase:cont?continentalRoundName(data):data.rounds[data.currentRound].name}
}
function upcomingPair(event,id){
  if(!event||event.data.championId)return null
  const cup=event.data
  if(event.cont)return continentalPair(cup,id)
  return cup.rounds[cup.currentRound].matches.find(m=>!m.played&&enters(m,id))||null
}
function playable(event,id){
  const f=upcomingPair(event,id)
  if(!f)return null
  return {homeId:f.homeId,awayId:f.awayId,key:event.key,label:event.label,phase:event.phase,due:event.due,ko:f.ko!==false}
}
function resolveStage(event,chosen=null,result=null,career=true){
  const resolve=(a,b,ko)=>chosen&&chosen.homeId===a&&chosen.awayId===b?result:autoScore(a,b,ko,career)
  if(event.cont)advanceContinental(event.data,resolve)
  else advanceBracket(event.data,resolve)
}
function cupDates(cup){
  if(cup.rounds.length===5)return [2,4,10,18,28]
  return cup.rounds.map((_,i)=>2+2*i)
}
function contDates(t){
  return t.format==='swiss'?[1,3,5,7,9,11,13,15,17,20,23,26,29]:[3,6,9,12,15,18,21,24,27,30]
}
function seasonEvents(){
  const cup=state.cup,lg=currentLeague(),w=state.worldCups
  const list=[stage('cup',lg.cupName,cup,cupDates(cup)[cup.currentRound])]
  for(const t of state.continental){
    list.push(stage(t.id,allNames[t.id],t,contDates(t)[t.groupRound+t.koIdx]))
  }
  if(w.sc)list.push(stage('super','Supercopa '+lg.short,w.sc,state.totalRounds))
  if(w.finals)list.push(stage('world',allNames.world,w.finals,state.totalRounds))
  return list.filter(e=>!e.data.championId).sort((a,b)=>a.due-b.due)
}
function sortedForRegion(br){
  return state.clubs.filter(c=>(c.leagueId==='br')===br)
    .sort((a,b)=>b.stats.pts/Math.max(1,b.stats.p)-a.stats.pts/Math.max(1,a.stats.p)||b.prestige-a.prestige).map(c=>c.id)
}
function makeFinals(){
  const w=state.worldCups,table=getStandings(),champ=table[0].id,cup=state.cup.championId
  if(!w.sc&&!w.supercopa)w.sc=buildCupBracket([champ,cup&&champ!==cup?cup:table[1].id])
  if(!w.finals&&!w.intercontinental){
    const holders=state.continental.map(t=>t.championId).filter(Boolean)
    const br=sortedForRegion(true),eu=sortedForRegion(false)
    const ids=[...new Set([champ,...holders,eu[0],br[0],br[1],eu[1],...br,...eu])]
    w.finals=buildCupBracket(ids.slice(0,4))
  }
}
function completeCareerStage(e,chosen,result){
  const lg=currentLeague(),w=state.worldCups
  resolveStage(e,chosen,result)
  if(chosen){
    const score=scoreText(result)
    addNews(e.label+' · '+clubInfo(chosen.homeId).short+' '+score+' '+clubInfo(chosen.awayId).short)
  }
  if(!e.data.championId)return
  const winner=clubInfo(e.data.championId),me=winner.id===state.userClubId
  let prize=e.data.prize||lg.prizeCup
  if(e.key==='super'||e.key==='world'){
    const f=e.data.rounds.at(-1).matches[0]
    const a=clubInfo(f.homeId).short,b=clubInfo(f.awayId).short,summary={hg:f.homeGoals,ag:f.awayGoals,pens:f.pens,winner:winner.name}
    if(e.key==='super'){
      w.supercopa={...summary,a,b}
      prize=Math.round(lg.prizeChamp*.25)
    }else{
      w.intercontinental={...summary,fA:a,fB:b}
      prize=15000000
    }
  }
  if(winner.players)winner.cash+=prize
  if(me){
    state.trophies.push({season:state.season,name:e.label})
    state.memories.unshift({season:state.season,text:'Campeão · '+e.label})
    showToast('Campeão da '+e.label+'! +'+formatMoney(prize),'success')
  }
  addNews(winner.name+' conquistou '+e.label+'.')
}
// Stop before each fixture involving the coach, even if two cups share one league date.
function nextStage(){
  const event=seasonEvents().find(e=>e.due<=state.round||state.round===state.totalRounds)
  return event||null
}
function syncSchedule(){
  for(let n=0;n<60;n++){
    const event=nextStage()
    if(!event){
      if(state.round===state.totalRounds&&(!state.worldCups.supercopa||!state.worldCups.intercontinental)){
        makeFinals();continue
      }
      return
    }
    if(upcomingPair(event,state.userClubId))return
    completeCareerStage(event)
  }
  throw Error('Calendário inconsistente')
}
function careerFixture(){
  const event=nextStage()
  return event?playable(event,state.userClubId):null
}
function fixtureTeams(f,career){
  return [matchClub(f.homeId,career),matchClub(f.awayId,career)]
}
function submitCareerCup(m){
  const e=nextStage(),f=playable(e,state.userClubId)
  if(!m.done||m.recorded||!sameFixture(m.competition,f))return false
  m.recorded=true
  const result=settle(m,f.ko)
  completeCareerStage(e,f,result)
  const won=e.data.championId===state.userClubId
  state.lastMatch={...record(m),competition:f.label,phase:f.phase,pens:result.pens,
    outcome:f.ko?(result.winnerId!==state.userClubId?'Eliminado':won?'Campeão':'Classificado'):'',won}
  syncSchedule()
  return true
}
function sameFixture(a,b){
  return a&&b&&['key','phase','homeId','awayId','due'].every(k=>a[k]===b[k])
}
function scoreText(f){
  if(!f||f.homeGoals==null)return '×'
  return f.homeGoals+' × '+f.awayGoals+(f.pens?' ('+f.pens.join('–')+' pen.)':'')
}
function playFast(f,career=true){
  const teams=fixtureTeams(f,career)
  if(!career)teams.forEach(c=>c.controlled=c.id===series.team)
  const m=newMatch(...teams,null,true)
  m.competition=f
  if(career)m.controlled=f.homeId===state.userClubId?0:1
  while(!m.done)advanceMinute(m)
  if(career)submitCareerCup(m)
  else submitSeries(m)
}
function playPending(){
  syncSchedule()
  const f=careerFixture()
  if(f)kickoff(null,fixtureTeams(f,true),f)
  else if(roundFixture())kickoff()
  else openSeasonEndModal()
}
function quickPending(){
  syncSchedule()
  const f=careerFixture()
  if(!f)return simulateWholeRoundInstant(roundFixture())
  playFast(f)
  saveGame();renderApp();matchReport()
}

function qualifyNextSeason(){
  const entry=c=>({id:c.id,name:c.name,short:c.short,c:getLeague(c.leagueId).short,ovr:calcTeamOvr(c),p:c.primary})
  if(state.activeLeagueId==='br'){
    const table=getStandings()
    return ['lib','sula'].map((id,i)=>{
      const pool=continentLists[id]
      const outsiders=pool.filter(t=>!getClub(t.id))
      const slots=pool.length-outsiders.length
      const start=i===0?0:LIBERTADORES_2027_TEAMS.filter(t=>getClub(t.id)).length
      const selected=table.slice(start,start+slots).map(entry)
      const prize=i?45000000:110000000
      return buildGroupTournament(id,allNames[id]+' '+(2027+state.season),i?'🥈':'🏆',[...selected,...outsiders],prize)
    })
  }
  const pool=UCL_2026_27_TEAMS.filter(t=>!getClub(cupId(t.id)))
  for(const l of LEAGUES.filter(l=>l.id!=='br')){
    const slots=UCL_2026_27_TEAMS.filter(t=>getClub(cupId(t.id))?.leagueId===l.id).length
    const table=l.id===state.activeLeagueId?getStandings():state.clubs.filter(c=>c.leagueId===l.id).sort((a,b)=>b.stats.pts-a.stats.pts||(b.stats.gf-b.stats.ga)-(a.stats.gf-a.stats.ga)||b.stats.gf-a.stats.gf)
    pool.push(...table.slice(0,slots).map(entry))
  }
  const t=buildUclTournament(pool)
  t.name=allNames.ucl+' '+(2026+state.season)+'/'+(27+state.season)
  return [t]
}

// Standalone competitions have their own draws, results and saves. No club from the career is mutated.
const seriesKey='footnext_competition_'
let series=null
function championshipOptions(){
  const out=LEAGUES.flatMap(l=>['league','cup'].map(kind=>({
    kind,key:kind+'-'+l.id,label:kind==='league'?l.name:l.cupName,league:l.id,
    ids:REAL_CLUBS.filter(c=>c.leagueId===l.id).map(c=>c.id)
  })))
  for(const key of ['lib','sula','ucl']){
    out.push({key,kind:'continent',label:allNames[key],ids:continentLists[key].map(c=>cupId(c.id))})
  }
  out.push({kind:'super',key:'super',label:'Supercopa nacional',ids:REAL_CLUBS.map(c=>c.id)})
  out.push({kind:'world',key:'world',label:allNames.world,ids:[...new Set([...REAL_CLUBS,...continentalTeams].map(c=>c.id))]})
  return out
}
const competitionOption=key=>championshipOptions().find(c=>c.key===key)
function makeSeries(key,team,opponents=[]){
  const opt=competitionOption(key)
  if(!opt?.ids.includes(team))throw Error('Equipe indisponível')
  const s={key,team,kind:opt.kind,label:opt.label,round:0,log:[],winner:null}
  if(opt.kind==='league'){
    s.ids=opt.ids
    s.table=opt.ids.map(id=>({id,stats:{p:0,w:0,l:0,d:0,gf:0,ga:0,pts:0}}))
  }else if(opt.kind==='continent'){
    s.draw=buildContinentalForLeague(key==='ucl'?'en':'br').find(t=>t.id===key)
  }else{
    let ids=opt.ids
    if(['world','super'].includes(opt.kind)){
      ids=[team,...opponents]
      const valid=ids.length===(opt.kind==='world'?4:2)&&new Set(ids).size===ids.length&&ids.every(id=>opt.ids.includes(id))
      if(!valid||opt.kind==='super'&&knownTeam(team).leagueId!==knownTeam(opponents[0]).leagueId)throw Error('Escolha adversários diferentes da mesma competição.')
    }
    s.draw=buildCupBracket(ids)
  }
  advanceByes(s)
  return s
}
function seriesStage(s){
  return stage(s.key,s.label,s.draw,s.round)
}
function seriesFixture(s){
  if(s.winner)return null
  if(s.kind!=='league')return playable(seriesStage(s),s.team)
  const rounds=buildRoundRobin(s.ids)
  const f=rounds[s.round].find(m=>enters(m,s.team))
  return {key:s.key,label:s.label,homeId:f.homeId,awayId:f.awayId,ko:false,due:s.round,phase:'Rodada '+(s.round+1)+'/'+rounds.length}
}
function advanceByes(s){
  if(s.kind==='league')return
  // Automatic byes include the Champions League top eight. Eliminated clubs never get a phantom fixture.
  while(!s.draw.championId&&!upcomingPair(seriesStage(s),s.team)){
    resolveStage(seriesStage(s),null,null,false)
    s.round++
    if(s.round>20)throw Error('Fase inválida')
  }
  s.winner=s.draw.championId
}
function updateSeries(s,f,result){
  if(!sameFixture(f,seriesFixture(s)))return false
  if(s.kind==='league'){
    const rounds=buildRoundRobin(s.ids)
    for(const {homeId:a,awayId:b} of rounds[s.round]){
      const score=a===f.homeId&&b===f.awayId?result:autoScore(a,b,false,false)
      applyLeagueResult(s.table.find(c=>c.id===a),s.table.find(c=>c.id===b),score.homeGoals,score.awayGoals)
    }
    const lg=getLeague(knownTeam(s.team).leagueId)
    s.table.sort((a,b)=>b.stats.pts-a.stats.pts||(lg.id==='br'?b.stats.w-a.stats.w:0)||(b.stats.gf-b.stats.ga)-(a.stats.gf-a.stats.ga)||b.stats.gf-a.stats.gf)
    if(++s.round===rounds.length)s.winner=s.table[0].id
  }else{
    resolveStage(seriesStage(s),f,result,false)
    s.round++;advanceByes(s)
  }
  s.log.push({...f,...result})
  return true
}
function saveSeries(s){
  try{localStorage.setItem(seriesKey+s.key,JSON.stringify(s));return true}
  catch{showToast('Sem espaço para guardar este campeonato.','error');return false}
}
function readSeries(key){
  try{
    const s=JSON.parse(localStorage.getItem(seriesKey+key))
    if(s?.key===key&&competitionOption(key)?.ids.includes(s.team)&&Array.isArray(s.log)&&(s.winner||seriesFixture(s)))return s
  }catch{}
  return null
}
