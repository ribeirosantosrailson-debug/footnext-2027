function needsShootout(m){
  return m.competition?.ko&&m.stats[0].goals===m.stats[1].goals&&!m.duel?.done
}
function penaltyScreen(m){
  const s=m.duel??=shootout()
  const kicking=m.controlled===s.side
  const dots=i=>{
    const row=s.attempts[i]
    return '<div class="penaltyRow"><b>'+m.clubs[i].short+'</b><div>'+
      Array.from({length:Math.max(row.length,5)},(_,k)=>'<i class="'+(row[k]===true?'hit':row[k]===false?'miss':'')+'">'+(row[k]===true?'✓':row[k]===false?'×':'')+'</i>').join('')+
      '</div><strong>'+s.goals[i]+'</strong></div>'
  }
  layer('Disputa de pênaltis',matchBanner(...m.clubs,m.competition.label)+dots(0)+dots(1)+
    (s.done?title(m.clubs[s.goals[0]>s.goals[1]?0:1].name+' venceu')+btn('Ver resultado','finish','','btn-primary wide'):
      title(kicking?'Escolha o canto do chute':'Escolha o lado da defesa',m.clubs[m.controlled].short)+
      '<div class="netChoice">'+['Esquerda','Centro','Direita'].map((txt,i)=>btn(txt,'penalty',i)).join('')+'</div>'+
      tip((s.note||'Cinco cobranças por equipe. Se houver empate, a disputa segue em alternadas.'))+
      btn('Simular disputa','penSkip','','btn-secondary wide')),null)
}
handle('penalty',side=>{
  const m=liveMatch,s=m.duel
  if(s.done)return
  const team=m.clubs[s.side].short,kicking=m.controlled===s.side
  const turn=s.side
  takePenalty(s,Number(side))
  const goal=s.attempts[turn].at(-1)
  s.note=team+' · '+(goal?'Gol!':kicking?'O goleiro defendeu.':'Você defendeu!')
  stadiumSound(goal?'goal':'kick')
  penaltyScreen(m)
})
handle('penSkip',()=>{
  finishPenalties(liveMatch.duel)
  penaltyScreen(liveMatch)
})

const leagueFlag=id=>'<span class="compFlag">'+flag(id)+'</span>'
const badgeFor=key=>'<span class="compBadge '+key+'">'+icon(key==='world'?'globe':'league',22)+'</span>'
const displayTeam=id=>kitInfo(id,false)
const modeLabel=o=>({league:'Turno e returno',cup:'Mata-mata',continent:o.key==='ucl'?'Fase de liga e mata-mata':'Grupos e mata-mata',
  world:'Semifinais e final',super:'Final entre clubes da mesma liga'})[o.kind]
function contestRow(opt){
  const saved=readSeries(opt.key)
  const info=saved?(saved.winner?'Campeão · '+knownTeam(saved.winner).name:'Continuar · '+knownTeam(saved.team).short+' · '+seriesFixture(saved).phase):
    (opt.kind==='super'||opt.kind==='world'?modeLabel(opt):opt.ids.length+' clubes · '+modeLabel(opt))
  return row(opt.label,info,'seriesSelect',opt.key,opt.league?leagueFlag(opt.league):badgeFor(opt.key))
}
handle('championships',()=>{
  const options=championshipOptions()
  const group=types=>'<div class="stack">'+options.filter(o=>types.includes(o.kind)).map(contestRow).join('')+'</div>'
  const current=state&&careerFixture()
  layer('Jogar campeonato',
    (current?'<div class="stack">'+row('Na carreira · '+current.label,current.phase+' · '+clubInfo(current.homeId).short+' × '+clubInfo(current.awayId).short,'live','',icon('play'))+'</div>':'')+
    '<div class="competitionIntro"><span class="kicker">MODO LIVRE</span><h2>Escolha a competição</h2><p>Cada torneio guarda seu progresso neste aparelho. Sua carreira continua na mesma rodada.</p></div>'+
    title('Internacionais')+group(['continent','world'])+title('Copas nacionais')+group(['super','cup'])+title('Ligas')+group(['league'])+
    (state?title('Personalizados')+row('Clubes e seleções','Monte um torneio ou convoque sua seleção','cups','',icon('globe')):''))
})
handle('seriesSelect',key=>{
  series=readSeries(key)
  if(series)return seriesHome()
  seriesSetup(key)
})
function seriesSetup(key){
  const opt=competitionOption(key),initial=opt.ids.includes(state?.userClubId)?state.userClubId:opt.ids[0]
  const choices=ids=>Object.fromEntries(ids.map(id=>[id,knownTeam(id).name]).sort((a,b)=>a[1].localeCompare(b[1],'pt')))
  const replacing=!!readSeries(key)
  layer(opt.label,'<div id="pickBanner"></div>'+tip(modeLabel(opt)+' · Progresso separado da carreira.')+
    select('Seu clube','pickTeam',choices(opt.ids),initial)+'<div id="others"></div><div id="squadInfo"></div>'+
    (replacing?tip('Ao confirmar, a campanha anterior deste campeonato será substituída.'):'')+
    btn(replacing?'Substituir e começar':'Iniciar campeonato','newSeries',key,'btn-primary wide'),
    replacing?'seriesSelect':'championships',replacing?key:'')
  const change=()=>{
    const id=val('pickTeam'),c=displayTeam(id)
    const generated=!c.roster
    $('pickBanner').innerHTML=`<div class="competitionIntro teamIntro">${renderCrest(c,60)}
      <div><span class="kicker">${c.short}  /  ${c.c||getLeague(c.leagueId).country}</span><h2>${c.name}</h2></div></div>`
    $('squadInfo').innerHTML=generated?tip('Este clube tem elenco gerado para o campeonato.'):''
    if(opt.kind==='world'||opt.kind==='super'){
      const ids=opt.ids.filter(i=>i!==id&&(opt.kind==='world'||knownTeam(i).leagueId===c.leagueId))
      const defaults=['rma','fla','uc_psg','ext_boc'].filter(i=>ids.includes(i))
      const count=opt.kind==='world'?3:1
      $('others').innerHTML=Array.from({length:count},(_,i)=>select(count===1?'Adversário':'Participante '+(i+2),'opponent'+i,choices(ids),defaults[i]||ids[i])).join('')
    }
  }
  $('pickTeam').onchange=change;change()
}
handle('newSeries',key=>{
  const opponents=Array.from($('others').querySelectorAll('select'),c=>c.value)
  if(new Set(opponents).size!==opponents.length)return warn('Selecione adversários diferentes.')
  const s=makeSeries(key,val('pickTeam'),opponents)
  series=s
  saveSeries(s)
  seriesHome()
})
handle('chooseAgain',()=>seriesSetup(series.key))
function matchLine(a,b,r,id,career=false){
  const left=a&&clubInfo(a,career),right=b&&clubInfo(b,career)
  const text=r?.winnerId===a?'winLeft':r?.winnerId===b?'winRight':''
  return `<div class="tie ${a===id||b===id?'mine':''} ${text}"><span>${left?.name||'A definir'}</span><b>${scoreText(r)}</b><span>${right?.name||'A definir'}</span></div>`
}
function drawPanel(draw,id,career=false){
  const rounds=draw.format?draw.koRounds:draw.rounds
  return rounds.map(r=>title(r.name)+'<div class="drawBox">'+r.matches.map(m=>draw.format?
    matchLine(m.a?.id,m.b?.id,{homeGoals:m.gA,awayGoals:m.gB,pens:m.pens,winnerId:m.winner?.id},id,career):
    matchLine(m.homeId,m.awayId,m,id,career)).join('')+'</div>').join('')
}
function seriesTable(s){
  const cells=(id,p,i)=>`<div class="compLine ${id===s.team?'mine':''}"><small>${i+1}</small>${renderCrest(displayTeam(id),22)}<span>${knownTeam(id).name}</span><em>${p.p}</em><em>${p.gf-p.ga}</em><b>${p.pts}</b></div>`
  const table=(label,teams)=>title(label,'J　 SG　 PTS')+'<div class="drawBox">'+teams.join('')+'</div>'
  if(s.kind==='league')return table('Classificação',s.table.map((c,i)=>cells(c.id,c.stats,i)))
  if(s.kind!=='continent')return drawPanel(s.draw,s.team)
  const pools=continentalPools(s.draw)
  const results=pools.map(g=>table(g===s.draw?'Fase de liga':'Grupo '+g.name,sortContTable(g.teams).map((c,i)=>cells(c.id,c,i))))
  const mine=pools.findIndex(g=>g.teams.some(a=>a.id===s.team))
  const primary=results.splice(mine,1)[0]
  return drawPanel(s.draw,s.team)+primary+(results.length?'<details><summary>Outros grupos</summary>'+results.join('')+'</details>':'')
}
function seriesHome(){
  const s=series,f=seriesFixture(s),won=s.winner===s.team
  const selected=displayTeam(s.team)
  const top=f?matchBanner(displayTeam(f.homeId),displayTeam(f.awayId),f.phase)+
    '<div class="matchButtons">'+btn(icon('play',14)+' Acompanhar','seriesPlay','','btn-primary')+btn('Simular','seriesFast')+'</div>':
    '<div class="competitionIntro teamIntro">'+renderCrest(displayTeam(s.winner),58)+'<div><div class="kicker">'+(won?'VOCÊ É CAMPEÃO':'CAMPEÃO')+'</div><h2>'+knownTeam(s.winner).name+'</h2></div></div>'
  const last=s.log.at(-1)
  const verdict=!f&&s.kind!=='league'&&!won?' · Eliminado em '+last.phase:''
  layer(s.label,top+tip('Modo livre · '+selected.name+verdict)+
    (last?'<details open><summary>Seus jogos · '+s.log.length+'</summary>'+s.log.slice().reverse().map(r=>'<div class="roundCaption">'+r.phase+'</div>'+matchLine(r.homeId,r.awayId,r,s.team)).join('')+'</details>':'')+
    seriesTable(s)+btn('Nova campanha','chooseAgain','','btn-secondary wide')+btn('Voltar à lista','championships','','btn-secondary wide'),'championships')
  if(s.log.length>2)$('modalRoot').querySelector('details').open=false
}
handle('seriesHome',seriesHome)
handle('seriesPlay',()=>{
  const f=seriesFixture(series)
  const teams=fixtureTeams(f,false)
  teams.forEach(c=>c.controlled=c.id===series.team)
  kickoff(null,teams,f,true)
})
handle('seriesFast',()=>playFast(seriesFixture(series),false))
function submitSeries(m){
  if(m.recorded||!m.done)return
  const f=m.competition,res=settle(m,f.ko)
  if(!updateSeries(series,f,res))return
  m.recorded=true
  saveSeries(series)
  const won=series.winner===series.team
  const outcome=won?'Campeão':series.winner?(series.kind==='league'?'Liga encerrada':'Eliminado'):
    f.ko?'Classificado':series.draw?.koRounds.length?'Classificado para '+seriesFixture(series).phase:''
  matchReport({...record(m),competition:f.label,phase:f.phase,pens:res.pens,won,outcome},'seriesHome')
}

function careerGames(){
  const list=[],id=state.userClubId
  for(const e of seasonEvents()){
    const t=e.data
    if(e.cont&&t.groupRound<phaseLimit(t)){
      const group=continentalPools(t).find(g=>g.teams.some(c=>c.id===id))
      if(!group)continue
      for(let r=t.groupRound;r<phaseLimit(t);r++){
        const [a,b]=group.schedule[r].find(pair=>pair.some(i=>group.teams[i].id===id))
        list.push({key:e.key,label:e.label,due:contDates(t)[r],phase:'Rodada '+(r+1),
          homeId:group.teams[a].id,awayId:group.teams[b].id})
      }
    }else{
      const f=playable(e,id)
      if(f)list.push(f)
      else if(!e.cont&&t.currentRound===0&&t.rounds[0].name==='Preliminar'){
        const next=t.rounds[1].matches.find(m=>enters(m,id))
        if(next)list.push({...next,key:e.key,phase:'Oitavas',label:e.label,due:cupDates(t)[1]})
      }
    }
  }
  return list.sort((a,b)=>a.due-b.due)
}
function agendaRow(g,isNext=false){
  const home=g.homeId===state.userClubId
  const other=home?g.awayId:g.homeId,opp=other?kitInfo(other):null
  const time=g.key==='league'?roundDateStr(currentLeague(),g.due-1,state.totalRounds):
    g.due>=state.totalRounds?'Pós-temporada':'Depois da rodada '+g.due
  const match=`<div class="scheduleItem ${isNext?'mine':''}">${opp?renderCrest(opp,33):badgeFor(g.key)}<div><small>${g.label} · ${g.phase}</small>
    <b>${home?'Casa':'Fora'} · ${opp?.name||'Adversário a definir'}</b>
    <small>${isNext?'Próximo jogo da carreira':time}</small></div></div>`
  return match+(isNext?'<div class="matchButtons">'+btn('Acompanhar','live','','btn-primary')+btn('Simular','sim')+'</div>':'')
}
function agenda(){
  const upcoming=careerGames()
  for(let i=state.round;i<state.totalRounds;i++){
    const f=state.fixtures[i].find(m=>enters(m,state.userClubId))
    upcoming.push({...f,key:'league',label:currentLeague().name,phase:'Rodada '+(i+1),due:i+1})
  }
  upcoming.sort((a,b)=>a.due-b.due||Number(b.key==='league')-Number(a.key==='league'))
  return upcoming.length?'<div class="drawBox">'+upcoming.map((g,i)=>agendaRow(g,i===0)).join('')+'</div>':
    tip('Temporada concluída.')+btn('Encerrar temporada','end','','btn-primary wide')
}
function competitionPanel(key){
  const f=careerGames().find(item=>item.key===key),id=state.userClubId
  const pending=careerFixture()
  const data=key==='cup'?state.cup:state.continental.find(t=>t.id===key)
  if(!data)return ''
  const freeKey=key==='cup'?'cup-'+state.activeLeagueId:key
  const status=data.championId?'Campeão · '+clubInfo(data.championId).name:
    key!=='cup'&&!findContTeam(data,id)?'Seu clube não se classificou nesta temporada.':
      data.format==='swiss'&&data.koIdx===0&&data.top8Ids?.includes(id)?'Classificado diretamente para as oitavas.':'Seu clube encerrou a participação.'
  return '<div class="drawBox">'+(f?agendaRow(f,pending?.key===key):'<p class="statusNote">'+status+'</p>')+
    btn('Jogar no modo livre','seriesSelect',freeKey,'btn-secondary wide')+'</div>'
}
function continentalCalendar(t){
  const g=continentalPools(t).find(g=>g.teams.some(a=>a.id===state.userClubId))
  if(!g)return drawPanel(t,state.userClubId,true)
  const stages=g.schedule.map((pairs,i)=>{
    const j=pairs.findIndex(pair=>pair.some(n=>g.teams[n].id===state.userClubId))
    const [a,b]=pairs[j].map(n=>g.teams[n])
    const score=g.results[i]?.[j]
    const result=score?{homeGoals:score.gA,awayGoals:score.gB}:null
    return '<div class="roundCaption">Rodada '+(i+1)+' · Após a rodada '+contDates(t)[i]+' da liga</div>'+matchLine(a.id,b.id,result,state.userClubId,true)
  })
  return stages.join('')+drawPanel(t,state.userClubId,true)
}
function finalsCalendar(){
  const w=state.worldCups
  return ['super','world'].map(k=>{
    const cup=k==='super'?w.sc:w.finals
    const summary=k==='super'?w.supercopa:w.intercontinental
    const f=careerGames().find(g=>g.key===k)
    const content=cup?drawPanel(cup,state.userClubId,true):summary?tip('Campeão · '+summary.winner):
      tip(k==='super'?'Campeões da liga e da copa. Se o mesmo clube ganhar as duas, entra o vice da liga.':'Quatro clubes, com vagas para campeões da liga e dos torneios continentais.')
    return title(allNames[k])+(f?agendaRow(f,careerFixture()?.key===k):'')+content+btn('Jogar no modo livre','seriesSelect',k,'btn-secondary wide')
  }).join('')
}
