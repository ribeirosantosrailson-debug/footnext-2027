// Render the same shirt palette in the editor, pre-match screen, live view and replay.
const rgbOf=color=>{
  let hex=(color||'#111111').slice(1)
  if(hex.length===3)hex=hex.split('').map(c=>c+c).join('')
  return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
}
const separation=(a,b)=>{
  const x=rgbOf(a),y=rgbOf(b)
  return Math.hypot(...x.map((v,i)=>(v-y[i])*[.9,1.2,.8][i]))
}
const altKit=c=>c.awayColor||(separation(c.primary,c.secondary)>120?c.secondary:separation(c.primary,'#ffffff')>198?'#ffffff':'#102442')
function palette(c,choice){
  const primary=choice===1?altKit(c):choice===2?c.thirdColor||'#57e2b2':c.primary
  const trim=choice?c.primary:c.secondary
  const secondary=separation(primary,trim)>100?trim:separation(primary,'#fff')>184?'#ffffff':'#102442'
  return {primary,secondary,style:choice===2?'sash':choice===1?'solid':c.style}
}
function bestAway(h,a){
  const choices=[0,1,2]
  return choices.find(k=>separation(h.primary,palette(a,k).primary)>=160)??
    choices.sort((i,j)=>separation(h.primary,palette(a,j).primary)-separation(h.primary,palette(a,i).primary))[0]
}
function shirt(c,choice,size=62){
  const {primary:p,secondary:s,style}=palette(c,choice)
  const seam=style==='sash'?'M16 17L54 52':style==='half'?'M45 12V60':style==='hoops'?'M16 25H56M16 39H56M16 53H56':style==='stripes'?'M27 10V60M45 10V60':''
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 72 72">
    <path d="M25 6Q36 17 47 6L60 11 70 29 57 35 54 28V63Q36 66 18 63V28L15 35 2 29 12 11Z" fill="${p}" stroke="#ffffff8c"/>
    <path d="${seam}" stroke="${s}" stroke-width="${style==='half'?17:style==='sash'?9:6}"/>
    <path d="M24 6Q36 25 48 6M4 27L15 32M57 32L68 27" fill="none" stroke="${s}" stroke-width="4"/>
    <path d="M13 13L18 27V63L24 61ZM59 13 54 27V63L48 61Z" fill="#02071336"/>
    <path d="M42 23h7v5l-3.5 3-3.5-3z" fill="${c.primary}" stroke="white" stroke-width="1.4"/>
    <path d="M21 20 28 13H32L27 56H21Z" fill="#ffffff12"/></svg>`
}
function fittingRoom(){
  const c={id:'custom',short:val('short').toUpperCase(),crest:val('crest'),style:val('pattern'),primary:val('primary'),secondary:val('secondary'),awayColor:val('awayColor'),thirdColor:val('thirdColor')}
  $('kitPreview').innerHTML=renderCrest(c,39)+[0,1,2].map(i=>shirt(c,i)).join('')
}
document.addEventListener('input',e=>{
  if($('kitPreview')&&['short','primary','secondary','awayColor','thirdColor','crest','pattern'].includes(e.target.id))fittingRoom()
})
function chooseKits(m){
  const root=$('kitSelect')
  root.innerHTML=m.clubs.map((c,i)=>`<button class="shirtPick" ${act('shirt',i)} aria-label="Trocar camisa de ${c.short}">${shirt(c,m.kitNumbers[i],52)}
    <div>${c.short}<small>Camisa ${m.kitNumbers[i]+1}  ›</small></div></button>`).join('')
  m.kits=m.clubs.map((c,i)=>palette(c,m.kitNumbers[i]))
  $('clash').textContent=separation(m.kits[0].primary,m.kits[1].primary)<120?'Cores parecidas. Toque em uma camisa para trocar.':'Toque nas camisas para escolher o uniforme.'
}
function shotMap(r){
  if(!r.chances?.length)return ''
  const pins=r.chances.map((e,i)=>{
    const x=clamp(e.at[0]*100,4,96),y=clamp(e.at[1]*100,6,94)
    return `<button class="pin side${e.side} ${e.goal?'netted':''}" ${act('replay',i)} style="left:${x}%;top:${y}%;--pin:${8+Math.round(e.xg*17)}px" aria-label="${e.min} minutos, ${e.text}"></button>`
  }).join('')
  return title('Mapa de chutes','Toque para rever')+`<div class="shotMap">
    <svg viewBox="0 0 320 166" preserveAspectRatio="none" fill="none" stroke="#d1efe459" stroke-width="1.2"><path d="M160 0V166M0 35H50V131H0M0 60H18V106H0M320 35H270V131H320M320 60H302V106H320"/><circle cx="160" cy="83" r="23"/><circle cx="160" cy="83" r="1"/></svg>${pins}</div>
    <div class="mapKey"><b>● ${r.a} →</b><span>Gols preenchidos</span><b>← ${r.b} ●</b></div>`
}
function celebrate(){
  if((state?.settings||preferences).graphics==='Baixo'||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  const box=document.createElement('div')
  box.className='confetti';document.body.append(box)
  for(let i=0;i<62;i++){
    const piece=document.createElement('i')
    piece.style.left=Math.random()*100+'%'
    piece.style.background=['#69ffbe','#d5e5ff','#fdc564','#ffffff'][i%4]
    box.append(piece)
    piece.animate([{transform:'translateY(-30px)'},{transform:`translate(${rand(-130,130)}px, 105vh) rotate(${rand(4,9)}turn)`}],{delay:Math.random()*650,duration:1600+Math.random()*1200})
  }
  setTimeout(()=>box.remove(),3500)
}
