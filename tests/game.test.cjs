const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const parts='world continental base saves storage career engine season'.split(' ')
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
    for(let n=0;n<6;n++)quickRound(roundFixture())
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
