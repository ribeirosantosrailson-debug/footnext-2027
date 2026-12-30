function planSheet(){
  const c=liveMatch?liveMatch.clubs[liveMatch.controlled]:userClub(),p=c.plan
  const people={'':'Automático',...playerOpts(liveMatch?lineup(c):c.players.filter(canPlay))}
  layer('Plano de jogo',
    grid(select('Formação','formation',list(Object.keys(FORMATIONS)),c.formation),select('Mentalidade','mental',MENTALITY_LABELS,c.mentality),
      select('Pressão','press',['Baixa','Média','Alta'],p.press),select('Linha defensiva','line',['Baixa','Média','Alta'],p.line),
      select('Ritmo','pace',['Cadenciado','Normal','Rápido'],p.pace),select('Ataques','side',{left:'Esquerda',center:'Centro',right:'Direita',mixed:'Misto'},p.side))+
    select('Estilo','stylePlan',Object.fromEntries(Object.values(TACTIC_STYLES).map(t=>[t.id,t.label])),c.tacticStyle)+
    tip('Pressão alta ajuda na posse, mas gasta energia. Uma linha avançada deixa espaço para contra-ataques.')+
    title('Bola parada e liderança')+
    grid(...['captain','penalty','free','corner'].map((k,i)=>select(['Capitão','Pênaltis','Faltas','Escanteios'][i],k,people,p[k])))+
    '<details><summary>Instruções individuais</summary>'+lineup(c).map(p=>select(p.name,'role-'+p.id,{auto:'Função original',attack:'Avançar',defend:'Recuar'},p.role)).join('')+'</details>'+
    btn('Aplicar plano','applyPlan','','btn-primary wide'),liveMatch?'bench':'close')
  handle('applyPlan',()=>{
    const changed=c.formation!==val('formation')
    for(const k of ['press','pace','line'])p[k]=Number(val(k))
    for(const k of ['captain','penalty','free','corner','side'])p[k]=val(k)
    for(const a of lineup(c))a.role=val('role-'+a.id)
    c.formation=val('formation');c.mentality=val('mental');c.tacticStyle=val('stylePlan')
    if(liveMatch){liveMatch.strength=null;event(liveMatch,'sub','Nova instrução · '+c.formation,liveMatch.controlled);return actions.get('resume')()}
    if(changed)autoPickStarters(c)
    saved('Plano atualizado.')
  })
}
function recommendation(c){
  const missing=positions.find(pos=>c.players.filter(p=>canPlay(p)&&p.pos===pos).length<=FORMATIONS[c.formation][pos])
  const risk=c.players.find(p=>p.starter&&p.stamina<65)
  const young=state.youth.find(p=>p.ovr>=mean(c.players.filter(a=>a.pos===p.pos),p=>p.ovr)-3)
  if(missing)return 'Sem reserva disponível em '+missing+'. Busque reforços para o setor.'
  if(risk)return 'Poupe '+risk.name+' para reduzir o risco de lesão.'
  if(young)return young.name+' já pode disputar uma vaga no time.'
  return 'Todas as posições têm cobertura. Planeje as renovações.'
}
handle('planner',()=>{
  const c=userClub()
  layer('Planejador de elenco',tip(recommendation(c))+positions.map(pos=>{
    const players=c.players.filter(p=>p.pos===pos)
    const available=players.filter(canPlay).length
    return row(pos+' • '+available+' disponíveis',`${FORMATIONS[c.formation][pos]} vagas · ${players.filter(p=>p.age>=31).length} veteranos · ${players.filter(p=>p.contract<=1).length} em fim de contrato`,'search',pos)
  }).join('')+row('Base',state.youth.map(p=>shortName(p.name)+' '+p.ovr).join(' · '),'nav','market/youth')+
    title('Vestiário','Moral / vínculo')+c.players.slice().sort((a,b)=>a.morale-b.morale).map(p=>row(p.name,`${p.trait} · ${p.morale}% / ${p.relation}% · ${p.leave?'Quer sair':p.contract+' temp.'}`,'talk',p.id,`<small>${p.pos}</small>`)).join(''))
})
handle('search',pos=>{uiState.marketPos=pos;uiState.marketSearch='';uiState.marketExpiringOnly=false;nav('market','clubs')})
handle('talk',id=>{
  const p=userClub().players.find(p=>p.id===id)
  const cost=Math.round(p.salary*3)
  layer(p.name,tip([p.pos,p.trait,'Moral '+p.morale,'Vínculo '+p.relation].join(' · '))+
    table('Potencial',p.potential)+table('Risco físico',!canPlay(p)?'Indisponível':p.stamina<65?'Alto':'Normal')+
    table('Rodadas no banco',p.bench)+table('Multa',formatMoney(p.clause||p.value*2))+
    (p.promised?tip('Promessa de jogo em até '+p.promised+' rodada(s).'):grid(btn('Elogiar','praise',id),btn('Prometer minutos','promise',id)))+
    (p.loan?(p.loan.option?btn('Exercer compra · '+formatMoney(p.loan.option),'exercise',id,'btn-primary wide'):tip('Emprestado até o fim da temporada.')):
      title('Renegociar',p.contract+' temporada(s)')+tip('Luvas de '+formatMoney(cost)+'. O empresário pede ao menos 8% de aumento.')+
      grid(number('Salário em R$','wage',Math.ceil(p.salary*1.1),1,99999999),number('Temporadas','years',3,1,6))+
      number('Multa em R$','clause',Math.round(p.value*2),1,999999999)+btn('Propor contrato','contract',id,'btn-primary wide')),'planner')
})
handle('contract',id=>{
  const c=userClub(),p=c.players.find(k=>k.id===id)
  if(num('wage')<p.salary*1.08)return warn('O empresário recusou o salário.')
  if(c.cash<p.salary*3||payroll(c)+num('wage')-p.salary>(c.wageCap??Infinity))return warn('Revise o caixa e o teto salarial.')
  c.cash-=p.salary*3;p.salary=num('wage');p.contract=num('years');p.clause=num('clause');p.morale=Math.min(p.morale+8,100);saved('Contrato renovado.')
})
for(const key of ['promise','praise'])handle(key,id=>{
  const p=userClub().players.find(k=>k.id===id)
  if(p.talked===state.season+'-'+state.round)return warn('Converse novamente na próxima rodada.')
  p.talked=state.season+'-'+state.round
  if(key==='promise')p.promised=2
  p.morale=Math.min(p.morale+(key==='promise'?8:3),100);p.relation=Math.min(p.relation+4,100)
  saveGame();actions.get('planner')()
})
const impacts=['Acelera a evolução dos jovens','Melhora a recuperação física','Atrai jovens mais preparados','Aumenta o potencial das revelações','Antecipa relatórios','Detalha o próximo adversário','Rende mais com o apoio da torcida','Acrescenta 5.000 lugares','Reduz lesões e o tempo de recuperação']
handle('campus',()=>{
  const c=userClub()
  c.buildings.medical=c.medicalLevel
  layer('Estrutura do clube',`<div class="feature campus"><div class="kicker">${c.stadium}</div><h2>${c.capacity.toLocaleString('pt-BR')} lugares</h2>${formatMoney(c.cash)}</div>`+
    Object.keys(facilities).map((k,i)=>{
      const level=c.buildings[k]
      return `<div class="item"><div class="line"><b>${facilities[k]}</b>${level<5?btn('+ '+formatMoney(2500000*level),'build',k):'Completo'}</div>
        <div class="levels">${[1,2,3,4,5].map(n=>'<i class="'+(n<=level?'on':'')+'"></i>').join('')}</div>${tip(impacts[i])}</div>`
    }).join(''))
})
handle('build',k=>{
  const c=userClub(),b=c.buildings,cost=2500000*b[k]
  if(c.cash<cost||b[k]>=5)return warn('Sem orçamento para a obra.')
  c.cash-=cost;b[k]++
  if(k==='stadium')c.capacity+=5000
  if(k==='medical')c.medicalLevel=b[k]
  addNews(facilities[k]+' passou ao nível '+b[k]);saveGame();renderApp();actions.get('campus')()
})

handle('legacy',()=>{
  const best=[...state.history].sort((a,b)=>b.pts-a.pts)[0]
  layer('Legado',`<div class="feature story"><div class="kicker">${state.career.length} passagens</div><h2>${state.trophies.length} títulos</h2>${best?'Recorde de '+best.pts+' pontos':'Primeira temporada'}</div>`+
    title('Clubes treinados')+state.career.map(k=>table(k.name,'T'+k.season)).join('')+
    title('Galeria')+(state.trophies.map(k=>table(k.name,'T'+k.season)).join('')||tip('Sua primeira taça ainda está em disputa.'))+
    title('Campanhas')+(state.history.map(k=>row('T'+k.season+' · '+k.name,k.pos+'º lugar · '+k.pts+' pontos','story',k.season)).join('')||tip('Conclua uma temporada para ver os melhores momentos.'))+
    title('Memórias')+state.memories.slice(0,16).map(k=>table(k.text,'T'+k.season)).join(''))
})
handle('story',v=>{
  const k=state.history.find(g=>g.season===Number(v))
  layer('Temporada '+v,['Campanha|'+k.name+' · '+k.pos+'º lugar','O ataque|'+k.goals+' gols em uma temporada','Artilheiro|'+k.star+' · '+k.count+' gols','Maior negócio registrado|'+k.best,'Campeão|'+k.champ].map((s,i)=>{
    const [name,value]=s.split('|')
    return `<div class="feature story" style="animation-delay:${i*.35}s"><div class="kicker">${name}</div><h2>${value}</h2></div>`
  }).join(''),'legacy')
})
function committed(c){
  return sum(state.bills.filter(b=>b.buyer===c.id),b=>b.left*b.amount)
}
function canSpend(c,fee,increment=0){
  return fee>=0&&fee<=c.cash&&fee+committed(c)<=(c.budget??Infinity)&&payroll(c)+increment<=(c.wageCap??Infinity)
}
handle('scouts',()=>{
  const c=userClub()
  layer('Central de olheiros',table('Caixa',formatMoney(c.cash))+table('Parcelas e bônus reservados',formatMoney(committed(c)))+
    title('Relatórios')+(state.watch.map(item=>{
      const cl=state.clubs.find(x=>x.players.some(p=>p.id===item.id))
      if(!cl||cl===c)return tip(item.name+' · Fora do mercado')
      const p=cl.players.find(a=>a.id===item.id)
      return row(p.name,item.days?'Observação · '+item.days+' rodada(s)':'Potencial '+p.potential+' · '+p.trait+' · '+p.contract+' temp.','deal',cl.id+'|'+p.id,renderCrest(cl,28))
    }).join('')||tip('Procure jogadores em outros clubes e toque em Negociar para solicitar um relatório.'))+btn('Procurar jogador','nav','market/clubs','btn-primary wide'))
})
handle('deal',v=>{
  const [id,pid]=v.split('|'),seller=getClub(id),c=userClub(),p=seller?.players.find(k=>k.id===pid)
  if(!p||p.loan||seller.players.length<=13)return warn('Este atleta não está disponível.')
  const ask=Math.min(p.clause||Infinity,Math.max(100000,Math.round(p.value*calcClubAskingMultiplier(seller,p)*(p.contract<=1?.65:1)/100000)*100000))
  const rival=state.clubs.find(t=>t!==seller&&t!==c&&t.cash>ask&&weakestPositionOfClub(t).pos===p.pos&&p.ovr>calcTeamOvr(t)+3)
  const report=state.watch.find(a=>a.id===pid)
  const wage=Math.ceil(p.salary*(p.trait==='Ambicioso'?1.16:1.08))
  layer(p.name,table(seller.name,formatMoney(ask))+
    tip('Força '+p.ovr+' · '+p.age+' anos · '+(report&&!report.days?'Potencial '+p.potential+' · '+p.trait:report?'Observação em andamento':'Potencial estimado entre '+Math.max(p.ovr,p.potential-5)+' e '+Math.min(99,p.potential+5)))+
    (!report?btn('Observar por '+Math.max(1,5-c.buildings.scout)+' rodada(s)','observe',v):'')+
    (rival?tip(rival.name+' também tem interesse. O clube pede 5% a mais, até o valor da multa.'):'')+
    tip('O empresário pede '+formatMoney(wage)+' por rodada. Valores do contrato em R$.')+
    grid(number('Proposta','price',Math.min(p.clause||Infinity,Math.ceil(ask*(rival?1.05:1))),1,999999999),select('Parcelas','parts',{'1':'À vista','3':'3 rodadas','6':'6 rodadas','12':'12 rodadas'},1),
      number('Salário','salary',wage,1,50000000),number('Contrato','years',3,1,6),
      number('Bônus por 10 gols','bonus',0,0,99999999),number('Multa rescisória','release',Math.round(ask*2),1,999999999))+
    select('Incluir em troca','barter',{'':'Sem troca',...playerOpts(c.players.filter(k=>!k.loan))})+
    tip('O clube considera 80% do valor do atleta e 25% do bônus. O bônus vale por 30 rodadas.')+
    btn('Enviar proposta','submitDeal','','btn-primary wide'))
  handle('submitDeal',()=>{
    const swap=c.players.find(a=>a.id===val('barter')),price=num('price'),n=Number(val('parts')),bonus=num('bonus'),salary=num('salary')
    const min=Math.min(p.clause??Infinity,ask*(rival?1.05:1))
    const down=Math.ceil(price/n),part=Math.floor((price-down)/Math.max(n-1,1))
    const first=price-part*(n-1)
    if(price+(swap?.value||0)*.8+bonus*.25<min)return warn('Clube recusou. Aumente a proposta.')
    if(salary<wage)return warn('Salário abaixo do pedido do empresário.')
    if(num('release')<price)return warn('A multa precisa cobrir o investimento.')
    if(!canSpend(c,first,salary-(swap?.salary||0))||committed(c)+price+bonus>(c.budget??Infinity))return warn('Revise o caixa e os limites do orçamento.')
    c.cash-=first;seller.cash+=first
    const bill={buyer:c.id,seller:seller.id,player:p.id}
    if(n>1)state.bills.push({...bill,amount:part,left:n-1})
    if(bonus)state.bills.push({...bill,goal:p.goals+10,amount:bonus,left:1,expires:30})
    if(swap){c.players.splice(c.players.indexOf(swap),1);seller.players.push(swap)}
    seller.players.splice(seller.players.indexOf(p),1);c.players.push(p)
    Object.assign(p,{contract:num('years'),salary,clause:num('release'),morale:92,leave:false})
    autoPickStarters(c);autoPickStarters(seller)
    state.watch=state.watch.filter(a=>a.id!==pid)
    pushTransferFeed({type:'user',playerName:p.name,pos:p.pos,ovr:p.ovr,fromId:id,fromShort:seller.short,toId:c.id,toShort:c.short,fee:price})
    addNews(p.name+' fechou com '+c.name+' por '+formatMoney(price))
    saved('Negócio fechado.')
  })
})
handle('observe',v=>{
  const [id,pid]=v.split('|'),p=getClub(id).players.find(k=>k.id===pid)
  state.watch.push({id:pid,name:p.name,days:Math.max(1,5-userClub().buildings.scout)})
  saveGame();actions.get('scouts')()
})
handle('exercise',id=>{
  const c=userClub(),p=c.players.find(k=>k.id===id)
  if(!canSpend(c,p.loan.option))return warn('Orçamento insuficiente.')
  c.cash-=p.loan.option;getClub(p.loan.fromClubId).cash+=p.loan.option
  delete p.loan;p.contract=3;saved('Compra definitiva concluída.')
})
