// Контроллер редактора. Все изменения физических соединений идут через ядро.
const Topology=(()=>{
 const {esc,icon}=LanDiagram
 let tools,net,s,root,svg,panel,drag,pending,observer,timer,active=[],warning='',blocked=false
 const $n=id=>root.querySelector('#net-'+id)
 const button=(act,text,css='')=>`<button type="button" class="${css}" data-act="${act}">${text}</button>`
 const opts=(list,value)=>list.map(([id,text])=>`<option value="${id}" ${value===id?'selected':''}>${esc(text)}</option>`).join('')
 const nodes=()=>net.state.nodes.map(n=>[n.id,n.name])
 const chosen=()=>net.state.nodes.find(n=>n.id===s.selected)
 const last=()=>s.last
 function start(){
  stop();tools=LanPanels.create();blocked=false;warning=''
  try{s=LanSession.restore(localStorage)}catch{blocked=true;s=LanSession.create();warning='Не удалось прочитать сохранение. Исходная копия сохранена, автозапись отключена.'}
  net=new LanCore.Network(s.state)
  if(!chosen())s.selected=nodes()[0]?.[0]||null
  pending=null;active=[]
  net.subscribe(e=>{if(e.kind==='frames')active.push(e)})
 }
 function stop(){
  observer?.disconnect();if(timer)clearTimeout(timer);drag=null
  if(root?.classList.contains('net-full'))document.body.classList.remove('net-lock')
  root=null
 }
 function open(){
  Template.leave();$('voice')?.pause();start()
  if(location.protocol!=='file:')history.replaceState(null,'','/'+location.search+'#topology')
  renderMenu(2);document.title='Топология · LANW'
  view.innerHTML=`<section class="network" id="network">
  <div class="net-head"><div><div class="label">LANW　 /　 ПРАКТИКА</div><h1 id="net-title">Топология</h1></div>
  <div class="net-tools">${button('exit','← К практике')}${button('wide','Развернуть')}${button('reset','Сбросить')}</div></div>
  <div id="net-tabs" class="net-tools"></div><div id="net-map"><div class="net-palette"><b>Добавить</b>${[...LanCore.types].map(([key,v])=>button('add:'+key,icon(key)+esc(v.label))).join('')}</div>
  <div class="net-grid"><div class="net-work">
   <div class="net-controls">${button('out','−')}<output id="net-scale"></output>${button('in','+')}${button('fit','Уместить')}${button('undo','Отменить ход')}</div>
   <svg id="net-field" role="group" aria-label="Схема сети. Выбери устройство и перемещай стрелками." tabindex="0"></svg>
   <div class="net-legend"><span>● Связь</span><span>× Разрыв</span><span>! Ошибки</span><span>⇢ Передача</span></div>
   <div class="net-message" role="status" id="net-message"></div>
  </div><aside id="net-panel"></aside></div>
  </div><div id="net-pane" hidden></div><div id="net-status" role="status"></div>
  <div class="net-test" id="net-test"></div>
  <small id="net-save"></small></section>`
  root=$('network');svg=$n('field');panel=$n('panel')
  root.onclick=click;root.onchange=change;root.onkeydown=key;root.onsubmit=submit
  root.oninput=e=>{if(e.target.id==='net-input')LanPanels.session(tools,chosen()).draft=e.target.value}
  svg.onpointerdown=down;svg.onpointermove=move;svg.onpointerup=up;svg.onpointercancel=cancel
  svg.onwheel=e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12,e.offsetX,e.offsetY)}
  observer=new ResizeObserver(()=>{if(!root||tools.tab!=='map')return;if(s.view.auto)fit();else paint()})
  observer.observe(svg)
  if(s.view.auto)fit()
  redraw();window.scrollTo(0,0)
 }
 function save(){
  if(!blocked)try{LanSession.save(localStorage,s,net);warning=''}catch{warning='Нет доступа к хранилищу. Изменения действуют до выхода.'}
  $n('save').textContent=warning||'Схема сохранена в этом браузере · Виртуальное время '+net.state.time+' с'
 }
 function paint(){
  svg.innerHTML=LanDiagram.paint(net,s,active)
  $n('scale').textContent=Math.round(100*s.view.zoom)+'%'
  root.querySelector('[data-act="undo"]').disabled=!s.undo
 }
 function fit(){s.view=LanDiagram.fit(net,svg.clientWidth,svg.clientHeight);paint()}
 function zoom(factor,x=svg.clientWidth/2,y=svg.clientHeight/2){
  const v=s.view,z=Math.max(.16,Math.min(3,v.zoom*factor)),r=z/v.zoom
  s.view={x:x+(v.x-x)*r,y:y+(v.y-y)*r,zoom:z,auto:false};paint();save()
 }
 function redraw(message=''){
  const map=tools.tab==='map'
  $n('map').hidden=!map;$n('pane').hidden=map
  $n('tabs').innerHTML=LanPanels.nav(tools)
  $n('title').textContent=LanPanels.tabs[tools.tab]
  $n('status').textContent=map?'':message
  if(map){
  if(s.view.auto)fit();else paint()}
  const n=chosen()
  const list=n?n.ports.map(({id})=>{
   const i=net.info(id)
   return button('port:'+id,`<b>${i.up?'●':i.p.on?'○':'×'} ${esc(i.name)}</b><span>${i.l?esc(i.remote.node.name):i.medium} · ${i.status}${i.p.fcs?' · ! '+i.p.fcs:''}${i.l&&active.some(e=>e.id===i.l.id)?'<em class="net-tx"> ⇢</em>':''}</span>`,(i.up?'live ':'')+(s.port===id?'current':''))
  }).join(''):''
  if(n&&!n.ports.some(p=>p.id===s.port))s.port=null
  $n('pane').innerHTML=map?'':LanPanels.render(net,n,s,tools)
  if(tools.tab==='cli'&&$n('output'))$n('output').scrollTop=$n('output').scrollHeight
  panel.innerHTML=n?`<div class="label">${esc(LanCore.types.get(n.type).label)}</div>
  <select id="net-node" aria-label="Устройство">${opts(nodes(),n.id)}</select>
  <div class="net-ports">${list}</div>${s.port?details(net.info(s.port)):''}
  <details><summary>Положение и удаление</summary><div class="net-tools">${['←','↑','↓','→'].map((v,i)=>button('move:'+i,v)).join('')}${button('remove','Удалить узел')}</div></details>`:'Добавь устройство из палитры.'
  const line=pending?net.port(pending.origin):null
  $n('message').innerHTML=esc(message||'Перетащи узел или полотно. Выбери порт в карточке устройства, чтобы подключить кабель.')+
   (line?'<div>От '+esc(line.node.name)+' / '+esc(line.name)+' · Выбери другой узел и порт. '+button('cancel','Отмена')+'</div>':'')
  const result=last()
  // На маленьком экране подписи схемы можно прочесть и без масштабирования.
  const routes=net.state.links.map(l=>{
   const a=net.info(l.a),b=net.info(l.b)
   return button('line:'+l.id,esc(a.node.name)+' / '+esc(a.name)+' ↔ '+esc(b.node.name)+' / '+esc(b.name)+' · '+(a.medium==='RJ45'?'UTP':'Оптика')+' · '+(a.up?a.rate+' Мбит/с':a.status))
  }).join('')
  if(routes)$n('message').innerHTML+='<details class="net-routes"><summary>Соединения · '+net.state.links.length+'</summary>'+routes+'</details>'
  $n('test').innerHTML=`<div><div class="label">Тест Ethernet</div><b>6 000 кадров · 60 с</b></div>
   <label>Откуда<select id="net-from">${opts(nodes(),s.from)}</select></label>
   <label>Куда<select id="net-to">${opts(nodes(),s.to)}</select></label>
   ${button('send','Запустить тест','cta')}
   <output role="status">${!result?'Выбери два узла':result.steps.length?'Доставлено '+Number(result.delivered)+' / 6 000 · Потери '+(6000-result.delivered):'Пути Ethernet нет'}</output>`
  save()
 }
 function details(i){
  const l=i.l
  return `<div class="net-details"><b>${esc(i.name)} · ${i.medium} · ${i.rate} Мбит/с</b>
   <p>RX ${i.p.rx}　TX ${i.p.tx}　FCS ${i.p.fcs}</p>
   ${l?'<p>↔ '+esc(i.remote.node.name)+' / '+esc(i.remote.name)+'</p>':''}
   <div class="net-tools">${button('toggle',i.p.on?'Отключить порт':'Включить порт')}
   ${l?button('rewire','Переподключить')+button('unlink','Снять кабель')+
    button('health:noise','Помехи')+button('health:broken','Обрыв')+button('health:ok','Заменить кабель'):
    button('wire','Подключить кабель','cta')}</div></div>`
 }
 function select(id){
  s.selected=id;s.port=null
  redraw()
 }
 function change(e){
  const {id,value}=e.target
  if(id==='net-node'||id==='net-device')select(value)
  if(id==='net-more'&&value)command('tab',value)
  if(id==='net-kind'||id==='net-filter'){tools[id.slice(4)]=value;redraw()}
  if(id==='net-from'||id==='net-to'){s[id.slice(4)]=value;s.last=null;redraw()}
 }
 function click(e){
  const b=e.target.closest('[data-act]')
  if(!b)return
  const [act,arg]=b.dataset.act.split(/:(.*)/s)
  try{command(act,arg)}catch(err){redraw(err.message)}
 }
 function command(act,arg){
  let msg=''
  const id=s.selected,port=s.port,l=net.cable(port)
  if(act==='exit'){stop();go(2);return}
  if(act==='tab'){tools.tab=arg;pending=null}
  if(act==='page')tools.page=arg
  if(act==='journal'){tools.tab='logs';tools.filter=id;tools.kind=''}
  if(act==='all'){tools.filter='';tools.kind=''}
  if(act==='sample'){
   const input=$n('input')
   LanPanels.session(tools,chosen()).draft=input.value=arg;input.focus();return
  }
  if(['disable','enable','reset-counters'].includes(act)){
   const i=LanOps.configure(net,chosen(),net.port(port).name,act)
   msg=i.name+' · '+(act==='reset-counters'?'Счётчики сброшены':i.status)
   active=[];s.last=null
  }
  if(act==='wide'){
   const full=root.classList.toggle('net-full')
   document.body.classList.toggle('net-lock',full)
   root.querySelector('[data-act="wide"]').textContent=full?'Свернуть':'Развернуть'
   return
  }
  if(act==='in'||act==='out')return zoom(act==='in'?1.25:.8)
  if(act==='fit'){fit();save();return}
  if(act==='undo'&&s.undo){net.move(s.undo.id,s.undo.x,s.undo.y);s.undo=null}
  if(act==='move'){shift(id,+arg);paint();save();return}
  if(act==='cancel')pending=null
  if(act==='reset'){
   if(!confirm('Вернуть исходную схему фермы и сбросить счётчики?'))return
   if(!blocked)try{localStorage.removeItem(LanSession.key)}catch{blocked=true}
   open();return
  }
  if(act==='add'){
   const pts=Object.values(net.state.layout)
   let x=0,y=215
   while(pts.some(p=>Math.abs(p.x-x)<170&&Math.abs(p.y-y)<120)){
    x+=300;if(x>600){x=0;y+=180}
   }
   s.selected=net.add(arg,x,y);s.view.auto=true;s.port=null
   if(!s.from)s.from=s.selected
   if(!s.to||s.to===s.from)s.to=s.selected
  }
  if(act==='remove'){
   if(!confirm('Удалить устройство и все его кабели?'))return
   net.remove(id);tools.sessions.delete(id);s.selected=nodes()[0]?.[0]||null;s.port=null;s.undo=null;pending=null
   if(s.from===id)s.from=s.selected||''
   if(s.to===id)s.to=nodes().find(([k])=>k!==s.from)?.[0]||s.from
  }
  if(act==='line'){
   const cable=net.line(arg)
   s.port=cable.a;s.selected=net.port(cable.a).node.id
  }
  if(act==='port'){
   if(pending){
    net.connect(pending.origin,arg,pending.id)
    msg='Кабель подключён';pending=null;s.last=null;active=[]
   }
   s.port=arg
  }
  if(act==='wire'||act==='rewire'){
   pending={origin:port,id:l?.id};msg='Закреплён выбранный конец кабеля.'
  }
  if(act==='toggle')net.setPort(port,!net.port(port).p.on)
  if(act==='unlink')net.disconnect(l.id)
  if(act==='health')net.setCable(l.id,arg)
  if(['toggle','unlink','health','remove','add'].includes(act)){
   pending=null;s.last=null;active=[]
  }
  if(act==='send'){
   active=[];s.last=null;s.last=net.send('ethernet',{from:s.from,to:s.to})
   msg=s.last.steps.length?'Тест завершён. Световые штрихи показывают пройденный путь.':'Проверь соединения. Пересылка между портами маршрутизатора пока не моделируется.'
   animate()
  }
  redraw(msg)
  if((act==='wire'||act==='rewire')&&svg.clientWidth<660)svg.scrollIntoView({block:'center'})
 }
 // Мышь и касание работают в одной системе координат. Сдвиг схемы не меняет сеть.
 function down(e){
  if(e.button!==0||drag)return
  const id=e.target.closest('[data-node]')?.dataset.node
  const line=e.target.closest('[data-line]')?.dataset.line
  const pos=id?net.state.layout[id]:s.view
  drag={id,line,x:e.clientX,y:e.clientY,start:{...pos},pointer:e.pointerId}
  svg.setPointerCapture(e.pointerId)
 }
 function move(e){
  if(!drag||drag.pointer!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<4)return
  drag.moved=true
  const {id,start}=drag
  s.view.auto=false
  if(id)net.move(id,start.x+dx/s.view.zoom,start.y+dy/s.view.zoom)
  else Object.assign(s.view,{x:start.x+dx,y:start.y+dy})
  paint()
 }
 function cancel(){if(!drag)return
  if(drag.id)net.move(drag.id,drag.start.x,drag.start.y)
  else s.view=drag.start
  drag=null;paint()
 }
 function up(e){
  if(!drag||drag.pointer!==e.pointerId)return
  const {id,line,start,moved}=drag;drag=null
  if(id){
   if(moved)s.undo={id,...start}
   select(id)
   if(!moved&&svg.clientWidth<660)panel.scrollIntoView({block:'nearest'})
  }else if(line&&!moved){
   const l=net.line(line)
   s.port=l.a;s.selected=net.port(l.a).node.id;redraw()
  }else save()
 }
 function shift(id,i){
  const p=net.state.layout[id]
  s.undo={id,...p};s.view.auto=false
  net.move(id,p.x+[-24,0,24,0][i],p.y+[0,-24,0,24][i])
 }
 function animate(){
   clearTimeout(timer)
   timer=setTimeout(()=>{if(!root)return;active=[];paint();panel.querySelectorAll('.net-tx').forEach(el=>el.remove())},3200)
 }
 // Буфер и история раздельные для каждого узла и живут только до выхода.
 function submit(e){
  if(e.target.id!=='net-form')return
  e.preventDefault()
  const n=chosen(),t=LanPanels.session(tools,n),input=$n('input').value.trim()
  if(!input)return
  t.history=[...t.history,input].slice(-40);t.cursor=t.history.length;t.draft=''
  active=[]
  try{
   const r=LanOps.run(net,n,input)
   if(r.port)s.port=r.port
   if(r.changed)s.last=null
   if(r.result){s.last=r.result;s.from=r.result.from;s.to=r.result.to}
   if(r.clear)t.lines=[]
   else t.lines.push(n.name+' › '+input+'\n'+r.text)
  }catch(err){t.lines.push(n.name+' › '+input+'\nОшибка · '+err.message)}
  t.lines=t.lines.slice(-40)
  if(active.length)animate()
  redraw();$n('input').focus()
 }
 function key(e){
  if(e.target.id==='net-input'&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault()
   const t=LanPanels.session(tools,chosen())
   t.cursor=Math.max(0,Math.min(t.history.length,t.cursor+(e.key==='ArrowUp'?-1:1)))
   e.target.value=t.history[t.cursor]??t.draft
   return
  }
  if(e.key==='Escape'){command(pending?'cancel':root.classList.contains('net-full')?'wide':'cancel');return}
  const id=e.target.closest('[data-node]')?.dataset.node
  if(!id)return
  const i=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
  if(i<0&&!['Enter',' '].includes(e.key))return
  e.preventDefault()
  if(i>=0)shift(id,i)
  select(id);svg.querySelector('[data-node="'+id+'"]').focus()
 }
 return {open,stop}
})()
