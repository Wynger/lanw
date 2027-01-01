// Контроллер рабочего поля: песочница и встроенные стенды. Ядро моделирует сеть; редактор управляет событиями, панелями, сохранением и SVG.
// Контроллер редактора. Все изменения физических соединений идут через ядро.
const Topology=(()=>{
 const {esc,icon}=LanDiagram
 let disposeMenu,pingTask
 let slot=0,storage
 let lessonHost,drop,tools,net,s,root,svg,panel,drag,pending,observer,timer,active=[],warning='',blocked=false
 const $n=id=>root.querySelector('#net-'+id)
 const button=(act,text,css='')=>`<button type="button" class="${css}" data-act="${act}">${text}</button>`
 const opts=(list,value)=>list.map(([id,text])=>`<option value="${id}" ${value===id?'selected':''}>${esc(text)}</option>`).join('')
 const nodes=()=>net.state.nodes.map(n=>[n.id,n.name])
 const chosen=()=>net.state.nodes.find(n=>n.id===s.selected)
 const last=()=>s.last
 function start(host){
  stop();tools=LanPanels.create();blocked=false;warning=''
  // Встроенный стенд получает снимок попытки и не открывает свободную сеть.
  lessonHost=host
  if(host)s=host.session
  else try{s=LanSession.restore(storage)}catch{blocked=true;s=LanSession.create();warning='Не удалось прочитать сохранение. Исходная копия сохранена, автозапись отключена.'}
  net=new LanCore.Network(s.state)
  if(!chosen())s.selected=nodes()[0]?.[0]||null
  drop=null;pending=null;active=[]
  net.subscribe(e=>{if(e.kind==='frames')active.push(e);host?.observe(net,e)})
 }
 // Таймер привязан к активному стенду. Чужая попытка не получит его события.
 function cancelPing(){
  if(!pingTask)return
  clearTimeout(pingTask.timer)
  pingTask.cancel()
  pingTask=null
 }
 // Запуск серии ping и таймера; остановка должна отменять активную задачу.
 function runPing(step,terminal,prefix=''){
  cancelPing()
  let text=''
  const write=value=>{
   text=prefix+value
   if(terminal)terminal.lines[terminal.lines.length-1]=text
   else tools.reply=text
  }
  if(terminal){terminal.lines.push('');terminal.lines=terminal.lines.slice(-40)}
  const job=pingTask={cancel:()=>write(text.slice(prefix.length)+'\nПроверка прервана')}
  function tick(first=false){
   if(job!==pingTask)return
   const result=step()
   write(result.text)
   if(first){
    redraw()
    if(terminal)$n('input').focus()
   }else{
    // Не пересоздаём поле ввода и меню, пока пользователь набирает команду.
    const out=$n(terminal?'output':'echo')
    out.textContent=terminal?terminal.lines.join('\n\n'):text
    out.scrollTop=out.scrollHeight
    save()
   }
   if(active.length)animate()
   if(result.done)pingTask=null
   else job.timer=setTimeout(tick,1000)
  }
  tick(true)
 }
 function stop(){
  cancelPing()
  disposeMenu?.();disposeMenu=null
  observer?.disconnect();if(timer)clearTimeout(timer);drag=null
  if(root?.classList.contains('net-full'))document.body.classList.remove('net-lock')
  root=null;lessonHost=null
 }
 // Каждая копия получает отдельный ключ. Возврат к основной сети не меняет копию.
 // Читает список сохранённых копий свободной сети из отдельного ключа.
 function slots(){try{return JSON.parse(localStorage.getItem('lanw.copies')||'[]')}catch{return []}}
 // Снимок сети и рабочего поля для сохранения или копирования.
 function snapshot(title,session){
  const list=slots(),id=list.length+1
  const copy={...session,initial:session.state,undo:null,mode:'editor'}
  localStorage.setItem('lanw.copy.'+id,JSON.stringify(copy))
  localStorage.setItem('lanw.copies',JSON.stringify([...list,{title,base:copy}]))
  return id
 }
 function fork(id,session){
  const key=snapshot('Урок '+String(id).padStart(3,'0'),{...session,origin:id})
  open(key)
 }
 // Свободный режим редактора: открывает отдельное сохранение.
 function open(index=0){
  slot=slots()[index-1]?index:0
  storage=slot?{getItem:()=>localStorage.getItem('lanw.copy.'+slot),setItem:(_,v)=>localStorage.setItem('lanw.copy.'+slot,v)}:localStorage
  Template.leave();$('voice')?.pause();start()
  if(location.protocol!=='file:')history.replaceState(null,'','/'+location.search+'#topology'+(slot?'-'+slot:''))
  renderMenu(2);document.title='Топология · LANW'
  mount(view)
  $n('report').innerHTML=`<div class="net-tools">${button('snapshot','Сохранить снимок')}${button('slot:0','Основная сеть'+(!slot?' ✓':''))}
   ${slots().map((v,i)=>button('slot:'+(i+1),esc(v.title)+' #'+(i+1)+(slot===i+1?' ✓':''))).join('')}
   ${s.origin!=null?button('backlesson','Вернуться к уроку'):''}</div>`
 }
 // Встроенный режим: подключает конкретный стенд урока/смены без подмены его сохранения песочницей.
 function embed(el,host){
  start(host)
  Object.assign(tools,host.session.panel||{})
  mount(el)
 }
 // Разметка рабочего поля и установка обработчиков взаимодействия.
 function mount(el){
  el.innerHTML=`<section class="network" id="network">
  <div class="net-head"><div><div class="label">LANW　 /　 ПРАКТИКА</div><h1 id="net-title">Топология</h1></div>
  <div class="net-tools">${lessonHost?'':button('exit','← В лабораторию')}${button('wide','Развернуть')}${button('reset','Сбросить')}</div></div>
  <div id="net-tabs" class="net-tools"></div>${lessonHost?'':LanMenu.roadmap()}<div id="net-map"><div class="net-palette"><b>Добавить</b><span id="net-spool"></span>${lessonHost?'':[...LanCore.types].map(([key,v])=>button('add:'+key,icon(key)+esc(v.label))).join('')}</div>
  <div class="net-grid"><div class="net-work">
   <div class="net-controls">${button('out','−')}<output id="net-scale"></output>${button('in','+')}${button('fit','Уместить')}${button('undo','Отменить ход')}</div>
   <svg id="net-field" role="group" aria-label="Схема сети. Выбери устройство и перемещай стрелками." tabindex="0"></svg>
   <div id="net-picker" hidden></div>
   <div class="net-legend"><span>● Связь</span><span>× Разрыв</span><span>! Ошибки</span><span>⇢ Передача</span></div>
   <div class="net-message" role="status" id="net-message"></div>
  </div><aside id="net-panel"></aside></div>
  </div><div id="net-pane" hidden></div><div id="net-status" role="status"></div>
  <div class="net-test" id="net-test"></div>
  <div id="net-report" aria-live="polite"></div><small id="net-save"></small></section>`
  root=$('network');svg=$n('field');panel=$n('panel')
  root.onclick=click;root.onchange=change;root.onkeydown=key;root.onsubmit=submit
  root.oninput=e=>{if(e.target.id==='net-input')LanPanels.session(tools,chosen()).draft=e.target.value}
  svg.onpointerdown=down;svg.onpointermove=move;svg.onpointerup=up;svg.onpointercancel=cancel
  svg.onwheel=e=>{if(drop||drag)return;if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12,e.offsetX,e.offsetY)}
  observer=new ResizeObserver(()=>{if(!root||tools.tab!=='map')return;if(s.view.auto)fit();else paint()})
  observer.observe(svg)
  if(s.view.auto)fit()
  redraw();if(!lessonHost)window.scrollTo(0,0)
 }
 function save(){
  if(lessonHost){
   const {tab,page,kind,filter}=tools
   s.panel={tab,page,kind,filter}
   s.state=net.snapshot()
   $n('report').innerHTML=lessonHost.save(net)
   $n('save').textContent='Сеть урока · Время стенда '+LanOps.stamp(net.state.time)
   return
  }
  if(!blocked)try{LanSession.save(storage,s,net);warning=''}catch{warning='Нет доступа к хранилищу. Изменения действуют до выхода.'}
  $n('save').textContent=warning||'Схема сохранена в этом браузере · Виртуальное время '+net.state.time+' с'
 }
 // Перерисовка текущей сети и состояния панели.
 function paint(){
  const op=drop||(drag?.moved&&drag.plug)||null
  svg.innerHTML=LanDiagram.paint(net,s,active,op)
  if(drop){
   const picker=$n('picker'),pt=net.state.layout[drop.target],v=s.view
   const x=pt.x*v.zoom+v.x,y=pt.y*v.zoom+v.y
   const left=x+72*v.zoom+picker.offsetWidth<svg.clientWidth?x+72*v.zoom:x-72*v.zoom-picker.offsetWidth
   picker.style.left=(svg.offsetLeft+Math.max(4,Math.min(svg.clientWidth-picker.offsetWidth-4,left)))+'px'
   picker.style.top=(svg.offsetTop+Math.max(4,Math.min(svg.clientHeight-picker.offsetHeight-4,y-picker.offsetHeight/2)))+'px'
  }
  $n('scale').textContent=Math.round(100*s.view.zoom)+'%'
  root.querySelector('[data-act="undo"]').disabled=!s.undo
 }
 function fit(){s.view=LanDiagram.fit(net,svg.clientWidth,svg.clientHeight,s.lead||[]);paint()}
 function zoom(factor,x=svg.clientWidth/2,y=svg.clientHeight/2){
  const v=s.view,z=Math.max(.16,Math.min(3,v.zoom*factor)),r=z/v.zoom
  s.view={x:x+(v.x-x)*r,y:y+(v.y-y)*r,zoom:z,auto:false};paint();save()
 }
 function redraw(message=''){
  if(s.lead&&!LanCables.valid(net,s.lead))s.lead=null
  $n('spool').innerHTML=s.lead?button('discard','Убрать кабель'):button('lead','＋ Кабель','cta')
  const map=tools.tab==='map'
  $n('map').hidden=!map;$n('pane').hidden=map
  $n('tabs').innerHTML=LanPanels.nav(tools)
  $n('title').textContent=LanPanels.tabs[tools.tab]
  $n('status').textContent=map?'':message
  if(map){
  if(s.view.auto)fit();else paint()}
  const n=chosen()
  // Результат проверки относится к конкретному источнику и цели.
  if(tools.source!==n?.id||tools.target&&!net.state.nodes.some(t=>t.id===tools.target)){
   tools.capture=null;tools.source=n?.id;tools.target='';tools.reply=''
   if(!['ports','identity','ip'].includes(tools.page)&&(!n||!LanOps.managed(n)))tools.page='ports'
  }
  const list=n?n.ports.map(({id})=>{
   const i=net.info(id)
   return button('port:'+id,`<b>${i.up?'●':i.p.on?'○':'×'} ${esc(i.name)}</b><span>${i.l?esc(i.remote.node.name):i.medium} · ${i.status}${i.p.fcs?' · ! '+i.p.fcs:''}${i.l&&active.some(e=>e.id===i.l.id)?'<em class="net-tx"> ⇢</em>':''}</span>`,(i.up?'live ':'')+(s.port===id?'current':''))
  }).join(''):''
  if(n&&!n.ports.some(p=>p.id===s.port))s.port=null
  disposeMenu?.();disposeMenu=null
  $n('pane').innerHTML=map?'':LanPanels.render(net,n,s,tools)
  if(tools.tab==='manage'&&n&&LanOps.managed(n)&&typeof document.addEventListener==='function')disposeMenu=LanMenu.mount($n('pane'),tools.page)
  if(tools.tab==='cli'&&$n('output'))$n('output').scrollTop=$n('output').scrollHeight
  panel.innerHTML=n?`<div class="label">${esc(LanCore.types.get(n.type).label)}</div>
  <select id="net-node" aria-label="Устройство">${opts(nodes(),n.id)}</select>
  <div class="net-ports">${list}</div>${s.port?details(net.info(s.port)):''}
  <details><summary>${lessonHost?'Положение':'Положение и удаление'}</summary><div class="net-tools">${['←','↑','↓','→'].map((v,i)=>button('move:'+i,v)).join('')}${lessonHost?'':button('remove','Удалить узел')}</div></details>`:'Добавь устройство из палитры.'
  const line=pending?net.port(pending.origin):null
  $n('message').innerHTML=esc(message||(s.lead?'Перетащи жёлтый штекер на устройство и выбери порт.':'Нажми «＋ Кабель» или перетащи конец существующей линии на другой порт.'))+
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
    (lessonHost?'':button('health:noise','Помехи')+button('health:broken','Обрыв'))+button('health:ok','Заменить кабель'):
    button('wire','Подключить кабель','cta')}</div></div>`
 }
 function select(id){
  cancelPing()
  s.selected=id;s.port=null
  redraw()
 }
 function change(e){
  const {id,value}=e.target
  if(id==='net-ping'){cancelPing();tools.target=value;tools.reply='';redraw();return}
  if(id==='net-node'||id==='net-device')select(value)
  if(id==='net-more'&&value)command('tab',value)
  if(id==='net-kind'||id==='net-filter'){tools[id.slice(4)]=value;redraw()}
  if(id==='net-from'||id==='net-to'){s[id.slice(4)]=value;s.last=null;redraw()}
 }
 // Обработка кнопок инструментов, устройств и сетевых действий.
 function click(e){
  const b=e.target.closest('[data-act]')
  if(!b)return
  const [act,arg]=b.dataset.act.split(/:(.*)/s)
  try{command(act,arg)}catch(err){redraw(err.message)}
 }
 // Обрабатывает действия редактора, ограничения учебного режима и команды управления сетью.
 function command(act,arg){
  let msg=''
  const id=s.selected,port=s.port,l=net.cable(port)
  if(drag?.plug)return
  if(lessonHost){
   if(act==='reset'){
    if(confirm(lessonHost.resetPrompt||'Начать лабораторную заново? Ответы на предыдущих этапах сохранятся.'))lessonHost.reset()
    return
   }
   if(['add','remove'].includes(act)||act==='health'&&arg!=='ok')return
   if(act==='health'||act==='unlink'||act==='rewire'||act==='plug'&&drop?.line)
    lessonHost.allow(net,drop?.line||l?.id)
   if(act==='power'&&lessonHost.power){
    const result=lessonHost.power(net,arg)
    animate();redraw(result);return
   }
   if(act==='probe'){
    const result=lessonHost.probe(net)
    animate();redraw(result);return
   }
  }
  if(drop){
   const op=drop
   drop=null;$n('picker').hidden=true
   if(act==='plug'){
    const next=LanCables.attach(net,op,arg)
    if(!op.line)s.lead=next
    s.selected=op.target;s.port=arg
    if(!next){active=[];s.last=null}
    redraw(next?'Первый конец закреплён. Перетащи второй штекер.':'Кабель подключён.')
    return
   }
   paint()
  }
  if(act==='lead'){
   pending=null;s.view.auto=false
   s.lead=LanCables.create(s.view,svg.clientWidth,svg.clientHeight)
  }
  if(act==='discard')s.lead=null
  if(act==='slot'){open(+arg);return}
  if(act==='backlesson'){Template.open(s.origin);return}
  if(act==='snapshot'){
   const name=prompt('Название снимка')
   if(name?.trim()){snapshot(name.trim().slice(0,60),s);open(slot)}
   return
  }
  if(act==='exit'){stop();go(2);return}
  if(['tab','page','journal'].includes(act))cancelPing()
  if(act==='tab'){tools.tab=arg;pending=null}
  if(act==='page'){
   if(arg&&!Object.hasOwn(LanMenu.titles,arg))return
   tools.page=arg;tools.reply=''
  }
  if(act==='trace'&&tools.page==='trace'&&LanOps.managed(chosen())){
   const target=net.node($n('ping').value)
   tools.target=target.id
   return runPing(LanOps.trace(net,chosen(),target))
  }
  if(act==='ping'&&tools.page==='ping'&&LanOps.managed(chosen())){
   const target=net.node($n('ping').value)
   tools.target=target.id
   return runPing(LanOps.run(net,chosen(),'ping '+LanOps.address(target),true).step)
  }
  if(act==='exchange'&&['sniff','connections'].includes(tools.page)){
   const target=$n('peer').value
   tools.target=target
   const ok=net.send('exchange',{from:id,to:target,service:arg})
   msg=ok?'Учебный обмен завершён.':'Нет пути. Проверь линию и порт ether1 маршрутизатора.'
  }
  if(act==='capture'&&tools.page==='sniff'){
   const c=tools.capture??={ignore:new Set(),paused:false,frames:[]}
   if(arg==='all')s.port=null
   if(arg==='clear'){c.ignore=new Set(net.state.events);c.frames=[]}
   if(arg==='toggle'){
    c.paused=!c.paused
    if(c.paused){
     c.frames=net.state.events.filter(e=>e.kind==='frames'&&!c.ignore.has(e)&&[e.in,e.out].some(p=>p.split('p')[0]===id))
     c.start=new Set(net.state.events)
    }else{
     for(const e of net.state.events)if(!c.start.has(e))c.ignore.add(e)
     c.ignore=new Set(net.state.events.filter(e=>c.ignore.has(e)))
    }
   }
  }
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
   if(slot){storage.setItem('',JSON.stringify(slots()[slot-1].base));open(slot);return}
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
    if(s.lead?.some(p=>p.port&&(p.port===arg||p.port===pending.origin)))throw Error('Порт занят свободным кабелем. Заверши подключение или убери кабель.')
    net.connect(pending.origin,arg,pending.id)
    msg='Кабель подключён';pending=null;s.last=null;active=[]
   }
   s.port=arg
  }
  if(act==='wire'&&s.lead?.some(p=>p.port===port))throw Error('Перетащи свободный штекер на второе устройство.')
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
  if(act==='page'&&arg)$n('pane').querySelector('.lan-window button')?.focus()
  if((act==='wire'||act==='rewire')&&svg.clientWidth<660)svg.scrollIntoView({block:'center'})
 }
 // Мышь и касание работают в одной системе координат. Сдвиг схемы не меняет сеть.
 // Начало жеста: выбор, перетаскивание узла или кабеля.
 function down(e){
  if(e.button!==0||drag)return
  if(drop){command('cancel');return}
  const key=e.target.closest('[data-plug]')?.dataset.plug
  if(key){
   pending=null
   drag={plug:LanCables.begin(net,s.lead,key),key,x:e.clientX,y:e.clientY,pointer:e.pointerId}
   svg.setPointerCapture(e.pointerId)
   return
  }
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
  if(drag.plug){
   const rect=svg.getBoundingClientRect()
   LanCables.track(net,s.view,drag.plug,e.clientX-rect.left,e.clientY-rect.top)
   paint();return
  }
  const {id,start}=drag
  s.view.auto=false
  if(id)net.move(id,start.x+dx/s.view.zoom,start.y+dy/s.view.zoom)
  else Object.assign(s.view,{x:start.x+dx,y:start.y+dy})
  paint()
 }
 function cancel(){if(!drag)return
  if(drag.plug){drag=null;paint();return}
  if(drag.id)net.move(drag.id,drag.start.x,drag.start.y)
  else s.view=drag.start
  drag=null;paint()
 }
 // Завершение жеста и подтверждение выбранного соединения.
 function up(e){
  if(!drag||drag.pointer!==e.pointerId)return
  if(drag.plug){
   move(e)
   const {plug:op,key,moved}=drag
   drag=null
   if(!moved){
    if(op.line){s.port=key;s.selected=net.port(key).node.id}
    redraw();return
   }
   if(op.target){
    drop=op
    const picker=$n('picker')
    picker.innerHTML=LanCables.menu(net,op);picker.hidden=false
    paint();picker.querySelector('button:not(:disabled)').focus({preventScroll:true})
    return
   }
   // Промах при переносе рабочего конца не обрывает линию.
   const rect=svg.getBoundingClientRect()
   if(!op.line&&e.clientX>=rect.left+14&&e.clientX<=rect.left+svg.clientWidth-14&&
     e.clientY>=rect.top+14&&e.clientY<=rect.top+svg.clientHeight-14)s.lead=op.ends
   redraw();return
  }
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
 // Обрабатывает ввод терминала выбранного узла, историю команд и диагностические серии.
 function submit(e){
  if(e.target.id!=='net-form')return
  e.preventDefault()
  const n=chosen(),t=LanPanels.session(tools,n),input=$n('input').value.trim()
  if(!input)return
  t.history=[...t.history,input].slice(-40);t.cursor=t.history.length;t.draft=''
  active=[]
  try{
   cancelPing()
   const r=LanOps.run(net,n,input,true)
   if(r.step)return runPing(r.step,t,n.name+' › '+input+'\n')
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
  if(e.key==='Escape'&&drag){cancel();return}
  if(e.key==='Escape'&&drop){command('cancel');svg.focus();return}
  if(e.key==='Escape'){command(pending?'cancel':root.classList.contains('net-full')?'wide':'cancel');return}
  const id=e.target.closest('[data-node]')?.dataset.node
  if(!id)return
  const i=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
  if(i<0&&!['Enter',' '].includes(e.key))return
  e.preventDefault()
  if(i>=0)shift(id,i)
  select(id);svg.querySelector('[data-node="'+id+'"]').focus()
 }
 return {open,stop,embed,fork}
})()
