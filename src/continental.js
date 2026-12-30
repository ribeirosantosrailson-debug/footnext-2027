function mkContTeam(t) {
  return { ...t, id:cupId(t.id), p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
}

const cupId=id=>id==='int_it'?'intm':id==='fcb'?'bay':id
const continentLists={lib:LIBERTADORES_2027_TEAMS,sula:SUDAMERICANA_2027_TEAMS,ucl:UCL_2026_27_TEAMS}
const continentalTeams=Object.values(continentLists).flat().map(t=>({...t,id:cupId(t.id)}))
const knownTeam=id=>REAL_CLUBS.find(c=>c.id===id)||continentalTeams.find(c=>c.id===id)
function normalizeContinental(t){
  // Some older editions used different IDs for Inter and Bayern in the European draw.
  const fix=a=>{if(a)a.id=cupId(a.id)}
  if(t.teams)t.teams.forEach(fix)
  if(t.top8Ids)t.top8Ids=t.top8Ids.map(cupId)
  if(t.championId)t.championId=cupId(t.championId)
  for(const rd of t.koRounds||[])for(const m of rd.matches){fix(m.a);fix(m.b);fix(m.winner)}
  return t
}

function buildGroupTournament(id, name, icon, teamsList, prize) {
  const pool = [...teamsList].sort(() => Math.random() - 0.5);
  const groups = [];
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  for (let g = 0; g < 8; g++) {
    const ts = pool.slice(g * 4, g * 4 + 4).map(mkContTeam);
    // 6 matchdays for 4 teams
    const md = [
      [[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]],
      [[1, 0], [3, 2]], [[2, 0], [3, 1]], [[3, 0], [2, 1]],
    ];
    groups.push({ name: letters[g], teams: ts, schedule: md, results: [] });
  }
  return {
    id, name, icon, format: 'groups', prize,
    groups, groupRound: 0,
    koRounds: [], koIdx: 0, championId: null, championName: null,
  };
}

function buildUclTournament(list=UCL_2026_27_TEAMS) {
  const teams = list.map(mkContTeam);
  // Generate 8 matchdays of 18 pairings each (36 teams)
  const schedule = [];
  const idxs = teams.map((_, i) => i);
  for(let i=idxs.length-1;i>0;i--){
    const j=rand(0,i)
    ;[idxs[i],idxs[j]]=[idxs[j],idxs[i]]
  }
  // Eight different opponents and balanced venues, including the first seed.
  for (let r=0;r<8;r++){
    const pairs=[]
    for(let i=0;i<18;i++){
      const a=idxs[i],b=idxs[18+(i+r)%18]
      pairs.push(r%2?[b,a]:[a,b])
    }
    schedule.push(pairs)
  }
  return {
    id: 'ucl', name: 'Champions League 26/27', icon: '🌟', format: 'swiss', prize: 120000000,
    teams, schedule, results: [], groupRound: 0,
    koRounds: [], koIdx: 0, championId: null, championName: null,
  };
}

function buildContinentalForLeague(leagueId) {
  if (leagueId === 'br') {
    return [
      buildGroupTournament('lib', 'Libertadores 2027', '🏆', LIBERTADORES_2027_TEAMS, 110000000),
      buildGroupTournament('sula', 'Sul-Americana 2027', '🥈', SUDAMERICANA_2027_TEAMS, 45000000),
    ];
  }
  return [buildUclTournament()];
}

function sortContTable(arr) {
  return [...arr].sort((a, b) => (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)) || (b.gf - a.gf) || (b.w - a.w));
}

function findContTeam(t, id) {
  if (t.format === 'swiss') return t.teams.find((x) => x.id === id);
  for (const g of t.groups) {
    const f = g.teams.find((x) => x.id === id);
    if (f) return f;
  }
  return null;
}

// A draw advances exactly one matchday. Both the career and standalone modes use this path.
const phaseLimit=t=>t.format==='groups'?6:8
const continentalPools=t=>t.format==='groups'?t.groups:[t]
function continentalPair(t,id){
  if(t.championId)return null
  if(t.groupRound<phaseLimit(t)){
    for(const group of continentalPools(t)){
      for(const [i,j] of group.schedule[t.groupRound]){
        const a=group.teams[i], b=group.teams[j]
        if(a.id===id||b.id===id)return {homeId:a.id,awayId:b.id,ko:false}
      }
    }
  }else{
    const m=t.koRounds[t.koIdx]?.matches.find(m=>!m.played&&(m.a?.id===id||m.b?.id===id))
    if(m?.a&&m?.b)return {homeId:m.a.id,awayId:m.b.id,ko:true}
  }
  return null
}
function continentalRoundName(t){
  if(t.championId)return 'Encerrado'
  if(t.groupRound===phaseLimit(t))return t.koRounds[t.koIdx].name
  return (t.format==='swiss'?'Fase de liga':'Grupos')+' · '+(t.groupRound+1)+'/'+phaseLimit(t)
}
function startKnockouts(t){
  const draw=[]
  if(t.format==='groups'){
    const groups=t.groups.map(g=>sortContTable(g.teams))
    for(let i=0;i<8;i++)draw.push([groups[i][0],groups[7-i][1]])
  }else{
    const ranked=sortContTable(t.teams)
    t.top8Ids=ranked.slice(0,8).map(a=>a.id)
    for(let i=0;i<8;i++)draw.push([ranked[8+i],ranked[23-i]])
  }
  const stages=[['Oitavas',8],['Quartas',4],['Semifinal',2],['Final',1]]
  if(t.format==='swiss')stages.unshift(['Playoffs (9º–24º)',8])
  t.koRounds=stages.map(([name,size],r)=>({name,matches:Array.from({length:size},(_,i)=>({
    a:r?null:draw[i][0],b:r?null:draw[i][1],gA:null,gB:null,winner:null,played:false
  }))}))
  t.koIdx=0
}
function advanceContinental(t,resolve){
  if(t.championId)return
  if(t.groupRound<phaseLimit(t)){
    for(const g of continentalPools(t)){
      const results=g.schedule[t.groupRound].map(([i,j])=>{
        const a=g.teams[i],b=g.teams[j]
        const {homeGoals:gA,awayGoals:gB}=resolve(a.id,b.id,false)
        applyLeagueResult({stats:a},{stats:b},gA,gB)
        return {a:a.short,b:b.short,homeId:a.id,awayId:b.id,gA,gB}
      })
      g.results.push(results)
    }
    if(++t.groupRound===phaseLimit(t))startKnockouts(t)
    return
  }
  const rd=t.koRounds[t.koIdx]
  const winners=rd.matches.map(m=>{
    if(!m.played){
      const res=resolve(m.a.id,m.b.id,true)
      Object.assign(m,{gA:res.homeGoals,gB:res.awayGoals,pens:res.pens,winner:res.winnerId===m.a.id?m.a:m.b,played:true})
    }
    return m.winner
  })
  const next=t.koRounds[t.koIdx+1]
  if(!next){
    t.championId=winners[0].id;t.championName=winners[0].name
    return
  }
  const playOff=t.format==='swiss'&&t.koIdx===0
  next.matches.forEach((match,i)=>{
    match.a=playOff?findContTeam(t,t.top8Ids[i]):winners[2*i]
    match.b=playOff?winners[7-i]:winners[2*i+1]
  })
  t.koIdx++
}
