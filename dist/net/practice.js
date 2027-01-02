// Лаборатория: каталог тренировок, самостоятельный IP-калькулятор и рыбная ферма. Все сохранения отделены от зачётов уроков.
// У копий, смены и тренировок независимые ключи. Зачёты курса здесь не меняются.
const Practice=(()=>{
 const clone=x=>JSON.parse(JSON.stringify(x))
 const get=k=>JSON.parse(localStorage.getItem('lanw.'+k)||'null')
 function put(k,v){localStorage.setItem('lanw.'+k,JSON.stringify(v))}
 // Общие режимы не зависят от выбранного урока и хранят свой прогресс.
 // Экран лаборатории с блоками, песочницей, калькулятором и рабочей сменой.
 function catalog(group=null){
  const controls=`<div class="lab-heading">
   <h1>Лаборатория</h1>
   <div class="lab-modes">
    <button onclick="Topology.open()"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M12 8v4M5 16v-4h14v4"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/></svg>
     <span>Песочница<small>Свободная сеть и снимки</small></span></button>
    <button onclick="Practice.calculator()"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="3"/><rect x="7.5" y="5.5" width="9" height="4" rx="0.5"/><path stroke-linecap="round" d="M8 13h.1M12 13h.1M16 13h.1M8 17h.1M12 17h.1M16 17h.1"/></svg>
     <span>IP-калькулятор<small>Подсети IPv4 и VLSM</small></span></button>
    <button onclick="Practice.shift()"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V4h8v3M2 12q10 4 20 0M12 13v3"/></svg>
     <span>Рабочая смена<small>${Shifts.stats()}</small></span></button>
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
 // Отдельный вход в калькулятор, использующий те же расчёты что и уроки.
 function calculator(){
  enter('IP-калькулятор',ipv4Tools())
  view.querySelector('details.ip-calc').open=true
 }
 // Тренировки выбранного учебного блока.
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
 // Начало самостоятельной тренировки и загрузка её сохранения.
 function train(id,reset=false){
  const {lab,labGuide}=Template.entry(id),k='training.'+id,x=!reset&&get(k)||lab.init()
  const html=lab.render(x,false).replaceAll('Template.labAction(', 'Practice.action('+id+',').replace('Сдать лабораторную','Проверить без зачёта')
  put(k,x)
  enter('Тренировка · '+pad(id),(labGuide?'<p>'+Study.esc(labGuide)+'</p>':'')+html+'<p role="status" id="training-result"></p><button onclick="Practice.train('+id+',true)">Начать тренировку заново</button>',id>>3)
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
 // Переход в общий список рабочих смен.
 function shift(){Shifts.list()}
 // Результаты замеров живут только в открытой заявке, даже для прежних сохранений.
 let videoCheck,sensorCheck
 // Удаляем устаревшие измерения, не стирая ремонт, журнал и завершённые заявки.
 function clearChecks(){
  videoCheck=sensorCheck=null
  x.s.last=null
  delete x.stream
  delete x.ping
 }
 // Сохранение рыбной фермы без временных плашек измерений.
 function persistFish(){put('shift',{...x,s:{...x.s,last:null}})}
 // Открытие рыбной фермы и подключение её сетевого стенда.
 function fish(fresh=false){
  x=!fresh&&get('shift')||start()
  if(x.stage===2){
   enter('Рыбная ферма',`<button onclick="Practice.shift()">Все смены</button><div class="fish-duty">
   <h2>Смена завершена · 2 из 2</h2><p>Кира · Видеопоток восстановлен, датчик отвечает. Обе службы проверены.</p>
   <div class="duty-grid">${x.log.map((t,i)=>'<article><h3>'+(i?'2. Связь с датчиком':'1. Видеопоток камеры')+'</h3><p>'+Study.esc(t)+'</p></article>').join('')}</div>
   <button onclick="Practice.fish(true)">Новая смена</button></div>`)
   return
  }
  clearChecks()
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
  enter('Рыбная ферма',`<button onclick="Practice.shift()">Все смены</button>
   <div class="fish-duty">
    <div class="duty-head"><span class="label">Заявка ${x.stage+1} из 2</span><h2>${ticket.title}</h2></div>
    <div class="duty-grid">
     <article><h3>Сообщение с объекта</h3><p>${ticket.story}</p>
      <p><strong>Задача.</strong> ${ticket.goal}</p>
      <label>Моя гипотеза<input id="shift-hyp" maxlength="180" value="${Study.esc(x.hyp)}" oninput="Practice.note(this.value)" placeholder="Что могло произойти?"></label>
      <button onclick="Practice.help()">Подсказка Киры</button><p class="study-target" id="shift-tip" hidden></p>
     </article>
     <article><h3>Проверка на стенде</h3>
      <p><strong>До ремонта.</strong> ${ticket.first}</p>
      <p><strong>После ремонта.</strong> Повтори обе проверки. В тесте Ethernet от CAM-03 до PC-01 должны дойти все 6 000 кадров, а по кнопке «Проверить датчик» - все 4 ответа.</p>
      <small class="duty-note">Схема и инструменты находятся ниже. После возвращения на стенд повтори замеры.</small>
     </article>
    </div>
   </div>
   <div id="shift-net"></div>
   <div class="fish-duty">
    <div class="duty-fields">
     ${Shifts.options('Причина','cause',[['port','Порт выключен'],['line','Помехи на линии']],x.cause,'Practice.answer')}
     ${Shifts.options('Доказательство','proof',[['led','Горит индикатор'],['test','Дошли все кадры и ответы датчика']],x.proof,'Practice.answer')}
    </div>
    <div class="duty-buttons"><button class="cta" onclick="Practice.finish()">Закрыть заявку</button>
    <button onclick="Practice.rollback()">Откатить текущую заявку</button></div>
    <p id="shift-status" role="status"></p>
    ${x.log.length?'<details><summary>Закрытые заявки · '+x.log.length+'</summary><article>'+Study.esc(x.log[0])+'</article></details>':''}
   </div>`)
  if(x.hint)help()
  Topology.embed($('shift-net'),{session:x.s,allow(){},resetPrompt:'Откатить текущую заявку? Закрытые заявки сохранятся.',reset:resetFish,observe(net,e){
   if(['admin','connect','disconnect','cable'].includes(e.kind))clearChecks()
   if(e.kind==='test'&&e.from==='n4'&&e.to==='n3'){
    if(!x.stage&&e.delivered>0&&e.delivered<e.frames)x.before=true
    videoCheck=e.delivered
   }
   if(e.kind==='ping'&&e.from==='n3'&&e.to==='n5'&&e.count===4)sensorCheck=e.replies
  },probe(net){
   const r=net.send('ping',{from:'n3',to:'n5'})
   if(x.stage&&!r.replies)x.before=true
   return 'Датчик · '+r.replies+' / '+r.count
  },save(){
   persistFish()
   const first=x.stage?'Нажми «Проверить датчик» до ремонта.':'Запусти тест от CAM-03 до PC-01 до ремонта.'
   const result=(label,n,total,unit)=>n==null?'':`<p class="duty-measure ${n===total?'good':''}"><strong>${label}</strong> · ${n} из ${total} ${unit}</p>`
   return `<button data-act="probe">Проверить датчик</button>
    <p>${x.before?'Исходный сбой зафиксирован.':first}</p>
    ${result('CAM-03 → PC-01',videoCheck,6000,'кадров')}${result('PC-01 → Датчик',sensorCheck,4,'ответов')}`
  }})
 }
 function resetFish(){
  x.s=clone(x.checkpoint);x.before=false;x.cause=x.proof='';clearChecks();persistFish();fish()
 }
 // Откат действия внутри текущей заявки, отдельно от профиля курса.
 function rollback(){if(confirm('Откатить текущую заявку? Закрытые заявки сохранятся.'))resetFish()}
 function note(v){x.hyp=v.slice(0,180);persistFish()}
 function answer(k,v){if(k==='cause'||k==='proof'){x[k]=v;persistFish()}}
 function help(){
  x.hint=true;persistFish()
  $('shift-tip').hidden=false
  $('shift-tip').textContent=x.stage?'Кира · Проверь административное состояние ether7 на SW-01.':'Кира · Сравни принятые кадры и ошибки на ether6. Измени только линию камеры.'
 }
 // Проверка условий заявки и переход дальше при корректном ремонте.
 function finish(){
  const net=new LanCore.Network(x.s.state)
  const service=['n1','n3','n4','n5'].every((id,i)=>{
   const p=net.info('n2p'+[0,1,5,6][i]);return p.up&&p.remote.node.id===id&&p.l.health==='ok'
  })
  if(!x.hyp.trim()||!x.before||videoCheck!==6000||sensorCheck!==4||!service||x.cause!==(x.stage?'port':'line')||x.proof!=='test'){
   $('shift-status').textContent=!x.before?
    'Сначала зафиксируй сбой. '+(x.stage?'Нажми «Проверить датчик».':'Запусти тест от CAM-03 до PC-01.')+' Если уже всё исправлено, нажми «Сбросить» на стенде текущей заявки.':
    !x.hyp.trim()?'Запиши предположение в поле «Моя гипотеза» над схемой.':
    videoCheck!==6000?'Проверь передачу от CAM-03 до PC-01. Нужны все 6 000 кадров.':
    sensorCheck!==4?'Нажми «Проверить датчик». Нужны все 4 ответа.':
    !service?'Проверь исходные подключения устройств к SW-01 и состояние линий.':
    'Проверь выбранную причину и доказательство по результатам обоих тестов.'
   return
  }
  x.log.push((x.stage?'Датчик · порт включён':'Камера · линия заменена')+' · 6 000 / 6 000 кадров, 4 / 4 ответа. '+(x.hint?'С помощью Киры. Повтори диагностику порта.':'Самостоятельно.'))
  if(!x.stage){
   net.setPort('n2p6',false);x.s.state=net.snapshot();x.s.port='n2p6';x.s.last=null;x.s.undo=null
   x.checkpoint=clone(x.s)
  }
  x.stage++;x.hyp=x.cause=x.proof='';x.hint=x.before=false;clearChecks()
  persistFish();fish()
 }
 return {delta:v=>updateDelta(v),catalog,calculator,group,enter,fish,train,action,grade,shift,finish,help,note,answer,rollback}
})()
