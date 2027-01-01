// Отрисовка сети в SVG: иконки, узлы, кабели и движение кадра. Положение и подсветка не влияют на симуляцию.
// SVG строится по снимку. Геометрия и подсветка не влияют на передачу кадров.
const LanDiagram=(()=>{
 const icons={
  router:'<ellipse cx="22" cy="12" rx="19" ry="8"/><path d="M3 12v13c0 11 38 11 38 0V12M12 12h20m-5-3 5 3-5 3m-10 0-5-3 5-3"/>',
  switch:'<rect x="2" y="6" width="40" height="24" rx="5"/><path d="M8 13h4m4 0h4m4 0h4m4 0h4M8 21h4m4 0h4m4 0h4m4 0h4" stroke-width="4"/>',
  pc:'<rect x="3" y="2" width="38" height="25" rx="4"/><path d="M22 27v7m-10 0h20M4 21h36"/>',
  camera:'<path d="M3 5h31l6 7-5 10H6L3 5Zm30 7h7M19 22l-5 10H5m0-4v7"/><circle cx="30" cy="15" r="3"/>'
 }
 const icon=t=>`<svg viewBox="0 0 44 38" width="36" height="32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[t]||icons.pc}</svg>`
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 // Вычисление масштаба и положения содержимого для доступного поля.
 function fit(net,w,h,lead=[]){
  const pts=Object.values(net.state.layout).concat(lead.filter(p=>!p.port))
  if(!pts.length)return {x:w/2,y:h/2,zoom:1,auto:true}
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y)
  const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys)
  const zoom=Math.min(1.45,w/(dx+176),h/(dy+172))
  return {x:w/2-(Math.min(...xs)+dx/2)*zoom,y:h/2-(Math.min(...ys)+dy/2)*zoom,zoom,auto:true}
 }
 // Геометрия линии между портами.
 function cable(net,l,s,active){
  const a=net.info(l.a),b=net.info(l.b),p=net.state.layout[a.node.id],q=net.state.layout[b.node.id]
  const x=q.x-p.x,y=q.y-p.y,wide=Math.abs(x)>=Math.abs(y)
  // Точки примыкания разнесены по стороне карточки, включая параллельные линии.
  function dock(info,pt,sign){
   const links=net.state.links.filter(k=>[k.a,k.b].some(id=>net.port(id).node===info.node))
   const delta=links.length<=1?0:(links.indexOf(l)/(links.length-1)-.5)*(wide?52:80)
   return wide?[pt.x+sign*56,pt.y+delta]:[pt.x+delta,pt.y+sign*42]
  }
  const sign=(wide?x:y)>=0?1:-1
  const [u,v]=dock(a,p,sign),[r,t]=dock(b,q,-sign)
  const mx=(u+r)/2,my=(v+t)/2
  const d=wide?`M${u} ${v}C${mx} ${v} ${mx} ${t} ${r} ${t}`:`M${u} ${v}C${u} ${my} ${r} ${my} ${r} ${t}`
  const selected=[l.a,l.b].includes(s.port)
  const text=!a.p.on||!b.p.on?'Выкл.':!a.up?'Обрыв':a.rate+' Мбит/с'
  function end(i,x,y,k){
   const label=i.name+(i.p.fcs?' · ! '+i.p.fcs:'')
   // Подписи выводим с внешней стороны изгиба, чтобы они не закрывали скорость.
   const dy=Math.abs(t-v)<62&&(t-v)*k*sign<0?22:-16
   const pos=wide?'x="'+(x+7*k)+'" y="'+(y+dy)+'" text-anchor="'+(k>0?'start':'end')+'"':'x="'+(x+10)+'" y="'+(y+14*k)+'" text-anchor="start"'
   return `<g data-plug="${i.p.id}" class="lan-plug"><title>Перетащи конец · ${esc(i.node.name)} · ${esc(i.name)} · ${i.status}</title>
   ${i.up?`<circle class="net-led" cx="${x}" cy="${y}" r="5"/>`:`<path class="net-down" d="M${x-4} ${y-4}l8 8m-8 0 8-8"/>`}
   ${active?`<circle class="net-pulse" cx="${x}" cy="${y}" r="9"/>`:''}
   <text ${pos} class="net-end ${i.p.fcs?'net-fcs':''}">${esc(label)}</text><circle class="lan-grip" cx="${x}" cy="${y}" r="${Math.max(9,11/s.view.zoom)}"/></g>`
  }
  return `<g data-line="${l.id}" class="net-link ${!a.up?'off':l.health==='noise'?'noisy':''} ${selected?'selected':''}">
   <path d="${d}" class="net-hit"/><path d="${d}" class="net-wire"/>
   ${active?'<path class="net-flow '+(active.out===l.a?'':'reverse')+'" d="'+d+'"/>':''}
   <g transform="translate(${mx},${my})"><rect x="-67" y="-10" width="134" height="20" rx="7"/><text y="4" text-anchor="middle">${a.medium==='RJ45'?'UTP':'Оптика'} · ${text}</text></g>
   ${end(a,u,v,sign)}${end(b,r,t,-sign)}</g>`
 }
 // Формирование SVG по текущему снимку сети и выбранной подсветке.
 function paint(net,s,active=[],op=null){
  const {x,y,zoom}=s.view
  const wires=net.state.links.filter(l=>l.id!==op?.line).map(l=>cable(net,l,s,active.find(e=>e.id===l.id))).join('')
  const nodes=net.state.nodes.map(n=>{
   const pos=net.state.layout[n.id],up=n.ports.filter(p=>net.info(p.id).up).length
   return `<g role="button" tabindex="0" aria-label="${esc(n.name)} · ${up} активных портов" data-node="${n.id}" class="net-node ${op?.target===n.id?'snap':''} ${s.selected===n.id?'chosen':''}" transform="translate(${pos.x},${pos.y})">
   <rect x="-56" y="-42" width="112" height="84" rx="14"/><g transform="translate(-18 -34)">${icon(n.type)}</g>
   <text y="17" text-anchor="middle">${esc(n.name)}</text><text class="net-sub" y="32" text-anchor="middle">${up?'● '+up+' / '+n.ports.length:'○ Нет связи'}</text></g>`
  }).join('')
  const loose=s.lead&&(!op||op.line)?LanCables.draw(net,s.lead,zoom):''
  const ghost=op?LanCables.draw(net,op.ends,zoom,true):''
  return `<g transform="translate(${x},${y}) scale(${zoom})">${nodes}${wires}${loose}${ghost}</g>`
 }
 return {icon,paint,fit,esc}
})()
