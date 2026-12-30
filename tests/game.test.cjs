const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const parts='world continental base saves storage career engine competitions season'.split(' ')
const code=parts.map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
function game(seed=6254){
  const callbacks={},data=new Map()
  const math=Object.create(Math)
  math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const ctx=vm.createContext({assert,Math:math,window:{},closeLayer(){},renderApp(){},
    document:{getElementById:id=>({addEventListener:(e,fn)=>{callbacks[id]=fn},classList:{add(){},remove(){}}})},
    localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},callbacks})
  vm.runInContext(code+`
    showToast=()=>{}
    function setup(id='br'){
      state=upgrade(newSeasonState(id,REAL_CLUBS.find(c=>c.leagueId===id).id))
      state.rules.sacking=false
    }
    function runSeason(){
      const count=state.totalRounds
      for(let n=0;n<count;n++){
        while(careerFixture())playFast(careerFixture())
        const f=roundFixture()
        quickRound(f)
        assert.equal(state.round,n+1)
        assert.equal(state.lastMatch.stats[0].goals,f.homeGoals)
        assert.equal(state.lastMatch.stats[1].goals,f.awayGoals)
        assert.equal(sum(state.lastMatch.stats,s=>s.ball),90)
        assert(state.lastMatch.stats.every(s=>Number.isFinite(s.xg)&&s.shots>=s.on&&s.on>=s.goals))
      }
      for(const l of LEAGUES){
        const clubs=state.clubs.filter(c=>c.leagueId===l.id)
        assert.equal(sum(clubs,c=>c.stats.gf),sum(clubs,c=>c.stats.ga))
        for(const c of clubs){
          assert.equal(c.stats.p,2*(clubs.length-1),l.id+' · '+c.id)
          assert.equal(c.stats.pts,3*c.stats.w+c.stats.d)
          assert(Number.isFinite(c.cash))
          assert(c.players.every(p=>Number.isFinite(p.ovr+p.stamina+p.salary+p.morale+p.goals)))
        }
      }
      while(careerFixture())playFast(careerFixture())
      const season=state.season
      openSeasonEndModal()
      openSeasonEndModal()
      assert.equal(state.history.length,season)
      assert(state.worldCups.supercopa)
      callbacks.nextSeasonBtn()
      assert.equal(state.season,season+1)
      assert.equal(state.round,0)
      state=validateCareer(unpack(pack(state)))
      assert(state.clubs.every(c=>lineup(c).length===11))
    }
  `,ctx)
  return expr=>vm.runInContext(expr,ctx,{timeout:90000})
}
test('116 clubes, seis ligas e calendário com ida e volta',()=>{
  game()(`setup()
    assert.equal(state.clubs.length,116)
    assert.equal(LEAGUES.length,6)
    for(const l of LEAGUES){
      const ids=state.clubs.filter(c=>c.leagueId===l.id).map(c=>c.id)
      const matches=buildRoundRobin(ids).flat()
      assert.equal(new Set(matches.map(f=>f.homeId+'-'+f.awayId)).size,ids.length*(ids.length-1))
    }`)
})
test('quatro slots, recuperação, migração v6 e rejeição de dados incompletos',()=>{
  game()(`setup()
    const old=newSeasonState('br','fla')
    old.version=6
    state=validateCareer(readJSON(JSON.stringify(old)))
    assert.equal(state.version,7)
    assert(checkpoint())
    for(const k of SAVE_SLOT_IDS){assert(saveGame(k));assert.equal(loadSlot(k).userClubId,'fla')}
    assert(localStorage.getItem(STORAGE_KEY).length+localStorage.getItem(BACKUP).length<5000000)
    assert.throws(()=>validateCareer({version:7,clubs:[]}))
    assert.throws(()=>readJSON('{"__proto__": {}}'))
    old.fixtures[0][0].homeId='INVALID'
    assert.throws(()=>validateCareer(old))
    assert.equal(loadGame().userClubId,'fla')`)
})
test('mudança de país mantém resultados, rodadas e histórico',()=>{
  game()(`setup()
    for(let n=0;n<6;n++){while(careerFixture())playFast(careerFixture());quickRound(roundFixture())}
    const old=userClub(), score=JSON.stringify(old.stats)
    changeClub(state.clubs.find(c=>c.leagueId==='fr'))
    assert.equal(state.round,userClub().stats.p)
    changeClub(old)
    assert.equal(JSON.stringify(userClub().stats),score)
    assert.equal(state.round,6)
    assert.equal(state.fixtures.flat().filter(f=>f.played).length,60)
    assert.equal(state.career.length,3)`)
})
test('modo interativo e resultado idempotente',()=>{
  game()(`setup()
    const f=roundFixture(),m=newMatch(getClub(f.homeId),getClub(f.awayId),f)
    while(!m.done){
      advanceMinute(m,true)
      if(m.shot){finishChance(m,1);m.done=m.time>=m.end}
    }
    assert(m.penaltyShown)
    commitRound(m);commitRound(m)
    assert.equal(state.round,1)
    assert.equal(userClub().stats.p,1)`)
})
for(const league of ['br','en','es','it','de','fr']){
  test('temporada completa · '+league,()=>{
    game(951+league.charCodeAt(0))("setup('"+league+"');runSeason()"+(league==='br'?';runSeason();runSeason()':''))
  })
}

test('17 campeonatos completos com progresso independente e sem alterar a carreira',()=>{
  game()(`setup()
    const before=pack(state)
    const all=championshipOptions()
    assert.equal(all.length,17)
    for(const opt of all){
      const team=opt.kind==='continent'?opt.ids.at(-1):opt.ids[0]
      const opponents=opt.key==='world'?['ext_boc','rma','ars']:opt.key==='super'?['pal']:[]
      let s=makeSeries(opt.key,team,opponents)
      for(let step=0;step<40&&!s.winner;step++){
        const f=seriesFixture(s)
        assert(enters(f,team))
        const clubs=fixtureTeams(f,false)
        assert(clubs.every(c=>lineup(c).length===11))
        const home=team===f.homeId
        const win=scoreResult(f.homeId,f.awayId,home?2:0,home?0:2,f.ko)
        assert(updateSeries(s,f,win))
        assert(!updateSeries(s,f,win))
        assert(saveSeries(s))
        s=readSeries(opt.key)
        assert(s)
      }
      assert.equal(s.winner,team,opt.key)
      if(opt.kind==='league'){
        assert.equal(s.log.length,2*(opt.ids.length-1))
        assert(s.table.every(c=>c.stats.p===s.log.length))
      }
      if(opt.kind==='continent'){
        assert(s.log.length>=10)
        for(const pool of continentalPools(s.draw))assert(pool.teams.every(t=>t.p===phaseLimit(s.draw)))
      }
    }
    assert.equal(pack(state),before)
    assert(all.every(opt=>readSeries(opt.key).winner))`)
})
test('mata-mata empatado, fim antecipado e cobranças alternadas',()=>{
  game()(`
    const s=shootout()
    s.attempts=[[true,true,true],[false,false]]
    s.goals=[3,0];s.side=1
    Math.random=()=>.99
    takePenalty(s)
    assert.equal(s.done,true)
    const sudden=shootout()
    sudden.attempts=[Array(5).fill(true),Array(5).fill(true)]
    sudden.goals=[5,5]
    takePenalty(sudden)
    assert(!sudden.done)
    Math.random=()=>.02
    takePenalty(sudden)
    assert(sudden.done)
    assert.equal(scoreResult('a','b',2,2,true,sudden.goals).winnerId,'b')
    assert.equal(scoreResult('a','b',2,2,false).winnerId,null)`)
})
test('duas copas na mesma data, títulos distintos, premiação única e finais jogáveis',()=>{
  game()(`setup()
    state.round=state.totalRounds
    state.cup=buildCupBracket(['fla','pal'])
    const seen=new Set()
    userClub().stats.pts=120
    syncSchedule()
    const stats=JSON.stringify(userClub().stats)
    for(let i=0;i<25&&careerFixture();i++){
      const f=careerFixture()
      seen.add(f.key)
      assert(enters(f,'fla'))
      state=validateCareer(unpack(pack(state)))
      assert(sameFixture(careerFixture(),f))
      const m=newMatch(...fixtureTeams(f,true),null,true)
      m.competition=f;m.controlled=f.homeId==='fla'?0:1
      m.stats[m.controlled].goals=5
      m.done=true
      assert(submitCareerCup(m))
      const cash=userClub().cash
      assert(!submitCareerCup(m))
      assert.equal(userClub().cash,cash)
      assert.equal(JSON.stringify(userClub().stats),stats)
    }
    for(const key of ['cup','lib','super','world'])assert(seen.has(key),key)
    assert.equal(state.trophies.length,4)
    assert.equal(state.worldCups.intercontinental.winner,userClub().name)
    assert.equal(state.continental[0].championId,'fla')
    assert.equal(state.cup.championId,'fla')`)
})
test('Inter e Bayern em saves antigos, eliminação e acesso direto às oitavas',()=>{
  game()(`setup('de')
    const t=state.continental[0]
    t.teams.find(p=>p.id==='bay').id='fcb'
    t.teams.find(p=>p.id==='intm').id='int_it'
    normalizeContinental(t)
    for(let i=0;i<36;i++){
      const games=t.schedule.flat().filter(p=>p.includes(i))
      assert.equal(games.filter(p=>p[0]===i).length,4)
      assert.equal(new Set(games.map(p=>p[0]===i?p[1]:p[0])).size,8)
    }
    assert(findContTeam(t,'bay')&&findContTeam(t,'intm'))
    const s=makeSeries('ucl','bay')
    for(let i=0;i<8;i++){
      const f=seriesFixture(s)
      updateSeries(s,f,scoreResult(f.homeId,f.awayId,f.homeId==='bay'?6:0,f.awayId==='bay'?6:0,false))
    }
    const f=seriesFixture(s)
    assert.equal(f.phase,'Oitavas')
    updateSeries(s,f,scoreResult(f.homeId,f.awayId,0,0,true,f.homeId==='bay'?[3,4]:[5,3]))
    assert(s.winner&&s.winner!=='bay')
    assert(!seriesFixture(s))`)
})
