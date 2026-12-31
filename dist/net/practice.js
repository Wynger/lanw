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
     <span>Рабочая смена<small>Рыбная ферма · 2 заявки</small></span></button>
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
 function shift(fresh=false){
  x=!fresh&&get('shift')||start()
  if(x.stage===2){
   enter('Смена завершена · 2 из 2',`<p>Кира · Обе службы проверены. Итог смены хранится отдельно от курса.</p>
    ${x.log.map(t=>'<p>'+Study.esc(t)+'</p>').join('')}<button onclick="Practice.shift(true)">Новая смена</button>`)
   return
  }
  const task=x.stage?'Диспетчер не получает показания датчика. Сохрани видеопоток.':'Изображение прерывается. Датчик должен оставаться доступным.'
  enter('Рыбная ферма · Заявка '+(x.stage+1)+' из 2',`<p>${task}</p>
   <label>Моя гипотеза <input maxlength="180" value="${Study.esc(x.hyp)}" oninput="Practice.note(this.value)"></label>
   <button onclick="Practice.help()">Подсказка Киры</button><p id="shift-tip"></p>
   <div id="shift-net"></div>
   <label>Причина <select id="shift-cause"><option value="">Выбери</option><option value="port">Порт выключен</option><option value="line">Помехи на линии</option></select></label>
   <label>Доказательство <select id="shift-proof"><option value="">Выбери</option><option value="led">Горит индикатор</option><option value="test">Дошли все кадры и ответы датчика</option></select></label>
   <button class="cta" onclick="Practice.finish()">Закрыть заявку</button><p id="shift-status" role="status"></p>`)
  if(x.hint)help()
  Topology.embed($('shift-net'),{session:x.s,allow(){},reset(){
   x.s=clone(x.checkpoint);x.before=x.stream=x.ping=false;put('shift',x);shift()
  },observe(net,e){
   if(['admin','connect','disconnect','cable'].includes(e.kind))x.stream=x.ping=false
   if(e.kind==='test'&&e.from==='n4'&&e.to==='n3'){
    if(e.delivered>0&&e.delivered<e.frames)x.before=true
    x.stream=e.delivered===6000
   }
   if(e.kind==='ping'&&e.from==='n3'&&e.to==='n5')x.ping=e.replies===e.count
  },probe(net){
   const r=net.send('ping',{from:'n3',to:'n5'})
   if(x.stage&&!r.replies)x.before=true
   return 'Датчик · '+r.replies+' / '+r.count
  },save(){
   put('shift',x)
   return `<p>Запусти передачу CAM-03 → PC-01 и проверь датчик до и после изменений.</p><button data-act="probe">Проверить датчик</button> Видео ${x.stream?'✓':'·'} Датчик ${x.ping?'✓':'·'}`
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
   $('shift-status').textContent='Нужны гипотеза, исходный сбой, причина, доказательство и два успешных теста после ремонта. Если пропустил исходный сбой, сбрось текущую заявку.';return
  }
  x.log.push((x.stage?'Датчик · порт включён':'Камера · линия заменена')+' · 6 000 / 6 000 кадров, 4 / 4 ответа. '+(x.hint?'С помощью Киры. Повтори диагностику порта.':'Самостоятельно.'))
  if(!x.stage){
   net.setPort('n2p6',false);x.s.state=net.snapshot();x.s.port='n2p6';x.s.last=null;x.s.undo=null
   x.checkpoint=clone(x.s)
  }
  x.stage++;x.hyp='';x.hint=x.before=x.stream=x.ping=false
  put('shift',x);shift()
 }
 return {delta:v=>updateDelta(v),catalog,calculator,group,train,action,grade,shift,finish,help,note}
})()
