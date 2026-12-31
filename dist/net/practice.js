// У копий, смены и тренировок независимые ключи. Зачёты курса здесь не меняются.
const Practice=(()=>{
 const clone=x=>JSON.parse(JSON.stringify(x))
 const get=k=>JSON.parse(localStorage.getItem('lanw.'+k)||'null')
 function put(k,v){localStorage.setItem('lanw.'+k,JSON.stringify(v))}
 // Общие режимы не зависят от выбранного урока и хранят свой прогресс.
 function catalog(group=null){
  const controls=`<div class="lab-heading">
   <h1>Лаборатория</h1>
   <div class="lab-modes">
    <button onclick="Topology.open()"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-4h14v4"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/></svg>
     <span>Песочница<small>Свободная сеть и снимки</small></span></button>
    <button onclick="Practice.calculator()"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="3"/><rect x="7.5" y="5.5" width="9" height="4" rx="0.5"/><path stroke-linecap="round" d="M8 13h.1M12 13h.1M16 13h.1M8 17h.1M12 17h.1M16 17h.1"/></svg>
     <span>IP-калькулятор<small>Подсети IPv4 и VLSM</small></span></button>
    <button onclick="Practice.shift()"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V4h8v3M2 12q10 4 20 0M12 13v3"/></svg>
     <span>Рабочая смена<small>4 смены · 10 заявок</small></span></button>
   </div>
  </div>`
  const groups=blocks.map(([header,...rows],i)=>{
   const count=rows.filter((_,j)=>Template.entry(i*8+j)?.lab).length
   if(!count)return ''
   return `<button class="panel lab-block" onclick="Practice.group(${i})"><span class="label">Уроки ${pad(i*8)}-${pad(i*8+rows.length-1)}</span><strong>${header[0]}</strong><span>Тренировки · ${count}</span></button>`
  }).join('')
  if(group===null)return controls+'<h2>Блоки уроков</h2><div class="lab-blocks">'+groups+'</div>'+LanMenu.roadmap()
  const labs=lessons.flatMap(([title],id)=>{
   if((id>>3)!==group)return []
   const entry=Template.entry(id)
   if(!entry?.lab)return []
   return [`<section class="panel lab-course">
    <div><div class="label">Урок ${pad(id)}</div><h2>${title}</h2>
    <p>${lessons[id][2]}</p><small>Полный урок · ${Study.estimate(entry.videos)}</small></div>
    <div class="lab-actions"><button onclick="Practice.train(${id})">Тренировка без зачёта</button>
    <button class="cta" onclick="Template.open(${id})">Открыть урок →</button></div>
   </section>`]
  })
  return '<button onclick="go(2)">Все блоки</button><h1>'+blocks[group][0][0]+'</h1>'+(group===4?ipv4Tools():'')+labs.join('')
 }
 // Оба входа используют одни и те же формы. Отдельный расчёт не создаёт попытку урока.
 function ipv4Tools(){return LanIPv4.panel()+LanIPv4.freePanels()}
 function calculator(){
  enter('IP-калькулятор',ipv4Tools())
  view.querySelector('details.ip-calc').open=true
 }
 function group(i){
  Template.leave();Topology.stop();renderMenu(2)
  view.innerHTML=catalog(i);window.scrollTo(0,0)
 }
 function enter(title,body,block=null){
  Template.leave();Topology.stop();renderMenu(2)
  if(location.protocol!=='file:')history.replaceState(null,'','/'+location.search+'#practice')
  view.innerHTML=`<section class="panel">${block===null?'<button onclick="go(2)">В лабораторию</button>':'<button onclick="Practice.group('+block+')">К тренировкам блока</button>'}<h2>${title}</h2>${body}</section>`
  window.scrollTo(0,0)
 }
 function train(id,reset=false){
  const lab=Template.entry(id).lab,k='training.'+id,x=!reset&&get(k)||lab.init()
  const html=lab.render(x,false).replaceAll('Template.labAction(', 'Practice.action('+id+',').replace('Сдать лабораторную','Проверить без зачёта')
  put(k,x)
  enter('Тренировка · '+pad(id),html+'<p role="status" id="training-result"></p><button onclick="Practice.train('+id+',true)">Начать тренировку заново</button>',id>>3)
  if(!lab.host||!html.includes('id="study-network"'))return
  const host=lab.host(x,()=>put(k,x),()=>train(id,true))
  const save=host.save
  host.save=net=>save(net).replace('Template.measure(this.value)','Practice.delta(this.value)')
  updateDelta=v=>{x.delta=v.slice(0,6);put(k,x)}
  Topology.embed($('study-network'),host)
 }
 // Тренировка меняет только свою копию. Состояние урока остаётся прежним.
 function action(id,op){
  if(op==='check')return grade(id)
  const k='training.'+id,x=get(k)
  const result=Template.entry(id).lab.apply(x,op)
  put(k,x);train(id)
  $('training-result').textContent=result.message||''
 }
 function grade(id){
  const r=Template.entry(id).lab.apply(get('training.'+id),'check')
  $('training-result').textContent=r.pass?'Проверка пройдена. Для зачёта выполни задание в уроке.':r.message
 }
 function start(){
  const s=LanSession.create(LanScenarios.cameraTest),net=new LanCore.Network(s.state)
  // На смене порты отличаются от схемы урока.
  for(const [old,next,target] of [[2,5,'n4'],[3,6,'n5']]){
   net.disconnect(net.cable('n2p'+old).id);net.connect('n2p'+next,target+'p0')
  }
  net.setCable(net.cable('n2p5').id,'noise')
  s.state=net.snapshot();s.port='n2p5';s.from='n4';s.to='n3';s.initial=clone(s.state)
  return {s,checkpoint:clone(s),stage:0,log:[],hyp:'',hint:false}
 }
 let x,updateDelta
 function shift(){Shifts.list()}
 function fish(fresh=false){
  x=!fresh&&get('shift')||start()
  if(x.stage===2){
   enter('Смена завершена · 2 из 2',`<button onclick="Practice.shift()">Все смены</button><p>Кира · Обе службы проверены. Итог смены хранится отдельно от курса.</p>
    ${x.log.map(t=>'<p>'+Study.esc(t)+'</p>').join('')}<button onclick="Practice.fish(true)">Новая смена</button>`)
   return
  }
  // Сначала показываем симптом и способ его воспроизвести. Причину ученик находит на стенде.
  const ticket=x.stage?{
   title:'На экране диспетчера перестали обновляться показания',
   story:'«Камера снова показывает без перебоев. Но на PC-01 с начала обхода висит одно и то же показание датчика у бассейна. Проверьте, есть ли с ним связь».',
   goal:'Восстанови связь PC-01 с устройством «Датчик». Сохрани работающую передачу видео с CAM-03.',
   first:'Нажми «Проверить датчик» под схемой. Сбой зафиксирован, если датчик не ответил ни на один из четырёх запросов PC-01. Убедись, что видео по-прежнему проходит без потерь.',
   prompt:'Почему датчик может быть недоступен, хотя камера работает?'
  }:{
   title:'На посту наблюдения замирает видео с CAM-03',
   story:'«Во время кормления мы следим за бассейном с компьютера PC-01. Картинка на секунду застывает, потом рыба в кадре уже в другом месте. Показания датчика при этом обновляются».',
   goal:'Устрани потери кадров на пути от камеры CAM-03 до PC-01. Не нарушай связь компьютера с датчиком.',
   first:'Под схемой в разделе «Тест Ethernet» выбери CAM-03 в поле «Откуда» и PC-01 в поле «Куда». Нажми «Запустить тест». Посмотри, сколько из 6 000 кадров потеряно. Затем нажми «Проверить датчик».',
   prompt:'Почему часть кадров может теряться, хотя изображение есть?'
  }
  enter('Рыбная ферма · Заявка '+(x.stage+1)+' из 2',`<button onclick="Practice.shift()">Все смены</button><section class="shift-brief">
   <h3>${ticket.title}</h3>
   <p class="study-target"><strong>Диспетчер</strong> ${ticket.story}</p>
   <p><strong>Задача.</strong> ${ticket.goal}</p>
   <p><strong>До ремонта.</strong> ${ticket.first}</p>
   <p><strong>После ремонта.</strong> Повтори обе проверки. В тесте Ethernet от CAM-03 до PC-01 должны дойти все 6 000 кадров, а по кнопке «Проверить датчик» - все 4 ответа.</p>
   </section>
   <label for="shift-hyp"><strong>Моя гипотеза</strong> · ${ticket.prompt}</label>
   <input id="shift-hyp" style="width:100%;margin:8px 0 14px" maxlength="180" value="${Study.esc(x.hyp)}" oninput="Practice.note(this.value)">
   <button onclick="Practice.help()">Подсказка Киры</button><p id="shift-tip"></p>
   <div id="shift-net"></div>
   <p>Выбери причину сбоя и доказательство того, что обе службы работают.</p>
   <label>Причина <select id="shift-cause"><option value="">Выбери</option><option value="port">Порт выключен</option><option value="line">Помехи на линии</option></select></label>
   <label>Доказательство <select id="shift-proof"><option value="">Выбери</option><option value="led">Горит индикатор</option><option value="test">Дошли все кадры и ответы датчика</option></select></label>
   <button class="cta" onclick="Practice.finish()">Закрыть заявку</button><p id="shift-status" role="status"></p>`)
  if(x.hint)help()
  Topology.embed($('shift-net'),{session:x.s,allow(){},reset(){
   x.s=clone(x.checkpoint);x.before=x.stream=x.ping=false;put('shift',x);fish()
  },observe(net,e){
   if(['admin','connect','disconnect','cable'].includes(e.kind))x.stream=x.ping=false
   if(e.kind==='test'&&e.from==='n4'&&e.to==='n3'){
    if(!x.stage&&e.delivered>0&&e.delivered<e.frames)x.before=true
    x.stream=e.delivered===6000
   }
   if(e.kind==='ping'&&e.from==='n3'&&e.to==='n5'&&e.count===4)x.ping=e.replies===e.count
  },probe(net){
   const r=net.send('ping',{from:'n3',to:'n5'})
   if(x.stage&&!r.replies)x.before=true
   return 'Датчик · '+r.replies+' / '+r.count
  },save(){
   put('shift',x)
   const first=x.stage?'Нажми «Проверить датчик» до ремонта.':'Запусти тест от CAM-03 до PC-01 до ремонта.'
   return `<button data-act="probe">Проверить датчик</button>
    <p><strong>${x.before?'Исходный сбой зафиксирован.':first}</strong></p>
    <p>CAM-03 → PC-01 · ${x.stream?'✓ 6 000 из 6 000 кадров':'нет подтверждения передачи без потерь'}<br>
    PC-01 → Датчик · ${x.ping?'✓ 4 из 4 ответов':'нет подтверждения четырёх ответов'}</p>`
  }})
 }
 function note(v){x.hyp=v.slice(0,180);put('shift',x)}
 function help(){
  x.hint=true;put('shift',x)
  $('shift-tip').textContent=x.stage?'Проверь административное состояние ether7 на SW-01.':'Сравни принятые кадры и ошибки на ether6. Измени только линию камеры.'
 }
 function finish(){
  const net=new LanCore.Network(x.s.state)
  const service=['n1','n3','n4','n5'].every((id,i)=>{
   const p=net.info('n2p'+[0,1,5,6][i]);return p.up&&p.remote.node.id===id&&p.l.health==='ok'
  })
  if(!x.hyp.trim()||!x.before||!x.stream||!x.ping||!service||$('shift-cause').value!==(x.stage?'port':'line')||$('shift-proof').value!=='test'){
   $('shift-status').textContent=!x.before?
    'Сначала зафиксируй сбой. '+(x.stage?'Нажми «Проверить датчик».':'Запусти тест от CAM-03 до PC-01.')+' Если уже всё исправлено, нажми «Сбросить» на стенде текущей заявки.':
    !x.hyp.trim()?'Запиши предположение в поле «Моя гипотеза» над схемой.':
    !x.stream?'Проверь передачу от CAM-03 до PC-01. Нужны все 6 000 кадров.':
    !x.ping?'Нажми «Проверить датчик». Нужны все 4 ответа.':
    !service?'Проверь исходные подключения устройств к SW-01 и состояние линий.':
    'Проверь выбранную причину и доказательство по результатам обоих тестов.'
   return
  }
  x.log.push((x.stage?'Датчик · порт включён':'Камера · линия заменена')+' · 6 000 / 6 000 кадров, 4 / 4 ответа. '+(x.hint?'С помощью Киры. Повтори диагностику порта.':'Самостоятельно.'))
  if(!x.stage){
   net.setPort('n2p6',false);x.s.state=net.snapshot();x.s.port='n2p6';x.s.last=null;x.s.undo=null
   x.checkpoint=clone(x.s)
  }
  x.stage++;x.hyp='';x.hint=x.before=x.stream=x.ping=false
  put('shift',x);fish()
 }
 return {delta:v=>updateDelta(v),catalog,calculator,group,enter,fish,train,action,grade,shift,finish,help,note}
})()
