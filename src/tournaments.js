const nationNames=Object.fromEntries(LEAGUES.map(l=>[l.id,l.country]))
const national=Object.keys(nationNames)
function nationalSquad(nation){
  const lg=getLeague(nation)
  const palette={br:['#ffdf35','#248046'],en:['#ffffff','#ca233b'],it:['#2380fa','#fff'],fr:['#192584','#e73751'],de:['#ffffff','#111111'],es:['#db2323','#ffd132']}[nation]
  const c={id:'nt-'+nation,short:lg.short,name:lg.country,formation:'4-3-3',primary:palette[0],secondary:palette[1],style:'solid',players:[],mentality:'balanced',tacticStyle:'balanced'}
  const pool=state.clubs.flatMap(cl=>cl.players.filter(p=>p.nation===nation&&canPlay(p))).sort((a,b)=>b.ovr-a.ovr)
  for(const pos of positions){
    const chosen=pool.filter(p=>p.pos===pos).slice(0,{GOL:2,ZAG:7,MEI:7,ATA:5}[pos])
    c.players.push(...structuredClone(chosen))
  }
  prepareClub(c);autoPickStarters(c);return c
}
function cupClubs(){
  const t=state.tournament
  return t.kind==='nations'?national.filter(n=>t.ids.includes(n)).map(n=>nationalSquad(n)):t.ids.map(id=>structuredClone(getClub(id)))
}
handle('cups',()=>{
  const t=state.tournament
  layer('Competições', row('Jogar campeonato','Ligas, copas e torneios internacionais','championships')+(t?row(t.name,t.winner?'Campeão · '+t.winner:'Rodada '+(t.round+1),'cup'):'')+
    row('Criar campeonato','Clubes, participantes, calendário e prêmio','cupSetup','clubs')+
    row('Assumir uma seleção','Convoque e dispute a Copa das Nações','cupSetup','nations')+
    tip('Campeonatos paralelos usam uma cópia dos elencos a cada rodada. Não há desgaste no calendário principal. Um novo campeonato substitui o anterior.'))
})
handle('cupSetup',kind=>{
  const nations=kind==='nations'
  const namePool=nations?nationNames:clubNames()
  layer(nations?'Copa das Nações':'Criar campeonato',input('Nome','cupName',nations?'Copa das Nações':'Copa do Vale')+
    select('Comandar','captainId',namePool,nations?'br':state.userClubId)+
    grid(select('Formato','legs',{1:'Turno',2:'Ida e volta'},1),number('Prêmio em R$','prize',5000000,0,100000000))+
    input('Primeira rodada','date','2027-06-01','date')+number('Intervalo em dias','days',7,1,31)+
    title('Adversários','3 ou 5 diferentes')+tip('Apenas os três primeiros são obrigatórios.')+
    [0,1,2,3,4].map((k,i)=>select('Adversário '+(i+1),'opp'+i,{'':'Nenhum',...namePool},i<3?Object.keys(namePool).filter(id=>id!==(nations?'br':state.userClubId))[i]:'')).join('')+
    btn('Criar torneio','createCup',kind,'btn-primary wide'),'cups')
})
handle('createCup',kind=>{
  const ids=[val('captainId'),...[0,1,2,3,4].map(i=>val('opp'+i))].filter(Boolean)
  if(![4,6].includes(ids.length)||new Set(ids).size!==ids.length)return warn('Selecione quatro ou seis equipes diferentes.')
  if(!val('date')||!val('cupName'))return warn('Informe o nome e a data.')
  if(!checkpoint())return
  const fixtures=buildRoundRobin(ids).slice(0,(ids.length-1)*Number(val('legs')))
  state.tournament={kind,ids,name:val('cupName'),round:0,fixtures,prize:num('prize'),date:val('date'),days:num('days'),points:ids.map(id=>({id,pts:0,gd:0})),squad:null}
  saveGame();actions.get('cup')()
})
function tourTeams(){
  const t=state.tournament
  const teams=cupClubs()
  for(const c of teams){
    if(c.id.startsWith('nt-'))c.id=c.id.slice(3)
    c.controlled=c.id===t.ids[0]
    if(c.controlled&&t.squad){
      c.players=t.squad.map(id=>state.clubs.flatMap(a=>a.players).find(p=>p.id===id)).filter(Boolean).map(p=>structuredClone(p))
      if(c.players.filter(canPlay).length<11)c.players=nationalSquad(c.id).players
      autoPickStarters(c)
    }
  }
  return teams
}
handle('cup',()=>{
  const t=state.tournament
  if(!t)return actions.get('cups')()
  const teams=tourTeams()
  const team=id=>teams.find(c=>c.id===id)
  const fx=t.fixtures[t.round]?.find(f=>[f.homeId,f.awayId].includes(t.ids[0]))
  const dates=t.fixtures.map((round,i)=>{
    const d=new Date(t.date+'T12:00:00');d.setDate(d.getDate()+i*t.days)
    const f=round.find(m=>[m.homeId,m.awayId].includes(t.ids[0]))
    return table(d.toLocaleDateString('pt-BR'),team(f.homeId).short+' '+(f.played?f.homeGoals+' × '+f.awayGoals:' × ')+' '+team(f.awayId).short)
  })
  layer(t.name,(t.winner?tip('Campeão · '+t.winner):matchBanner(team(fx.homeId),team(fx.awayId),'Rodada '+(t.round+1))+
    grid(btn('Acompanhar','cupPlay','','btn-primary'),btn('Simular','cupQuick'))+
    (t.kind==='nations'?btn('Convocação','call','','btn-secondary wide'):'') )+
    title('Classificação','Pontos / saldo')+t.points.map(p=>table(team(p.id).name,p.pts+' / '+p.gd)).join('')+
    title('Calendário',formatMoney(t.prize))+dates.join(''),'cups')
  if(fx){
    handle('cupPlay',()=>kickoff(null,[team(fx.homeId),team(fx.awayId)]))
    handle('cupQuick',()=>{
      const m=newMatch(team(fx.homeId),team(fx.awayId),null,true)
      while(!m.done)advanceMinute(m)
      tournamentResult(m)
    })
  }
})
handle('call',()=>{
  const t=state.tournament,n=t.ids[0],roster=t.squad||nationalSquad(n).players.map(p=>p.id)
  const pool=state.clubs.flatMap(c=>c.players).filter(p=>p.nation===n&&canPlay(p)).sort((a,b)=>b.ovr-a.ovr)
  layer('Convocação',tip('Escolha de 11 a 23 atletas, com ao menos um goleiro.')+btn('Confirmar lista','callSave','','btn-primary wide')+
    pool.map(p=>check(p.pos+' · '+p.name+' ('+p.ovr+')','nt-'+p.id,roster.includes(p.id))).join(''),'cup')
  handle('callSave',()=>{
    const selected=pool.filter(p=>$('nt-'+p.id).checked)
    if(selected.length<11||selected.length>23||!selected.some(p=>p.pos==='GOL'))return warn('Confira o tamanho da convocação e os goleiros.')
    t.squad=selected.map(p=>p.id);saveGame();actions.get('cup')()
  })
})
function tournamentResult(m){
  const t=state.tournament,teams=tourTeams(),team=id=>teams.find(c=>c.id===id)
  const rows=t.fixtures[t.round]
  if(!rows)return
  for(const f of rows){
    const h=team(f.homeId),a=team(f.awayId)
    const {homeGoals,awayGoals}=h.controlled||a.controlled?settle(m):simulateMatchInstant(h,a)
    Object.assign(f,{homeGoals,awayGoals,played:true})
    for(const id of [f.homeId,f.awayId]){
      const p=t.points.find(k=>k.id===id),d=(homeGoals-awayGoals)*(id===f.homeId?1:-1)
      p.pts+=d===0?1:d>0?3:0;p.gd+=d
    }
  }
  t.points.sort((a,b)=>b.pts-a.pts||b.gd-a.gd||a.id.localeCompare(b.id))
  if(++t.round===t.fixtures.length){
    const win=team(t.points[0].id);t.winner=win.name
    if(t.kind==='clubs')getClub(win.id).cash+=t.prize
    if(win.controlled){
      celebrate()
      if(t.kind==='nations')userClub().cash+=t.prize
      state.trophies.push({season:state.season,name:t.name+' · '+win.name})
    }
  }
  saveGame();renderApp();actions.get('cup')()
}
