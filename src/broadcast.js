function kickoff(f=roundFixture(),special=null,competition=null,standalone=false){
  const h=special?.[0]||getClub(f.homeId),a=special?.[1]||getClub(f.awayId)
  const m=newMatch(h,a,f,!!special)
  m.competition=competition;m.standalone=standalone
  if(competition)m.controlled=competition.homeId===(standalone?series.team:state.userClubId)?0:1
  const rosters=[h,a].map(c=>`<div>${title(c.formation)}${lineup(c).sort((p,q)=>POS_ORDER[p.pos]-POS_ORDER[q.pos]).map(p=>`<div class="starter"><small>${p.pos}</small>${shortName(p.name)}</div>`).join('')}</div>`)
  layer('Pré-jogo',matchBanner(h,a,competition?competition.label+' / '+competition.phase:special?state.tournament.name:h.stadium)+
    btn('Iniciar partida','kick','','btn-primary wide')+
    '<div id="kitSelect" class="kits"></div><p class="note" id="clash"></p>'+
    check('Controlar lances decisivos','decide',(state?.settings||preferences).interactive)+
    grid(...rosters),standalone?'seriesHome':special&&!competition?'cup':'close')
  m.kitNumbers=[0,bestAway(h,a)];chooseKits(m)
  handle('shirt',i=>{m.kitNumbers[i]=(m.kitNumbers[i]+1)%3;chooseKits(m)})
  handle('kick',()=>{
    const prefs=state?.settings||preferences
    prefs.interactive=$('decide').checked
    liveMatch=m;SFX.whistle();liveScreen()
    m.clock=performance.now()
    pitchRaf=requestAnimationFrame(matchFrame)
  })
}
function liveScreen(){
  const m=liveMatch
  layer('',`<div id="score"></div><div class="ground"><canvas id="field" width="840" height="500"></canvas>
    <div id="flash"></div></div><div id="liveControls"></div>
    <div id="readout"></div><div id="eventLog"></div>`,null)
  $('modalRoot').querySelector('.sheet').classList.add('tv')
  refreshMatch()
}
function bars(r){
  const [a,b]=r.stats
  const total=a.ball+b.ball||1
  const pa=Math.round(a.ball/total*100)
  const metric=(l,k,r)=>`<div class="meter"><b>${l}</b><span>${k}</span><b>${r}</b><div style="--meter:${Number(l)+Number(r)?100*l/(Number(l)+Number(r)):50}%"></div></div>`
  return `<div class="analysis">${metric(a.ball+b.ball?pa:50,'Posse %',a.ball+b.ball?100-pa:50)}${metric(a.shots,'Chutes',b.shots)}${metric(a.on,'No alvo',b.on)}${metric(a.xg.toFixed(2),'xG',b.xg.toFixed(2))}${metric(a.offs,'Imped.',b.offs)}${metric(a.cards,'Cartões',b.cards)}</div>`
}
function insight(m){
  const a=m.stats[m.controlled],b=m.stats[1-m.controlled]
  const tired=lineup(m.clubs[m.controlled]).find(p=>p.stamina<66)
  if(tired)return shortName(tired.name)+' está cansado. Avalie uma troca.'
  if(b.shots>=a.shots+3)return 'O rival finaliza mais. Baixe a linha e proteja a área.'
  if(b.ball>a.ball*1.35)return 'Falta posse. Reduza o ritmo para reter a bola.'
  if(a.shots>4&&a.xg/a.shots<.12)return 'Pouco espaço para finalizar. Tente abrir o jogo.'
  return 'Ataques por setor · '+a.lanes.join(' / ')+' • esquerda, centro e direita'
}
function refreshMatch(){
  const m=liveMatch
  if(!m||!$('score'))return
  const [a,b]=m.clubs
  $('score').innerHTML=`<div class="score"><b>${a.short}</b>${renderCrest(a,27)}<strong>${m.stats[0].goals} – ${m.stats[1].goals}</strong>${renderCrest(b,27)}<b>${b.short}</b><em>${m.done?'FIM':m.time+'′'}</em></div>`
  const controls=m.done?btn(needsShootout(m)?'Disputar pênaltis':'Ver resultado','finish','','btn-primary wide'):
    m.shot?`<div class="note">${m.shot.shooter.name} · ${({penalty:'Pênalti',free:'Falta',corner:'Escanteio',open:'Chance clara'})[m.shot.kind]}. Escolha o canto.</div><div class="toolbar">${['Esquerda','Centro','Direita'].map((k,i)=>btn(k,'shoot',i,'btn-primary')).join('')}</div>`:
    `<div class="toolbar">${btn(m.paused?'Retomar':'Pausar','pause')}${btn(m.speed+'×','speed')}${btn(m.cam?'Tática':'TV','camera')}${btn('Ajustar','bench','','btn-primary')}</div>`
  if($('liveControls').dataset.content!==controls){
    $('liveControls').innerHTML=controls
    $('liveControls').dataset.content=controls
  }
  $('readout').innerHTML=bars(m)+tip(insight(m))
  $('eventLog').innerHTML=m.events.slice(0,4).map(e=>`<div class="line item ${e.type}"><b>${e.min}′</b> ${e.label}</div>`).join('')||tip('A bola está rolando.')
  const event=m.events[0]
  if(event&&event.min===m.time&&m.lastEvent!==event){
    m.lastEvent=event
    if(event.type==='goal'||event.type==='card'){
      $('flash').textContent=event.type==='goal'?'GOL  /  '+m.clubs[event.side].short:event.label
      $('flash').animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,offset:.16},{opacity:1,offset:.72},{opacity:0}],{duration:1200})
    }
  }
}
function matchFrame(now){
  const m=liveMatch
  if(!m)return
  const canvas=$('field')
  if(canvas&&!m.done&&!document.hidden){
    const step=540/m.speed
    if(!m.paused&&!m.shot&&now-m.clock>=step){
      m.clock=now;advanceMinute(m,(state?.settings||preferences).interactive)
      refreshMatch()
      if(m.done){SFX.whistle();syncAudio()}
    }
    const quality={'Baixo':20,'Médio':35,'Alto':60}[(state?.settings||preferences).graphics]||35
    if(!m.drawn||now-m.drawn>1000/quality){
      m.drawn=now
      if(!m.paused){
        m.ball=m.ball.map((v,i)=>v+(m.target[i]-v)*Math.min(.8,6*m.speed/quality))
        m.phase=now/1000
      }
      paint(canvas,m,m.ball,m.phase||0,m.cam)
    }
  }else m.clock=now
  pitchRaf=requestAnimationFrame(matchFrame)
}
// Project the pitch, goals, player joints and ball from normalized field coordinates.
function paint(canvas,m,ball,t,cam){
  const g=canvas.getContext('2d'), W=840,H=500
  const point=(x,y,z=0)=>{
    const depth=cam?1:.79+.23*y
    const lens=cam?1:1.07
    return [420+((x-.5)*768-(cam?0:(ball[0]-.5)*75))*depth*lens,240+(y-.5)*420*depth-z*depth]
  }
  const path=(points,fill,stroke,width=2)=>{
    g.beginPath()
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
  }
  const oval=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()}
  const rect=(x,y,w,h,fill,stroke)=>path([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]].map(p=>point(...p)),fill,stroke)
  const ink='#ffffffb8'
  g.fillStyle='#133e31';g.fillRect(0,0,W,H)
  for(let i=-2;i<16;i++)rect(i/14,-.06,1/14+.001,1.12,i%2?'#23754f':'#287f55')
  rect(0,0,1,1,null,ink)
  path([point(.5,0),point(.5,1)],null,ink)
  path(Array.from({length:81},(_,i)=>point(.5+.087*Math.cos(i*Math.PI/40),.5+.136*Math.sin(i*Math.PI/40))),null,ink)
  oval(...point(.5,.5),3,3,ink)
  for(const x of [0,1]){
    const d=x?-1:1
    rect(x,.205,.159*d,.59,null,ink);rect(x,.362,d*.053,.276,null,ink)
    oval(...point(x+d*.105,.5),3,3,ink)
    rect(x,.435,-.026*d,.13,'#e1f8ff40',ink)
    for(let k=0;k<=6;k++)path([point(x,.435+k*.13/6,cam?0:17),point(x-.026*d,.435+k*.13/6)],null,'#ffffff75',1)
    path([point(x,.435),point(x,.435,cam?0:17),point(x,.565,cam?0:17),point(x,.565)],null,'white',4)
  }
  const uniforms=m.kits||[palette(m.clubs[0],0),palette(m.clubs[1],bestAway(...m.clubs))]
  const people=[]
  m.clubs.forEach((c,i)=>{
    const counters={GOL:0,ZAG:0,MEI:0,ATA:0}
    const dir=i?-1:1
    lineup(c).forEach((p,j)=>{
      const k=counters[p.pos]++,coord=FORMATION_COORDS[c.formation][p.pos][k]||[16+j*6,50]
      const goalie=p.pos==='GOL',attack=m.side===i
      const push=(attack?.058:-.02)+(c.plan.line-1)*.047+(p.role==='attack'?.05:p.role==='defend'?-.05:0)
      const x=goalie?(i?.96:.04):clamp((i?coord[1]/100:1-coord[1]/100)+dir*push+(ball[0]-.5)*.38+.014*Math.sin(t*2+j),.04,.96)
      const y=goalie?.5+(ball[1]-.5)*.23:clamp(.72*coord[0]/100+.28*ball[1]+.022*Math.cos(t*2.5+j),.035,.965)
      people.push({x,y,c,i,j,p,goalie,distance:Math.hypot(x-ball[0],y-ball[1])})
    })
  })
  const nearest=people.filter(p=>p.i===m.side&&!p.goalie).sort((a,b)=>a.distance-b.distance)[0]
  if(nearest&&ball[0]>.04&&ball[0]<.96){nearest.x=ball[0]+(m.side?.015:-.015);nearest.y=ball[1]}
  g.lineCap='round'
  for(const {x,y,c,i,j,p,goalie} of people.sort((a,b)=>a.y-b.y)){
    const kit=uniforms[i], [u,v]=point(x,y),shade=goalie?'#ffbf39':kit.primary
    oval(u+3,v+2,12,4,'#02150c60')
    if(cam){
      oval(u,v,12,12,'#fff');oval(u,v,10,10,shade)
      g.font='bold 13px Inter';g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='#121826';g.lineWidth=3
      g.strokeText(String(j+1),u,v+5);g.fillText(String(j+1),u,v+5)
    }else{
      g.save();g.translate(u,v);g.scale((i?-1:1)*(.77+y*.4),.77+y*.4)
      const stride=Math.sin(t*10+j*3)*5
      for(const k of [-1,1]){
        path([[k*2,-12],[k*stride,-6],[k*(stride-1),-1]],null,kit.secondary,4)
        path([[k*4,-21],[-k*stride,-17],[-k*stride+1,-13]],null,shade,4)
      }
      path([[-5,-23],[5,-23],[4,-11],[-4,-11],[-5,-23]],shade,'#ffffffbd',1)
      if(!goalie){
        if(kit.style==='stripes')for(const x of [-2,2])path([[x,-22],[x,-12]],null,kit.secondary,2)
        if(kit.style==='hoops')for(const y of [-20,-15])path([[-4,y],[4,y]],null,kit.secondary,2)
        if(kit.style==='half')path([[2,-22],[2,-12]],null,kit.secondary,4)
        if(kit.style==='sash')path([[-3,-22],[3,-12]],null,kit.secondary,3)
      }
      oval(1,-27,4.6,5,['#a46643','#ecb88b','#815237','#cf8957'][j%4]);oval(.2,-30,4.4,2.8,'#201915')
      g.restore()
    }
  }
  const [u,v]=point(...ball)
  oval(u+2,v,7,4,'#09271799');oval(u,v-5,6,6,'#ffffff');oval(u+1,v-6,2.7,2.6,'#1c2430')
  if(!cam&&(state?.settings||preferences).graphics!=='Baixo'){
    const grad=g.createRadialGradient(415,240,175,415,240,470)
    grad.addColorStop(0,'#f2ffb90d');grad.addColorStop(1,'#01091455')
    g.fillStyle=grad;g.fillRect(0,0,W,H)
  }
}
handle('shoot',v=>{const m=liveMatch;if(!m?.shot)return;finishChance(m,Number(v));m.done=m.time>=m.end;if(m.done){SFX.whistle();syncAudio()}m.clock=performance.now();refreshMatch()})
handle('pause',()=>{liveMatch.paused=!liveMatch.paused;refreshMatch()})
handle('camera',()=>{liveMatch.cam=1-liveMatch.cam;refreshMatch()})
handle('speed',()=>{liveMatch.speed=liveMatch.speed===4?1:liveMatch.speed*2;refreshMatch()})
handle('bench',()=>{
  const m=liveMatch,c=m.clubs[m.controlled];m.paused=true
  const reserves=c.players.filter(p=>!p.starter&&canPlay(p)&&!m.off.includes(p.id))
  layer('À beira do campo',btn('Plano de jogo e cobradores','plan','','btn-primary wide')+
    title('Substituições',m.changes+' de 5')+
    (m.changes<5&&reserves.length?select('Sai','off',playerOpts(lineup(c)))+select('Entra','on',playerOpts(reserves))+btn('Confirmar troca','sub','','btn-secondary wide'):tip('Sem trocas disponíveis.'))+
    btn('Voltar ao jogo','resume','','btn-primary wide'),'resume')
})
handle('sub',()=>{
  const m=liveMatch,c=m.clubs[m.controlled]
  const off=c.players.find(p=>p.id===val('off')),on=c.players.find(p=>p.id===val('on'))
  if(!off||!on||!canPlay(on)||m.changes>=5||m.off.includes(on.id))return
  off.starter=false;on.starter=true;m.off.push(off.id);m.changes++;m.strength=null
  event(m,'sub','Entra '+on.name+' no lugar de '+off.name,m.controlled)
  actions.get('resume')()
})
handle('resume',()=>{liveMatch.paused=false;liveScreen()})
handle('finish',()=>{
  const m=liveMatch
  if(!m?.done)return
  cancelAnimationFrame(pitchRaf)
  if(needsShootout(m))return penaltyScreen(m)
  liveMatch=null
  if(m.standalone)return submitSeries(m)
  if(m.competition){
    if(!submitCareerCup(m))return closeLayer()
    closeLayer();saveGame();renderApp();matchReport()
    return
  }
  if(m.special)return tournamentResult(m)
  commitRound(m);closeLayer();saveGame();renderApp()
  if(!state.sacked)matchReport()
})

let displayedReport=null
function matchReport(r=state.lastMatch,back='close'){
  displayedReport={r,back}
  if(!r)return
  const best=r.ratings[0]
  const goals=r.chances.filter(k=>k.goal),shown=goals.length?goals:r.chances.slice(0,3)
  const team=r.stats[r.controlled]
  layer('Fim de jogo',`<div class="feature recap"><div class="kicker">${best?('Craque do jogo  /  '+best.rating):'Resultado'}</div>
    <h2>${best?.name||''}</h2><strong>${r.a}  ${r.stats[0].goals} × ${r.stats[1].goals}  ${r.b}</strong></div>`+
    (r.competition?'<div class="outcome"><b>'+r.competition+' · '+r.phase+'</b>'+(r.pens?'<span>Pênaltis · '+r.pens.join(' × ')+'</span>':'')+(r.outcome?'<strong>'+r.outcome+'</strong>':'')+'</div>':'')+
    bars(r)+tip((team.goals>=team.xg?'Bom aproveitamento das chances.':'Treine a finalização.')+(back==='close'?' Torcida '+userClub().fans+'% · Diretoria '+state.board.confidence+'%':''))+
    shotMap(r)+title('Melhores momentos')+shown.map(s=>row(s.text,`${s.min}′  ·  xG ${s.xg.toFixed(2)}  ·  Rever lance`,'replay',r.chances.indexOf(s))).join('')+
    '<details><summary>Todos os chutes ('+r.chances.length+')</summary>'+r.chances.map((s,i)=>row(s.text,s.min+'′  ·  xG '+s.xg.toFixed(2),'replay',i)).join('')+'</details>'+
    '<details><summary>Notas individuais</summary>'+r.ratings.map(p=>table(p.team+' · '+p.name,p.rating)).join('')+
    '</details>'+btn('Continuar',back,'','btn-primary wide'),back)
  if(r.won&&r!==lastCelebrated){lastCelebrated=r;celebrate()}
}
let lastCelebrated=null
handle('report',()=>matchReport())
handle('backToReport',()=>matchReport(displayedReport.r,displayedReport.back))
handle('replay',id=>{
  const r=displayedReport.r, e=r.chances[id]
  const clubs=(r.teams||[]).map(c=>({...c,plan:{...basePlan,...c.plan}}))
  if(clubs.length!==2)return warn('Lance sem gravação.')
  layer('Replay · '+e.min+'′',`<div class="ground"><canvas id="replay" width="840" height="500"></canvas></div>`+tip(e.text)+btn('Voltar ao resumo','backToReport','','btn-primary wide'),'backToReport')
  const start=performance.now(),target=$('replay')
  const run=now=>{
    if(!target.isConnected)return
    const t=((now-start)%3300)/1000
    const startPos=e.kind==='corner'?[e.side?.02:.98,.025]:[.5,.48]
    const p=t<1.8?startPos:e.at,q=t<1.8?e.at:e.end, mix=t<1.8?t/1.8:Math.min(1,(t-1.8)/.75)
    paint(target,{clubs,kits:r.kits,side:e.side},p.map((v,i)=>v+(q[i]-v)*mix),t,0)
    requestAnimationFrame(run)
  }
  run(start)
})
