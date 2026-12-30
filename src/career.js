const defaults={difficulty:0,goals:100,cards:100,injuries:100,market:100,growth:100,offside:true,retire:true,sacking:true,minutes:90,speed:1}
const preferences={sound:true,fx:65,music:20,crowd:65,haptics:true,graphics:'Médio',theme:'Menta',interactive:false}
const facilities={ct:'Centro de treinamento',gym:'Academia',academy:'Categorias de base',housing:'Alojamento',scout:'Olheiros',data:'Análise',store:'Loja oficial',stadium:'Arquibancadas',medical:'Departamento médico'}
const positions=Object.keys(POS_ORDER)
const canPlay=p=>!p.injury&&!(p.suspendedGames>0)
const sum=(a,f)=>a.reduce((n,p)=>n+f(p),0)
const mean=(a,f)=>sum(a,f)/Math.max(1,a.length)
const basePlan={press:1,line:1,pace:1,side:'mixed',captain:'',penalty:'',free:'',corner:''}
const lineup=c=>c.players.filter(p=>p.starter&&canPlay(p))
const payroll=c=>sum(c.players,p=>p.salary)
function prepareClub(c){
  c.plan={...basePlan,...c.plan}
  c.fans??=62
  c.buildings??=Object.fromEntries(Object.keys(facilities).map(k=>[k,1]))
  c.buildings.medical=c.medicalLevel||1
  c.players.forEach((p,i)=>{
    p.nation??=c.leagueId
    p.trait??=['Ambicioso','Leal','Competitivo','Líder'][(p.age+i)%4]
    p.relation??=60;p.bench??=0;p.role??='auto'
    p.morale??=75;p.contract??=2;p.potential=Math.max(p.potential||p.ovr,p.ovr)
  })
  if(lineup(c).length!==11||c.players.some(p=>p.starter&&!canPlay(p)))autoPickStarters(c)
}
function upgrade(g){
  ensureV8State(g);ensureV9State(g)
  g.version=GAME_VERSION
  g.continental.forEach(normalizeContinental)
  g.rules={...defaults,...g.rules};g.settings={...preferences,...g.settings}
  g.history??=[];g.memories??=[];g.watch??=[];g.bills??=[];g.world??={}
  g.career??=[];if(!g.career.length)g.career.push({name:g.clubs.find(c=>c.id===g.userClubId).name,season:g.season})
  g.clubs.forEach(c=>{delete c.roster;prepareClub(c)})
  return g
}
function academy(c,pos){
  const p=generateYouthPlayer(c.leagueId)
  if(pos)p.pos=pos
  p.ovr+=c.buildings.academy-1
  p.potential=clamp(p.potential+c.buildings.housing-1,p.ovr,99)
  p.nation=c.leagueId
  return p
}
function roundFixture(){return state.fixtures[state.round]?.find(f=>[f.homeId,f.awayId].includes(state.userClubId))}
function finishFixture(f,res){
  if(f.played)return
  Object.assign(f,{homeGoals:res.homeGoals,awayGoals:res.awayGoals,played:true})
  applyLeagueResult(getClub(f.homeId),getClub(f.awayId),f.homeGoals,f.awayGoals)
}
const calendars=new Map()
function otherLeagues(){
  for(const lg of LEAGUES){
    if(lg.id===state.activeLeagueId)continue
    const ids=state.clubs.filter(c=>c.leagueId===lg.id).map(c=>c.id)
    if(ids.length<2)continue
    const key=ids.join(',')
    if(!calendars.has(key))calendars.set(key,buildRoundRobin(ids))
    const rounds=calendars.get(key)
    const n=Math.floor((state.round+1)*rounds.length/state.totalRounds)
    const progress=state.world[lg.id]??={played:0,scores:[]}
    while(progress.played<n){
      const round=rounds[progress.played++]
      progress.scores.push(round.map(f=>{
        const h=getClub(f.homeId),a=getClub(f.awayId)
        const result=simulateMatchInstant(h,a)
        applyLeagueResult(h,a,result.homeGoals,result.awayGoals)
        return [result.homeGoals,result.awayGoals]
      }))
    }
  }
}
function changeClub(next){
  const old=userClub()
  old.ledger=state.financeCenter;old.academy=state.youth
  if(next.leagueId!==old.leagueId){
    state.world[old.leagueId]={worldCups:state.worldCups,played:state.round,scores:state.fixtures.slice(0,state.round).map(r=>r.map(f=>[f.homeGoals,f.awayGoals])),cup:state.cup,continental:state.continental}
    state.activeLeagueId=next.leagueId
    const ids=leagueClubs().map(c=>c.id), st=state.world[next.leagueId]
    state.fixtures=buildRoundRobin(ids);state.totalRounds=state.fixtures.length
    state.round=st?.played||0
    st?.scores.forEach((r,i)=>r.forEach(([homeGoals,awayGoals],j)=>Object.assign(state.fixtures[i][j],{homeGoals,awayGoals,played:true})))
    state.cup=st?.cup||buildCupBracket(ids)
    const sameRegion=old.leagueId!=='br'&&next.leagueId!=='br'
    state.continental=sameRegion?state.continental:(st?.continental||Object.values(state.world).find(l=>l.continental?.[0]?.id==='ucl'&&next.leagueId!=='br')?.continental||buildContinentalForLeague(next.leagueId))
    if(sameRegion)delete state.world[old.leagueId].continental
    state.continental.forEach(normalizeContinental)
    state.worldCups=st?.worldCups||{supercopa:null,intercontinental:null}
    delete state.world[next.leagueId]
  }
  state.userClubId=next.id
  state.board=createBoardState(next.leagueId,next.id,state.clubs)
  state.career.push({name:next.name,season:state.season})
  state.financeCenter=next.ledger||{sponsorTier:'balanced',namingRightsSeasons:0,debt:0,debtInstallment:0}
  state.youth=next.academy||[academy(next),academy(next),academy(next)]
  delete next.academy;delete next.ledger
  state.incomingOffers=[];state.jobOffers=[];state.watch=[];state.sacked=false;state.pressQuestion=null
  state.lastMatch=null;uiState.leagueSub='table'
  syncSchedule()
  addNews('Novo desafio em '+next.name)
  activate(state)
}
function afterRound(f,report){
  const c=userClub(), home=c.id===f.homeId,delta=(home?1:-1)*(f.homeGoals-f.awayGoals)
  const outcome=Math.sign(delta)
  c.fans=clamp(c.fans+outcome*4+(c.mentality==='offensive'&&delta>=0?1:0),1,100)
  for(const p of c.players){
    const played=report.minutes[p.id]>0
    p.bench=played?0:(p.bench||0)+1
    if(p.promised!=null){
      if(played){p.promised=null;p.relation=clamp(p.relation+10,0,100)}
      else if(--p.promised<=0){p.promised=null;p.morale-=12;p.relation=clamp(p.relation-15,0,100);addNews(p.name+' perdeu confiança após a promessa não cumprida.')}
    }
    p.morale=clamp(p.morale+outcome*(p.trait==='Competitivo'?4:2)+(played?1:p.bench>2?(p.trait==='Leal'?-1:-3):0),1,100)
    if(p.morale<45&&p.trait==='Ambicioso'&&!p.leave){p.leave=true;addNews(p.name+' pediu para sair.')}
    if(p.morale>=70)p.leave=false
  }
  state.bills=state.bills.filter(b=>{
    const buyer=getClub(b.buyer),seller=getClub(b.seller)
    if(!buyer||!seller)return false
    if(b.goal&&!(buyer.players.find(p=>p.id===b.player)?.goals>=b.goal))return --b.expires>0
    buyer.cash-=b.amount;seller.cash+=b.amount
    if(c===buyer)addNews((b.goal?'Bônus por gols':'Parcela')+' de '+formatMoney(b.amount)+' paga a '+seller.short)
    return --b.left>0
  })
  for(const t of state.watch) if(t.days>0&&--t.days===0)addNews('Relatório completo de '+t.name+' no mercado.')
  processRoundFinances(home)
  c.cash+=Math.round(c.fans*c.buildings.store*1350)
  recoverStamina()
  otherLeagues()
  processMedicalAndDiscipline()
  processTrainingAndPress()
  processLivingMarket()
  processBoardAndJobs()
  state.lastMatch=report
  state.round++
  syncSchedule()
  uiState.viewRound=Math.min(state.round+1,state.totalRounds)
  addNews(`Rodada ${state.round} · ${report.a} ${f.homeGoals} × ${f.awayGoals} ${report.b}`)
  if(Math.abs(delta)>=3||state.round===state.totalRounds)state.memories.unshift({season:state.season,text:state.news[0]})
  state.memories=state.memories.slice(0,60)
}
function seasonStory(){
  const c=userClub(),pos=getStandings().indexOf(c)+1,star=[...c.players].sort((a,b)=>b.goals-a.goals)[0]
  const entry={season:state.season,name:c.name,pos,pts:c.stats.pts,goals:c.stats.gf,wins:c.stats.w,star:star.name,count:star.goals,champ:getStandings()[0].name,
    best:[...state.transferFeed].sort((a,b)=>b.fee-a.fee)[0]?.playerName||'—'}
  state.history.unshift(entry)
  return entry
}
function endContracts(){
  const free=[]
  for(const c of state.clubs){
    const rank=state.clubs.filter(k=>k.leagueId===c.leagueId&&k.stats.pts>c.stats.pts).length+1
    c.prestige=clamp(c.prestige+(rank<=4?2:rank>13?-2:0),40,99)
    if(c!==userClub())c.cash+=Math.round((12-rank)*550000+rand(-2,3)*1000000)
    for(const p of [...c.players]){
      const retire=state.rules.retire&&p.age>=35&&(p.age>=40||Math.random()<.25)
      const released=p.contract<=1&&(c===userClub()||Math.random()<.15)
      if(!retire&&!released) {
        if(p.contract<=1)p.contract=rand(3,5)
        p._lastSuspY=0;p.redPending=false;p.bench=0;p.promised=null
        continue
      }
      c.players.splice(c.players.indexOf(p),1)
      if(c===userClub())addNews(p.name+(retire?' encerrou a carreira.':' saiu ao fim do contrato.'))
      if(!retire){p.starter=false;p.contract=2;p.goals=p.assists=p.matchesPlayed=p.yellows=p.reds=p.cleanSheets=0;p.injury=null;p.suspendedGames=0;p.age++;free.push(p)}
      if(c.players.length<18||c.players.filter(q=>q.pos===p.pos).length<2)c.players.push(academy(c,p.pos))
    }
    if(c.cash<0&&c!==userClub())c.prestige=Math.max(40,c.prestige-2)
  }
  state.youth=state.youth.map(p=>{p.age++;if(p.age>21)return academy(userClub());p.ovr=Math.min(p.potential,p.ovr+Math.round(state.rules.growth/100*userClub().buildings.academy));return p})
  state.market=free.sort((a,b)=>b.ovr-a.ovr).slice(0,65)
  state.world={};state.watch=[];state.lastMatch=null;state.jobOffers=[];state.pressQuestion=null
  state.board=createBoardState(state.activeLeagueId,state.userClubId,state.clubs)
}
