function openModMenu(){
  if(!state)return showToast('Inicie uma carreira para editar o seu clube.')
  layer('Central de mods',
    tip('Cada alteração no editor substitui a cópia de segurança anterior. Use um espaço manual para guardar uma carreira por mais tempo.')+
    row('Atalhos rápidos','Saldo, moral, lesões, contratos, propostas e mais','quick')+
    row('Clube e estádio','Nome, escudo, uniforme, técnico e instalações','editClub')+
    row('Finanças','Orçamento, dívidas, torcida e diretoria','money')+
    row('Jogadores','Editar, criar, transferir e revelar promessas','players')+
    row('Regras do mundo','Ritmo, dificuldade, carreira e disciplina','rules')+
    row('Cenários e carreira','Novo comando, desafios e avanço de rodadas','scenario')+
    row('Competições','Criar torneio ou assumir uma seleção','cups')+
    row('Pacotes personalizados','Exportar e importar clubes e elencos','kits')+
    row('Preferências','Tema, gráficos, sons e vibração','settings')+
    (localStorage.getItem(BACKUP)?btn('Restaurar cópia anterior','restore','','btn-secondary wide'):''))
}
handle('quick',quickMods)
const clubNames=()=>Object.fromEntries([...state.clubs].sort((a,b)=>a.name.localeCompare(b.name)).map(c=>[c.id,c.name]))
const stripes={solid:'Liso',half:'Duas metades',stripes:'Listras',hoops:'Faixas',sash:'Diagonal'}
function identity(c){
  return '<div id="kitPreview" class="kits">'+renderCrest(c,39)+[0,1,2].map(i=>shirt(c,i)).join('')+'</div>'+grid(input('Nome do clube','clubName',c.name),input('Sigla','short',c.short),input('Cidade','city',c.city||c.state),
    input('Apelido','nick',c.nick||''),input('Estádio','arena',c.stadium),input('Treinador','coach',c.coach),
    input('Cor principal','primary',c.primary,'color'),input('Segunda cor','secondary',c.secondary,'color'),
    input('Camisa 2','awayColor',altKit(c),'color'),input('Camisa 3','thirdColor',c.thirdColor||'#57e2b2','color'),
    select('Escudo e camisa','pattern',stripes,c.style),select('Formato','crest',{classic:'Clássico',round:'Circular',diamond:'Diamante'},c.crest))+
    input('História do clube','bio',c.bio||'')
}
function setIdentity(c){
  for(const key of ['short','city','nick','primary','secondary','awayColor','thirdColor','coach','crest','bio'])c[key]=val(key)
  c.short=c.short.toUpperCase().slice(0,3)||'FC';c.name=val('clubName')||'Meu clube';c.stadium=val('arena')||'Arena';c.style=val('pattern')
}
handle('editClub',(id)=>{
  const c=getClub(id)||userClub()
  layer('Identidade e estrutura',select('Editar equipe','which',clubNames(),c.id)+identity(c)+
    grid(number('Capacidade','capacity',c.capacity,500,200000),number('Reputação','prestige',c.prestige,1,99))+
    title('Instalações','Nível de 1 a 5')+grid(...Object.entries(facilities).map(([k,v])=>number(v,'b-'+k,c.buildings[k],1,5)))+
    btn('Aplicar mudanças','editIdentity','','btn-primary wide'),'mod')
  $('which').onchange=()=>actions.get('editClub')(val('which'))
  handle('editIdentity',()=>{
    if(!checkpoint())return
    setIdentity(c);c.capacity=num('capacity');c.prestige=num('prestige')
    for(const k of Object.keys(facilities))c.buildings[k]=num('b-'+k)
    c.medicalLevel=c.buildings.medical
    syncIdentity(c);saved()
  })
})
function syncIdentity(c){
  for(const t of state.continental){
    const team=findContTeam(t,c.id)
    if(team)Object.assign(team,{name:c.name,short:c.short,p:c.primary})
  }
  if(c===userClub())state.career.at(-1).name=c.name
}
handle('create',lg=>{
  const league=getLeague(lg),clubs=REAL_CLUBS.filter(c=>c.leagueId===league.id)
  layer('Criar clube',identity({name:'Ribeirão FC',city:'Ribeirão Preto',short:'RFC',stadium:'Arena do Vale',primary:'#29d697',secondary:'#142740',style:'sash',coach:'Alex Martins'})+
    select('Liga', 'newLeague',Object.fromEntries(LEAGUES.map(l=>[l.id,l.name])),league.id)+
    select('Ocupar a vaga de','replace',Object.fromEntries(clubs.map(c=>[c.id,c.name])),clubs.at(-1).id)+
    tip('O novo time assume a vaga da equipe escolhida nesta carreira.')+
    grid(select('Início','starting',{base:'Da base',pro:'Profissional',elite:'Elite'},'pro'),select('Nível','difficulty',difficulties,0))+
    number('Orçamento inicial em R$','funds',30000000,0,999999999)+btn('Fundar clube','found','','btn-primary wide'))
  $('newLeague').onchange=()=>$('replace').innerHTML=opts(Object.fromEntries(REAL_CLUBS.filter(c=>c.leagueId===val('newLeague')).map(c=>[c.id,c.name])))
})
handle('found',()=>{
  if(!checkpoint())return
  state=upgrade(newSeasonState(val('newLeague'),val('replace')))
  const c=userClub();setIdentity(c);c.prestige={base:62,pro:74,elite:86}[val('starting')]
  c.cash=num('funds');c.capacity=c.prestige===62?6500:c.prestige===74?18000:55000
  c.players=buildRoster(c.leagueId,c.prestige).map(([name,pos,ovr,age])=>makePlayer(name,pos,ovr,val('starting')==='base'?rand(17,21):age))
  autoPickStarters(c);syncIdentity(c)
  state.rules.difficulty=Number(val('difficulty'));state.board=createBoardState(c.leagueId,c.id,state.clubs)
  state.news=[c.name+' foi fundado em '+c.city+'. '+c.bio]
  activate(state)
})
const difficulties={'-1':'Acessível','0':'Normal','1':'Difícil','2':'Lendário'}
handle('money',()=>{
  const c=userClub(),f=state.financeCenter
  layer('Clube e finanças',tip('Valores em reais. Zero nos limites libera o uso do caixa.')+
    grid(number('Saldo','cash',c.cash,-999999999,9999999999),number('Dívida','debt',f.debt,0,999999999),
      number('Limite por negócio','budget',c.budget??0,0,9999999999),number('Teto da folha','wageCap',c.wageCap??0,0,999999999),
      number('Torcida','fans',c.fans,0,100),number('Diretoria','board',state.board.confidence,0,100))+
    tip('A dívida será descontada em até 20 rodadas. A folha atual é de R$ '+payroll(c).toLocaleString('pt-BR')+'.')+btn('Aplicar','applyMoney','','btn-primary wide'),'mod')
})
handle('applyMoney',()=>{
  if(!checkpoint())return
  Object.assign(userClub(),{cash:num('cash'),fans:num('fans'),budget:num('budget')||null,wageCap:num('wageCap')||null})
  state.board.confidence=num('board');state.board.lowStreak=0
  state.financeCenter.debt=num('debt');state.financeCenter.debtInstallment=Math.ceil(num('debt')/20)
  saved()
})
handle('players',id=>{
  const c=getClub(id)||userClub()
  layer('Jogadores',select('Equipe','source',clubNames(),c.id)+select('Atleta','player',playerOpts(c.players))+btn('Editar atleta','playerForm','edit','btn-primary wide')+
    grid(btn('Criar jogador','playerForm','create'),btn('Revelar promessa','playerForm','young')),'mod')
  $('source').onchange=()=>actions.get('players')(val('source'))
})
handle('playerForm',mode=>{
  const c=getClub(val('source')),young=mode==='young'
  const p=mode==='edit'?c.players.find(p=>p.id===val('player')):makePlayer('Novo jogador','ATA',young?68:78,young?17:22,young)
  layer('Ficha do jogador',input('Nome','name',p.name)+grid(
    number('Idade','age',p.age,16,60),select('Posição','pos',list(positions),p.pos),
    number('Força','ovr',p.ovr,1,99),number('Potencial','potential',p.potential,1,99),
    number('Condição física','stamina',p.stamina,1,100),number('Moral','morale',p.morale,0,100),
    number('Valor em R$','value',p.value,1,999999999),number('Salário em R$','salary',p.salary,0,99999999),
    number('Contrato','contract',p.contract,1,10),select('Nacionalidade','nation',nationNames,p.nation||c.leagueId),
    select('Personalidade','trait',list(['Ambicioso','Leal','Líder','Competitivo']),p.trait),number('Vínculo','relation',p.relation??65,1,100))+
    (young?tip('Entrará na base de '+userClub().name):select('Destino','dest',clubNames(),c.id))+
    check('Curar lesões e liberar suspensão','heal',false)+btn('Confirmar','savePlayer','','btn-primary wide'),'players')
  handle('savePlayer',()=>{
    const dest=young?userClub():getClub(val('dest'))
    if(mode==='edit'&&dest!==c&&(c.players.length<=13||p.loan))return warn('Elenco curto ou jogador emprestado.')
    if(!checkpoint())return
    for(const k of ['age','ovr','potential','stamina','morale','value','salary','contract','relation'])p[k]=num(k)
    for(const k of ['name','pos','nation','trait'])p[k]=val(k)
    p.name||='Atleta';p.potential=Math.max(p.potential,p.ovr)
    if($('heal').checked){p.injury=null;p.suspendedGames=0;p.redPending=false}
    if(young)state.youth.unshift(p)
    else if(mode!=='edit'||dest!==c){
      if(mode==='edit')c.players.splice(c.players.indexOf(p),1)
      dest.players.push(p)
    }
    autoPickStarters(c);autoPickStarters(dest);saved('Ficha atualizada.')
  })
})
const rates={goals:'Gols',cards:'Cartões',injuries:'Lesões',market:'Transferências',growth:'Evolução dos jovens'}
handle('rules',()=>{
  const r=state.rules
  layer('Regras do mundo',select('Dificuldade','difficulty',difficulties,r.difficulty)+
    grid(select('Duração simulada','minutes',{45:'45 minutos',60:'60 minutos',90:'90 minutos',120:'120 minutos'},r.minutes),select('Velocidade','speed',{1:'1×',2:'2×',4:'4×'},r.speed))+
    title('Frequência','0 a 200%')+grid(...Object.entries(rates).map(([key,name])=>number(name,key,r[key],0,200)))+
    tip('100% é o ritmo padrão. Zero interrompe novas ocorrências. As punições e lesões existentes continuam até a recuperação.')+
    check('Impedimentos','offside',r.offside)+check('Aposentadorias','retire',r.retire)+check('Risco de demissão','sacking',r.sacking)+
    btn('Aplicar regras','applyRules','','btn-primary wide')+btn('Restaurar padrões','resetRules','','btn-secondary wide'),'mod')
})
handle('applyRules',()=>{
  if(!checkpoint())return
  for(const k in rates)state.rules[k]=num(k)
  for(const k of ['difficulty','speed','minutes'])state.rules[k]=Number(val(k))
  for(const k of ['offside','retire','sacking'])state.rules[k]=$(k).checked
  saved()
})
handle('resetRules',()=>{if(checkpoint()){state.rules={...defaults};saved('Regras originais restauradas.')}})
handle('scenario',()=>{
  const c=userClub()
  layer('Cenários e carreira',select('Próximo clube','nextClub',clubNames(),c.id)+grid(btn('Assumir agora','move'),btn('Gerar convite','invite'))+
    title('Simular calendário')+number('Ir para o início da rodada','round',Math.min(state.round+2,state.totalRounds),Math.min(state.round+1,state.totalRounds),state.totalRounds)+
    btn('Simular até lá','skip','','btn-secondary wide')+
    title('Desafios')+tip('O desafio da base e a reconstrução renovam o elenco. Restaure o backup para desfazer.')+
    grid(btn('Clube endividado','challenge','debt'),btn('Só a base','challenge','kids'),btn('Reconstrução','challenge','rebuild'),btn('Estrelas','challenge','stars')),'mod')
})
for(const key of ['move','invite'])handle(key,()=>{
  const c=getClub(val('nextClub'))
  if(c===userClub())return warn('Escolha outra equipe.')
  if(!checkpoint())return
  if(key==='move')return changeClub(c)
  state.jobOffers.unshift({id:uid('job'),clubId:c.id,leagueId:c.leagueId,expiresRound:state.round+4,salaryBoost:'+20%',note:'Convite direto'})
  saved('Convite disponível em Clube.')
})
handle('skip',()=>{if(checkpoint())skipTo(num('round')-1)})
handle('challenge',v=>{
  const c=userClub()
  if(!checkpoint())return
  if(v==='debt')Object.assign(state.financeCenter,{debt:80000000,debtInstallment:4000000})
  else if(v==='stars')for(const p of c.players){p.ovr=Math.max(92,p.ovr);p.potential=99;p.value=calcMarketValue(p.ovr,p.age)}
  else{
    for(const p of c.players){
      if(p.loan){const lender=getClub(p.loan.fromClubId);delete p.loan;lender.players.push(p)}
      else {p.starter=false;state.market.push(p)}
    }
    c.players=buildRoster(c.leagueId,69).map(([name,pos,ovr,age])=>v==='kids'?academy(c,pos):makePlayer(name,pos,ovr,age))
    c.cash=v==='kids'?1000000:25000000;prepareClub(c)
    state.incomingOffers=[]
  }
  saved('Desafio aplicado.')
})
handle('kits',()=>layer('Pacotes de dados',tip('Transfira identidade, uniformes, treinadores e elencos entre carreiras. A importação mantém a tabela e só é permitida antes da primeira rodada.')+
  btn('Exportar pacote','pack','','btn-primary wide')+btn('Importar pacote','loadKit','','btn-secondary wide'),'mod'))
handle('pack',()=>exportJSON({format:'FN1',clubs:state.clubs.map(({id,name,city,short,coach,nick,primary,secondary,awayColor,thirdColor,crest,style,stadium,players})=>({id,name,city,short,coach,nick,primary,secondary,awayColor,thirdColor,crest,style,stadium,
  players:players.map(({name,pos,ovr,age,nation,potential})=>({name,pos,ovr,age,nation,potential}))}))},'footnext-clubes.json'))
handle('loadKit',()=>{importingKit=true;$('importFileInput').click()})
function importKit(pack){
  assertData(state&&pack.format==='FN1'&&Array.isArray(pack.clubs)&&pack.clubs.length===state.clubs.length)
  if(state.round!==0)return warn('Importe antes da primeira rodada.')
  const copy=structuredClone(state)
  const ids=new Set()
  for(const item of pack.clubs){
    const c=copy.clubs.find(c=>c.id===item.id)
    assertData(c&&!ids.has(c.id)&&item.players.length>=11&&item.players.length<=100)
    ids.add(c.id)
    for(const k of ['name','city','short','coach','nick','primary','secondary','awayColor','thirdColor','crest','style','stadium'])if(item[k])c[k]=clean(item[k])
    c.players=item.players.map(v=>{
      assertData(Object.hasOwn(POS_ORDER,v.pos)&&v.age>=16&&v.age<=60&&v.ovr>0&&v.ovr<=99&&typeof v.name==='string')
      return {...makePlayer(clean(v.name),v.pos,Number(v.ovr),Number(v.age)),nation:clean(v.nation)||c.leagueId,potential:clamp(Number(v.potential)||v.ovr,v.ovr,99)}
    })
    autoPickStarters(c)
  }
  copy.watch=[];copy.incomingOffers=[]
  validateCareer(copy);if(!checkpoint())return
  activate(copy);state.clubs.forEach(syncIdentity);saved('Pacote importado.')
}
