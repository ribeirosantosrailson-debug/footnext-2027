const glyphs={
  home:'M3 10 12 3l9 7v10h-6v-7H9v7H3Z',
  squad:'M8 4 3 6l-2 6 5 1v8h12v-8l5-1-2-6-5-2c0 5-8 5-8 0Z',
  league:'M7 3h10v6a5 5 0 1 1-10 0ZM7 5H3v2q0 5 5 5M17 5h4v2q0 5-5 5M12 14v6m-5 1h10',
  market:'M3 7h17l-4-4m5 14H4l4 4',
  club:'M3 8q9-6 18 0v10q-9 6-18 0ZM3 8q9 5 18 0M7 14v5m5-4v6m5-7v5',
  save:'M4 3h13l4 4v14H3V3ZM8 3v6h8V3M7 21v-7h10v7',
  adjust:'M3 5h18M3 12h18M3 19h18M7 3v4m9 3v4m-6 3v4',
  settings:'M10 3h4l1 2 3-1 3 4-2 3v2l2 3-3 4-3-1-1 2h-4l-1-2-3 1-3-4 2-3v-2L3 8l3-4 3 1ZM16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
  next:'m9 5 7 7-7 7',back:'m15 5-7 7 7 7',x:'M6 6l12 12M6 18 18 6',
  play:'M6 4v16l14-8Z',bolt:'M13 2 4 14h7l-1 8 10-13h-8Z',
  plan:'M3 3h18v18H3ZM3 12h18M8 3v4h8V3m-8 18v-4h8v4',plus:'M12 4v16M4 12h16',
  trend:'M3 18 10 11l4 4 7-10m-6 0h6v6',globe:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18'
}
function icon(name,size=20){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`
}
const logo=`<svg width="34" height="32" viewBox="0 0 54 46"><path fill="var(--mint)" d="M13 2H54L45 12H9ZM7 17H39L31 27H18L12 44H0Z"/><path fill="white" d="M36 28H46L41 43H30Z"/></svg>`
const flag=id=>`<div class="flag ${id}"></div>`
function updateHeader(){
  const c=state&&userClub()
  $('headerCrest').innerHTML=c?renderCrest(c,32):logo
  $('headerTitle').textContent=c?c.name:'FootNext 2027'
  $('headerSubtitle').textContent=c?currentLeague().short+'   /   '+formatMoney(c.cash):'WORLD EDITION'
  $('modMenuBtn').classList.toggle('hidden',!state)
  $('bottomNav').classList.toggle('hidden',!state)
  $('headerSeasonBadge').textContent=state?'T'+state.season:''
  $('headerSeasonBadge').classList.toggle('hidden',!state)
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.toggle('active',uiState.tab===b.dataset.tab))
  document.body.dataset.theme=state?.settings.theme||'Menta'
  document.body.dataset.quality=state?.settings.graphics||'Médio'
}
function renderSetup(){
  const l=uiState.setupLeagueId&&getLeague(uiState.setupLeagueId)
  const latest=getMostRecentSlot()
  const clubs=REAL_CLUBS.filter(c=>c.leagueId===l?.id)
  $('mainContent').innerHTML=l?
    `<div class="line section">${btn(icon('back',15)+' Ligas','selectLeague')}${flag(l.id)}<b>${l.name}</b></div>
    <h1>Escolha o clube</h1>${tip(l.calendarText+' · '+clubs.length+' clubes · '+l.cupName)}
    ${btn(icon('plus')+' Criar clube','create',l.id,'btn-primary wide')}
    <div class="clubList">${clubs.map(c=>`<button class="row team" data-pick-club="${c.id}" ${act('start',c.id)}>${renderCrest(c,39)}
    <div><b>${c.name}</b><small>${c.formation} · ${formatMoney(c.cash,l)}</small><small>${c.stadium} · ${c.capacity.toLocaleString('pt-BR')}</small></div><strong>${c.prestige}</strong></button>`).join('')}</div>`:
    `<div class="poster"><div class="kicker"><i></i> TEMPORADA 2027</div>
      <h1>FOOT<span>NEXT</span></h1><div class="posterBar">${LEAGUES.length} LIGAS<i></i>${REAL_CLUBS.length} CLUBES</div></div>
      ${btn(icon('league')+' Jogar campeonato','championships','','btn-secondary wide freeLaunch')}
      ${latest?row('Continuar · '+latest.entry.clubName,'Rodada '+latest.entry.round+' · '+latest.entry.savedLabel,'continue') : ''}
      ${title('Escolha sua liga','NOVA CARREIRA')}
      <div class="leagues">${LEAGUES.map(lg=>`<button class="row" data-pick-league="${lg.id}" ${act('selectLeague',lg.id)}>${flag(lg.id)}
        <div><b>${lg.name}</b><small>${lg.country} · ${REAL_CLUBS.filter(c=>c.leagueId===lg.id).length} clubes</small></div>${icon('next',17)}</button>`).join('')}</div>
      ${btn(icon('plus')+' Criar meu clube','create','br','btn-primary wide')}
      ${btn('Minhas carreiras','saves','','btn-secondary wide')}<div class="build">FOOTNEXT  /  ${VERSION}</div>`
}
function matchBanner(h,a,label){
  return `<div class="banner"><div class="kicker">${label}</div><div class="matchup">
    <div>${renderCrest(h,55)}<b>${h.name}</b></div><strong>×</strong><div>${renderCrest(a,55)}<b>${a.name}</b></div></div></div>`
}
function renderHome(){
  const c=userClub(),lg=currentLeague(),cup=careerFixture(),f=cup||roundFixture()
  const h=f&&kitInfo(f.homeId),a=f&&kitInfo(f.awayId)
  const pos=getStandings().indexOf(c)+1, opp=h===c?a:h
  const exp=c.players.filter(p=>p.contract<=1).length
  const hurt=c.players.filter(p=>!canPlay(p)).length
  const need=state.incomingOffers.length
  const form=getRecentForm(c.id)
  $('mainContent').innerHTML=`<div class="line topline"><div class="kicker"><i></i> ${f?'PRÓXIMO JOGO':'FIM DA TEMPORADA'}</div><b>${cup?cup.phase:f?roundDateStr(lg,state.round,state.totalRounds):'T'+state.season}</b></div>
    ${f?`<div class="fixture">${matchBanner(h,a,cup?cup.label:lg.name+'  /  RODADA '+(state.round+1))}
      <div class="venue">${h.stadium||'Arena '+h.name}${cup?.ko?' · Mata-mata':''}</div><div class="matchButtons"><button id="playMatchBtn" class="action btn-primary" data-fn="live">${icon('play',16)} Acompanhar</button>
      <button id="simRoundBtn" class="action btn-secondary" data-fn="sim">${icon('bolt',16)} Simular</button></div></div>`:
      `<div class="feature story"><h2>${pos}º na ${lg.name}</h2>${btn('Encerrar temporada','end','','btn-primary wide')}</div>`}
    <div class="summary">${[['Posição',c.stats.p?pos+'º':'—'],['Pontos',c.stats.pts],['Força',calcTeamOvr(c)],['Torcida',c.fans+'%']].map(([k,v])=>`<div><strong>${v}</strong><span>${k}</span></div>`).join('')}</div>
    <div class="shortcuts">${[['plan','Tática','plan'],['squad','Escalação','nav','squad/pitch'],['trend','Planejar','planner'],['league','Legado','legacy']].map(([i,n,k,v])=>btn(icon(i)+n,k,v,'tool')).join('')}</div>
    <div class="stack">${row('Jogar campeonato','Ligas, copas, Libertadores, Champions e Mundial','championships','',icon('league'))}</div>
    ${title('Central do treinador',form.map(v=>'<i class="form '+v+'">'+v+'</i>').join(''))}
    <div class="stack">${row('Parecer do auxiliar',recommendation(c),'planner','',icon('trend'))}
    ${need?row(need+' proposta(s) de compra','Revisar antes que expirem','nav','market/offers',icon('market')):''}
    ${hurt||exp?row('Situação do elenco',hurt+' indisponíveis · '+exp+' contratos no último ano','planner','',icon('squad')):''}
    ${opp?row('Analisar '+opp.name,(opp.formation||'4-3-3')+' · Força '+(opp.players?calcTeamOvr(opp):opp.ovr),'opponent',opp.id,renderCrest(opp,22)):''}
    ${state.jobOffers.length?row('Convites de trabalho',state.jobOffers.length+' em aberto','nav','club'):''}
    ${row('Diretoria · '+state.board.confidence+'%',state.board.target+' · '+state.board.lastMsg,'nav','club',icon('club'))}
    ${state.lastMatch?row('Último jogo',state.lastMatch.a+' '+state.lastMatch.stats[0].goals+' × '+state.lastMatch.stats[1].goals+' '+state.lastMatch.b+' · Ver relatório','report','',icon('play')):''}</div>
    ${state.pressQuestion?title('Coletiva')+'<div class="stack">'+tip(state.pressQuestion.q)+state.pressQuestion.opts.map((o,i)=>btn(o.label,'answer',i,'btn-secondary wide')).join('')+'</div>':''}
    ${title('Notícias',lg.short)}
    <div class="stack">${state.news.slice(0,6).map(n=>'<p class="storyLine">'+n.replace(/^\\S+ /u,x=>x.trim().length<=3&&x.codePointAt(0)>255?'':x)+'</p>').join('')}</div>
    ${row('Competições paralelas',state.tournament?.name||'Clubes e seleções','cups','',icon('globe'))}`
}
const tabActions={
  squad:[['Táticas','plan'],['Planejador e vestiário','planner']],
  league:[['Outras ligas','world'],['Copas e seleções','cups']],
  club:[['Estrutura','campus'],['Legado','legacy'],['Mods','mod']],
  market:[['Olheiros','scouts'],['Negociar','nav','market/clubs']]
}
function toolsForTab(){
  return title(({squad:'Elenco',league:'Competições',club:'Meu clube',market:'Mercado'})[uiState.tab],'T'+state.season)+
    (uiState.tab==='league'?btn(icon('league')+' Jogar campeonato','championships','','btn-primary wide freeLaunch'):'')+
    '<div class="toolbar tools">'+tabActions[uiState.tab].map(a=>btn(...a)).join('')+'</div>'
}
handle('world',()=>layer('Panorama mundial',LEAGUES.map(l=>{
  const teams=state.clubs.filter(c=>c.leagueId===l.id).sort((a,b)=>b.stats.pts-a.stats.pts||(b.stats.gf-b.stats.ga)-(a.stats.gf-a.stats.ga))
  return `<details><summary>${l.name} · ${teams[0]?.short||'—'}</summary>${btn('Jogar esta liga','seriesSelect','league-'+l.id,'btn-primary wide')}${teams.map((c,i)=>table((i+1)+' · '+c.name,c.stats.pts+' pts / '+c.stats.p+' J')).join('')}</details>`
}).join('')))
handle('opponent',id=>{
  const c=getClub(id),n=userClub().buildings.data
  if(!c){
    const visit=matchClub(id,false)
    return layer(visit.name,table('Força',calcTeamOvr(visit))+table('Formação',visit.formation)+tip('Elenco simulado para o torneio.')+lineup(visit).map(p=>table(p.pos+' · '+p.name,p.ovr)).join('')+btn('Preparar equipe','plan','','btn-primary wide'))
  }
  layer(c.name,table('Estádio',c.stadium)+table('Técnico',c.coach)+table('Torcida',getClubMeta(id).f)+
    table('Estilo',getClubMeta(id).p)+table('Formação',c.formation)+table('Mentalidade',MENTALITY_LABELS[c.mentality])+
    (n>=2?positions.map(pos=>table(pos,Math.round(mean(lineup(c).filter(p=>p.pos===pos),p=>p.ovr)))).join(''):tip('Evolua a análise para ver a força de cada setor.'))+
    (n>=3?table('Linha defensiva',['Baixa','Média','Alta'][c.plan.line]):'')+
    (n>=4?table('Ritmo',['Baixo','Médio','Alto'][c.plan.pace]):'')+
    (n>=5?lineup(c).map(p=>table(p.name,p.stamina+'%')).join(''):'')+btn('Preparar equipe','plan','','btn-primary wide'))
})
handle('selectLeague',v=>{uiState.setupLeagueId=v||null;window.scrollTo(0,0);renderApp()})
handle('continue',()=>{const g=loadGame();if(g)activate(g)})
handle('start',id=>{state=upgrade(newSeasonState(uiState.setupLeagueId,id));SFX.whistle();activate(state)})
handle('live',playPending)
handle('sim',quickPending)
handle('end',openSeasonEndModal)
handle('answer',i=>{
  const a=state.pressQuestion.opts[i]
  userClub().players.forEach(p=>p.morale=clamp(p.morale+a.morale,1,100))
  state.board.confidence=clamp(state.board.confidence+a.conf,5,100)
  state.pressQuestion=null;addNews(a.log);saved(a.log)
})
function renderApp(){
  updateHeader();updateMarketBadge()
  if(!state)return renderSetup()
  prepareClub(userClub())
  syncSchedule()
  ;({home:renderHome,squad:renderSquad,market:renderMarket,club:renderClub,league:renderLeague})[uiState.tab]()
  if(state.sacked)openSackedModal()
}
