// Both live and simulated games advance this same model. Match events own all player statistics.
const blankStats=()=>({ball:0,shots:0,on:0,xg:0,offs:0,cards:0,lanes:[0,0,0],goals:0})
function newMatch(home,away,fixture=null,special=false){
  const clubs=[home,away]
  const stats=clubs.map(blankStats)
  return {clubs,stats,fixture,special,time:0,end:(state?.rules||defaults).minutes,side:0,events:[],chances:[],minutes:{},ratings:{},off:[],changes:0,
    speed:(state?.rules||defaults).speed,paused:false,shot:null,done:false,penaltyShown:false,goalFrame:null,trail:[],cam:0,ball:[.5,.5],target:[.5,.5],
    controlled:(special?home.controlled:home.id===state.userClubId)?0:1}
}
function strength(c,m){
  const list=lineup(c)
  const quality=mean(list,p=>p.ovr*.82+p.stamina*.12+p.morale*.06+((p.relation??60)-60)*.03)
  const plan=c.plan, style=TACTIC_STYLES[c.tacticStyle]||TACTIC_STYLES.balanced
  const mentality={defensive:-1,offensive:1,balanced:0}[c.mentality]||0
  const depth=mean(list,p=>p.role==='attack'?1:p.role==='defend'?-1:0)
  const leadership=list.find(p=>p.id===plan.captain)?.trait==='Líder'?1.2:0
  const fatigue=(m.time/m.end)*(plan.press+plan.pace)*1.3
  const edge=(m.special?c===m.clubs[m.controlled]:c.id===state.userClubId)?-(state?.rules||defaults).difficulty*4:0
  const power=quality+edge+leadership-fatigue-(11-list.length)*3
  return {attack:power+style.atk*8+mentality*2+depth*4+(plan.pace-1)*1.3,
    defense:power+style.def*9-mentality*2-depth*4-(plan.line-1)*1.3,
    control:power+(plan.press-1)*2.8+(plan.line-1)*1.7+(c.tacticStyle==='possession'?5:0)+
      (FORMATIONS[c.formation].MEI-4)*1.3+(1-plan.pace)*1.5}
}
function event(m,type,label,side=m.side){
  m.events.unshift({min:m.time,type,label,side})
}
function finishChance(m,direction=null){
  const {side,shooter,passer,xg,kind,at}=m.shot
  const st=m.stats[side], other=m.clubs[1-side]
  const keeper=lineup(other).find(p=>p.pos==='GOL')
  m.shot=null
  const dive=rand(0,2),manual=direction!==null
  const chance=xg===0?0:clamp((xg+(shooter.ovr-78)*.0015-((keeper?.ovr||55)-78)*.0015)*(manual?(dive===direction?.27:1.36):1),.01,.98)
  const goal=Math.random()<chance
  st.xg+=xg;st.shots++
  const hit=goal||Math.random()<.38
  if(hit)st.on++
  const end=[side?.015:.985,.5+((direction??rand(0,2))-1)*.045]
  const verdict=goal?'Gol':hit?'Defesa':Math.random()<.15?'Na trave':'Para fora'
  if(!hit)end[1]=.59
  m.target=end
  if(goal){
    st.goals++;shooter.goals++
    m.ratings[shooter.id]+=1.3
    if(passer){passer.assists++;m.ratings[passer.id]+=.7}
  }else if(keeper&&hit)m.ratings[keeper.id]+=.25
  const text=verdict+' · '+shooter.name+' • '+m.clubs[side].short
  event(m,goal?'goal':'shot',text,side)
  if(m.fixture||m.special)m.chances.unshift({min:m.time,side,goal,text,at,end,kind,xg,team:m.clubs[side].short})
  if(m===liveMatch)stadiumSound(goal?'goal':verdict==='Na trave'?'post':'kick')
}
function advanceMinute(m,interactive=false){
  if(m.shot||m.done||m.paused)return
  m.time++
  if(!m.strength||m.time%10===1)m.strength=m.clubs.map(c=>strength(c,m))
  const [a,b]=m.strength
  const side=m.side=Number(Math.random()>clamp(.53+(a.control-b.control)*.009,.22,.78))
  const st=m.stats[side],c=m.clubs[side],opp=m.clubs[1-side],field=lineup(c)
  for(const team of m.clubs)for(const p of lineup(team)){
    m.minutes[p.id]=(m.minutes[p.id]||0)+1
    m.ratings[p.id]??=6.1
  }
  st.ball++
  const lane=c.plan.side==='mixed'||Math.random()<.23?rand(0,2):{left:0,center:1,right:2}[c.plan.side]
  const y=.24+lane*.26+(Math.random()-.5)*.23
  st.lanes[lane]++
  const x=.35+Math.random()*.35
  m.target=[side?1-x:x,y]
  const counter=c.tacticStyle==='counter'&&opp.plan.line===2
  const edge=m.strength[side].attack-m.strength[1-side].defense+(counter?4:0)
  const outfield=field.filter(p=>p.pos!=='GOL')
  if(outfield.length&&Math.random()<clamp(.198+edge*.0048+(c.plan.pace-1)*.018,.07,.41)){
    if((state?.rules||defaults).offside&&Math.random()<.035+opp.plan.line*.045){
      st.offs++;event(m,'off','Impedimento · '+c.short)
    }else{
      const r=Math.random(), kind=r<.026?'penalty':r<.11?'free':r<.24?'corner':'open'
      const taker=field.find(p=>p.id===c.plan[kind])||pick(outfield.filter(p=>p.pos==='MEI'))||pick(outfield)
      const forwards=outfield.flatMap(p=>Array((p.role==='attack'?4:p.role==='defend'?1:{ZAG:1,MEI:3,ATA:6}[p.pos])||1).fill(p))
      const shooter=kind==='penalty'||kind==='free'?taker:pick(forwards.filter(p=>kind!=='corner'||p!==taker))||pick(outfield)
      const passer=kind==='corner'?taker:kind==='open'?pick(outfield.filter(p=>p!==shooter)):null
      const distance=kind==='penalty'?.105:kind==='free'?.23:.04+Math.random()*.215
      const lateral=kind==='penalty'?0:(y-.5)*.48
      const quality=kind==='penalty'?.76:kind==='free'?.08:clamp(.305-distance*.85-Math.abs(lateral)*.52+(counter?.025:0),.025,.42)
      const xg=clamp(quality*(state?.rules||defaults).goals/100,0,.98)
      const at=[side?distance:1-distance,.5+lateral]
      m.shot={side,shooter,passer,xg,kind,at};m.target=at
      if(interactive&&side===m.controlled&&(kind==='penalty'||kind==='free'||!m.penaltyShown)){
        m.penaltyShown=true;return
      }
      finishChance(m)
    }
  }else if(outfield.length&&Math.random()<.036*(state?.rules||defaults).cards/100){
    const offender=pick(outfield)
    const red=Math.random()<.047
    if(red){offender.reds++;offender.redPending=true;offender.starter=false;m.off.push(offender.id);m.strength=null}
    else offender.yellows++
    m.ratings[offender.id]-=red?1.4:.3
    st.cards++
    event(m,'card',(red?'Vermelho':'Amarelo')+' · '+offender.name+' • '+c.short)
    if(m===liveMatch)SFX.card()
  }
  m.done=m.time>=m.end
}
function settle(m,ko=false){
  if(m.result)return m.result
  for(const [side,c] of m.clubs.entries()){
    for(const p of c.players)if(m.minutes[p.id]){
      p.matchesPlayed++
      if(p.pos==='GOL'&&!m.stats[1-side].goals){p.cleanSheets++;m.ratings[p.id]+=.8}
      if(m.stats[side].goals>m.stats[1-side].goals)m.ratings[p.id]+=.45
      m.ratings[p.id]=clamp(m.ratings[p.id],1,10)
    }
  }
  const [homeGoals,awayGoals]=m.stats.map(s=>s.goals)
  return m.result=scoreResult(m.clubs[0].id,m.clubs[1].id,homeGoals,awayGoals,ko,m.duel?.goals)
}
function simulateMatchInstant(h,a,ko=false){
  const m=newMatch(h,a)
  while(!m.done)advanceMinute(m)
  return settle(m,ko)
}
function record(m){
  const ratings=m.clubs.flatMap((c,i)=>c.players.filter(p=>m.minutes[p.id]).map(p=>({name:p.name,team:c.short,side:i,rating:m.ratings[p.id].toFixed(1)}))).sort((a,b)=>b.rating-a.rating)
  const teams=m.clubs.map(({plan,formation,players,style,primary,secondary})=>({plan,formation,style,primary,secondary,
    players:players.filter(p=>p.starter).map(({pos,role,starter})=>({pos,role,starter}))}))
  return {teams,kits:m.kits,a:m.clubs[0].short,b:m.clubs[1].short,ratings,stats:m.stats,minutes:m.minutes,chances:m.chances,events:m.events,controlled:m.controlled}
}
function commitRound(m){
  if(!m.done||m.fixture?.played||m.fixture!==roundFixture()||nextStage())return
  finishFixture(m.fixture,settle(m))
  for(const f of state.fixtures[state.round])if(!f.played)finishFixture(f,simulateMatchInstant(getClub(f.homeId),getClub(f.awayId)))
  afterRound(m.fixture,record(m))
}
function quickRound(f){
  if(nextStage()||!f||f.played)return
  const m=newMatch(getClub(f.homeId),getClub(f.awayId),f)
  while(!m.done)advanceMinute(m)
  commitRound(m)
}
function simulateWholeRoundInstant(f){
  if(!f||f.played)return
  quickRound(f);saveGame();renderApp()
  if(!state.sacked)matchReport()
}
function skipTo(target){
  target=clamp(target,state.round,state.totalRounds)
  syncSchedule()
  while((state.round<target||(target===state.totalRounds&&careerFixture()))&&!state.sacked){
    const cup=careerFixture()
    if(cup){playFast(cup);continue}
    const f=roundFixture()
    if(!f||f.played)break
    quickRound(f)
  }
  closeLayer();saveGame();renderApp()
  if(!state.sacked&&state.round===state.totalRounds)openSeasonEndModal()
}
