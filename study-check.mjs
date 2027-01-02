// Проверка прохождения восьми этапов, зачётов, импорта, наград, смен и повторения. Все тесты работают с изолированным профилем.
// Проверяем сценарии с реальными модулями курса и изолированным хранилищем.
import {readFileSync as read} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
import assert from 'node:assert/strict'
import {test} from 'node:test'
const shell=read('dist/index.html','utf8')
// Создаёт тестовое окружение браузера и управляемое время; реальный профиль пользователя не используется.
function run(saved,hash='',pathname='/'){
 let now=1000
 // Управляем очередью секундных запросов отдельно от таймера подсветки.
 const packets=new Set()
 function advancePing(count=1){
  for(let i=0;i<count;i++){
   const cb=packets.values().next().value
   assert.ok(cb);packets.delete(cb);cb()
  }
 }
 const fields={},otherKeys=new Map()
 function el(id){return fields[id]??={id,addEventListener(){},pause(){},focus(){},scrollIntoView(){},value:'',classList:{contains:()=>false},
    querySelector:el,querySelectorAll:()=>[],clientWidth:820,clientHeight:410}}
 const view=el('view'),location={hash,pathname,search:'',protocol:'https:'}
 const box=createContext({assert,location,view,Image:class {},window:{addEventListener(){},scrollTo(){}},
  history:{replaceState(a,b,url){location.hash=new URL(url,'https://example.test').hash}},
  document:{getElementById:el},ResizeObserver:class{observe(){}disconnect(){}},packets,advancePing,setTimeout(fn,ms){if(ms===1000)packets.add(fn);return fn},clearTimeout(fn){packets.delete(fn)},confirm:()=>true,menu:{querySelectorAll(){return []}},
  localStorage:{getItem(k){return k==='oleg.path.v1'?saved:otherKeys.get(k)},setItem(k,data){if(k==='oleg.path.v1')saved=data;else otherKeys.set(k,data)}},now:()=>now,fields})
 const js=s=>runInContext(s,box)
 js(`Date.now=now
 const click=act=>fields.network.onclick({target:{closest:()=>({dataset:{act}})}})
 const enter=value=>{fields['#net-input']={value,focus(){}};fields.network.onsubmit({target:{id:'net-form'},preventDefault(){}})}
 const pilotAttempt=()=>Study.book().attempts[22]`)
 for(const [,name] of shell.matchAll(/<script src="([\w/-]+\.js)/g))if(name!=='visits.js')runInContext(read('dist/'+name,'utf8'),box,{filename:name})
 return {js,view,save:()=>saved,wait:ms=>now+=ms}
}
test('Переходы, сохранение, словарь и прохождение без подсказок',()=>{
 let b=run(null,'#template-022')
 assert.match(b.view.innerHTML,/1 · Сцена.*2 · Вспомнить.*3 · Теория/)
 assert.match(b.view.innerHTML,/workshop-022.png/)
 b.js('Template.findGuest()')
 assert.match(b.view.innerHTML,/class="pilot-egg caught"[^>]*><\/button>/)
 b.js('Template.nav(1)')
 assert.doesNotMatch(b.view.innerHTML,/workshop-022.png/)
 assert.match(b.view.innerHTML,/pilot-wire.*<strong>\?<\/strong>/)
 assert.match(b.view.innerHTML,/По памяти/)
 b.js('Template.nav(7)')
 assert.match(b.view.innerHTML,/Осталось выполнить/)
 b.js('Template.nav(1);Template.setText("<img>");Template.reveal(false);Template.nav(2)')
 b.wait(7500)
 b.js('Template.pause()');b.wait(50000);b.js('Template.pause();Template.nav(3);Template.example();Template.respond("case1",0);Template.respond("case2",2);Template.nav(4);Template.respond("forecast",1);Template.nav(5);click("send");assert.equal(pilotAttempt().network.before.end,1030);Template.measure("30");click("health:ok");go(3)')
 assert.match(b.view.innerHTML,/Вернуться к заданию 022/)
 b=run(b.save(),'#template-022')
 assert.match(b.view.innerHTML,/Заявка № 022/)
 b.js('click("send");click("probe");Template.labAction("check");Template.nav(6);Template.respond("control",0);Template.nav(7)')
 assert.match(b.view.innerHTML,/100% за попытку/)
 b.js('assert.equal(Study.book().attempts[22].elapsed[2],7.5);assert.equal(ids().length,1);assert.equal(demo[22],100);Template.nav(1)')
 assert.match(b.view.innerHTML,/&lt;img&gt;/)
 b.js('Template.nav(7);Template.restart();assert.equal(Study.book().attempts[22].best,100)')
})
test('Уверенная ошибка, помощь Киры, проверка нагрузки и второй вариант',()=>{
 const b=run()
 b.js('go(2);Template.open(22,3);Template.example();fields.certainty={value:"yes"};Template.respond("case1",1);assert.equal(Study.queue()[0],22);Template.respond("case1",0);Template.respond("case2",2);Template.nav(4);Template.respond("forecast",1);Template.nav(5);Template.hint();Template.hint();Template.hint();click("send");Template.measure("30");click("health:ok");click("tab:manage");click("disable");click("send");Template.labAction("check");assert.ok(!Study.book().attempts[22].answers.lab)')
 b.js('click("enable");click("send");click("probe");Template.labAction("check");Template.nav(6)')
 assert.match(b.view.innerHTML,/ether6/)
 b.js('Template.respond("control",2);Template.nav(7)')
 assert.match(b.view.innerHTML,/60% за попытку/)
 b.js('assert.equal(Study.skill(22).hints,3);assert.equal(Study.skill(22).due,Study.date()+1)')
})
test('Календарь, приоритеты, перенос, старый профиль и длительность',()=>{
 const b=run()
 b.js(`
 loadProgress({...fresh(),score:95});assert.equal(ids().length,1);assert.equal(Study.queue().length,0)
 for(let n=0;n<22;n++){Study.review(n);assert.ok(view.innerHTML.includes("certainty"))}
 assert.equal(Study.duration([{duration:'8:00'},{duration:'12:00'}]),1200)
 assert.equal(Study.duration([{duration:'Видео'}]),null)
 assert.equal(Study.duration([{group:'a',id:'1',duration:'8:00'},{group:'a',id:'2',start:10,end:60}],{a:'2'}),50)
 for(let i=0;i<8;i++)Study.record(i,true,false,100)
 Study.record(7,false,true,101)
 assert.equal(Study.queue(101).length,5);assert.equal(Study.queue(101)[0],7)
 Study.record(7,true,false,102,true);assert.equal(Study.skill(7).due,103)
 Study.record(7,true,false,105,true);assert.equal(Study.skill(7).due,109)
 Study.record(7,true,false,105,true);assert.equal(Study.skill(7).days.length,1)
 Study.record(7,true,false,118,true);assert.equal(Study.skill(7).status,'Закреплено')
 Study.record(7,true,false,132,true);assert.equal(Study.skill(7).due,null)
 keep()`)
 const other=run(b.save())
 other.js("assert.equal(Study.skill(7).status,'Закреплено');assert.equal(demo[0],95);assert.ok(full(22).includes('39:50'))")
})

test('Переход из 021, сброс, терминал, замена патч-корда двумя штекерами и контроль датчика',()=>{
 const b=run()
 b.js(`
 assert.ok(nextLessonLink(21).includes('lesson(22)'))
 lesson(22);Template.nav(4);Template.respond('forecast',1);Template.nav(5)
 click('health:ok');assert.equal(pilotAttempt().network.s.state.links[2].health,'noise')
 click('send');click('tab:cli');enter('/interface reset-counters ether3')
 assert.equal(pilotAttempt().network.before,null)
 click('send');assert.equal(pilotAttempt().network.before.start,0)
 click('tab:map');click('unlink');click('lead')
 const svg=fields['#net-field']
 svg.setPointerCapture=()=>{};svg.getBoundingClientRect=()=>({left:0,top:0})
 Object.assign(fields.network.querySelector('#net-picker'),{style:{}})
 function plug(index,node,port){
  const s=pilotAttempt().network.s,v=s.view,p=s.state.layout[node]
  const e={button:0,pointerId:6,target:{closest:k=>k==='[data-plug]'?{dataset:{plug:index}}:null},clientX:1,clientY:2}
  svg.onpointerdown(e);svg.onpointerup({...e,clientX:v.x+v.zoom*p.x,clientY:v.y+v.zoom*p.y})
  click('plug:'+port)
 }
 plug('0','n4','n4p0');plug('1','n2','n2p2')
 click('send');Template.measure('30')
 assert.equal(pilotAttempt().network.after.delivered,6000)
 assert.equal(Lab022.apply(pilotAttempt().network,'check').pass,false)
 click('probe');assert.equal(Lab022.apply(pilotAttempt().network,'check').pass,true)
 click('tab:cli');enter('/interface disable ether4');click('probe')
 assert.equal(Lab022.apply(pilotAttempt().network,'check').pass,false)
 enter('/interface enable ether4');click('send');click('probe')
 Template.labAction('check');assert.equal(pilotAttempt().answers.lab,true)
 Template.nav(7);assert.equal(done(22),false)
 `)
})
test('Старый предпросмотр не даёт зачёт. Нулевой балл с исправлениями сохраняется отдельно',()=>{
 const b=run()
 b.js(`
 loadProgress({...fresh(),learning:{attempts:{22:{version:1,skill:'ethernet.fcs.delta',score:100}},skills:{}}})
 assert.equal(pilotAttempt().previewAttempt.score,100);assert.equal(done(22),false)
 Template.entry(22).credit(22,0);keep()
 `)
 run(b.save()).js('assert.equal(done(22),true);assert.equal(demo[22],0)')
})
test('После успешной практики изменения сети требуют повторного контроля. Журнал и терминал синхронны',()=>{
 const b=run()
 b.js(`
 lesson(22);Template.nav(4);Template.respond('forecast',1);Template.nav(5)
 click('send');Template.measure('30');click('health:ok');click('send')
 click('tab:cli')
 fields.network.onchange({target:{id:'net-device',value:'n3'}})
 enter('ping Датчик')
 assert.equal(pilotAttempt().network.neighbor,false)
 advancePing(3)
 assert.equal(pilotAttempt().network.neighbor,true)
 click('tab:logs')
 assert.match(fields['#net-pane'].innerHTML,/Датчик.*Ping/)
 click('tab:manage')
 fields.network.onchange({target:{id:'net-device',value:'n2'}})
 click('port:n2p2');click('disable');click('enable')
 const x=pilotAttempt().network
 assert.equal(x.after,null);assert.equal(x.neighbor,false)
 click('probe');assert.equal(Lab022.apply(x,'check').pass,false)
 click('send');click('probe')
 Template.measure('0');assert.equal(Lab022.apply(x,'check').pass,false)
 Template.measure('30');assert.equal(Lab022.apply(x,'check').pass,true)
 click('reset');assert.equal(pilotAttempt().network.before,null)
 assert.equal(pilotAttempt().answers.forecast,true)
 `)
})
test('022 · ролик Киры и два разных видео YouTube с точками входа',()=>{
 const b=run(null,'#template-022')
 b.js('Template.nav(2)')
 const html=b.view.innerHTML
 assert.match(html,/kira022.mp4/)
 assert.equal(html.match(/class="videoPlay"/g).length,2)
 assert.match(html,/QW-o0HTbM-I&amp;t=282s/)
 assert.match(html,/n7te3M9I8tY&amp;t=56s/)
 assert.match(html,/видео 12:50 · всего 39:50/)
 assert.match(html,/15:50/)
 b.js('go(2);Practice.group(2)')
 assert.match(b.view.innerHTML,/39:50/)
})

test('022 · прежняя попытка остаётся в лабораторной с замером и историей времени',()=>{
 const b=run(null,'#template-022')
 b.js('Template.nav(1);Template.reveal(true)')
 assert.match(b.view.innerHTML,/pilot-wire.*<strong>100<\/strong>/)
 b.js('Template.nav(4);Template.respond("forecast",1);Template.nav(5);click("send")')
 const data=JSON.parse(b.save()),old=data.learning.attempts[22]
 Object.assign(old,{version:2,page:4,retryPage:4,elapsed:[1,2,3,4,5,6,7],retries:[0,0,0,0,3,0,0]})
 old.previous={elapsed:old.elapsed,retries:old.retries,score:80,video:10}
 const restored=run(JSON.stringify(data),'#template-022')
 restored.js(`
 const x=pilotAttempt()
 assert.equal(x.version,3)
 assert.equal(x.page,5)
 assert.equal(x.retryPage,5)
 assert.equal(x.network.before.end,1030)
 assert.equal(x.previous.elapsed[5],5)
 assert.equal(x.retries[5],3)
 assert.equal(x.elapsed[0],0)
 `)
 assert.match(restored.view.innerHTML,/Заявка № 022/)
})

test('022 · шапка, вопрос по сцене и остановка учёта времени',()=>{
 const b=run(null,'#template-022')
 const html=b.view.innerHTML
 assert.match(html,/УРОК 022 · Рыбная ферма · 27 мин работы · видео 12:50 · всего 39:50<\/div>/)
 assert.match(html,/study-title"><h1>.*<\/h1>\s*<div class="study-tools">.*Пауза.*Словарь/)
 assert.match(html,/row track study-nav[\s\S]*panel core study-body[\s\S]*duo study-scene/)
 b.js(`
 const where={},result={},notice={},ask={showModal(){this.open=true}}
 fields['.study-scene']={innerText:'Форель зависла'}
 askK()
 assert.equal(ask.open,true)
 assert.match(where.textContent,/022 .*Сцена/)
 assert.equal(ctx(),'Форель зависла')
 `)
 b.wait(3000)
 b.js('Template.pause()')
 assert.match(b.view.innerHTML,/Занятие на паузе/)
 b.wait(60000)
 b.js('Template.pause()')
 b.wait(2000)
 b.js('Template.nav(1);assert.equal(pilotAttempt().elapsed[0],5)')
})

test('023 · ИК, журнал, повторная загрузка, контроль датчика и зачёт',()=>{
 let b=run(null,'#template-023')
 assert.match(b.view.innerHTML,/scene023.mp3/)
 b.js('Template.nav(2)')
 assert.match(b.view.innerHTML,/40:57/)
 b.js(`
 Template.nav(3);Template.example();Template.respond('case1',0);Template.respond('case2',1)
 Template.nav(4);Template.respond('forecast',1);Template.nav(5)
 click('power:night')
 const n=Study.book().attempts[23].network
 assert.ok(n.baseline)
 assert.deepEqual(n.s.state.events.filter(e=>e.kind==='link').slice(-2).map(e=>e.up),[false,true])
 click('power:supply');click('send');click('probe')
 assert.equal(Lab023.apply(n,'check').pass,false)
 click('power:night')
 assert.equal(Lab023.apply(n,'check').pass,false)
 `)
 b=run(b.save(),'#template-023')
 b.js(`click('probe');Template.labAction('check');Template.nav(6);Template.respond('control',1);Template.nav(7);assert.equal(demo[23],100)`)
 assert.match(b.view.innerHTML,/victory-023.png/)
})
test('Практика · отдельная тренировка и свободная копия без зачёта',()=>{
 const b=run(null,'#template-022')
 b.js(`
 go(2);Practice.train(22);click('send');Practice.delta('30');click('health:ok');click('send');click('probe');Practice.grade(22)
 assert.match(fields['training-result'].textContent,/пройдена/)
 assert.equal(done(22),false)
 Topology.open()
 const orig=localStorage.getItem('lanw.topology')
 Template.open(22,4);Template.respond('forecast',1);Template.nav(5);Template.fork()
 click('health:ok')
 assert.equal(localStorage.getItem('lanw.topology'),orig)
 assert.equal(pilotAttempt().network.s.state.links[2].health,'noise')
 assert.equal(JSON.parse(localStorage.getItem('lanw.copy.1')).state.links[2].health,'ok')
 `)
})
test('Смена · откат второй заявки сохраняет первую и не даёт зачёт урока',()=>{
 const b=run()
 b.js(`
 Practice.shift()
 assert.match(view.innerHTML,/Мастерская Киры/)
 Shifts.open(2)
 assert.match(view.innerHTML,/замирает видео с CAM-03/)
 assert.match(view.innerHTML,/До ремонта.*Запустить тест/)
 assert.match(view.innerHTML,/После ремонта.*6 000 кадров.*4 ответа/)
 Practice.note('проверить линию')
 const status=()=>JSON.parse(localStorage.getItem('lanw.shift'))
 const close=cause=>{Practice.answer('cause',cause);Practice.answer('proof','test');Practice.finish()}
 click('probe');close('line')
 assert.equal(status().stage,0)
 assert.match(fields['shift-status'].textContent,/зафиксируй сбой/)
 click('send')
 assert.equal(status().before,true)
 click('health:ok');click('send');click('probe')
 assert.equal((fields['#net-report'].innerHTML.match(/duty-measure good/g)||[]).length,2)
 localStorage.setItem('lanw.shift',JSON.stringify({...status(),stream:true,ping:true}))
 go(2);Shifts.open(2)
 assert.doesNotMatch(fields['#net-report'].innerHTML,/duty-measure/)
 assert.match(view.innerHTML,/duty-grid/)
 assert.match(view.innerHTML,/duty-choice/)
 close('line');assert.equal(status().stage,0)
 click('send');click('probe');close('line')
 assert.match(view.innerHTML,/перестали обновляться показания/)
 assert.match(view.innerHTML,/До ремонта.*Проверить датчик/)
 click('send')
 assert.equal(status().before,false)
 assert.equal(status().stage,1)
 go(2);Shifts.open(2);click('reset')
 assert.equal(status().stage,1)
 assert.equal(new LanCore.Network(status().s.state).info('n2p5').l.health,'ok')
 Practice.note('проверить порт');click('probe');click('enable');click('send');click('probe');close('port')
 assert.equal(status().stage,2)
 assert.equal(done(22),false)
 `)
})
test('Кадры сцены · ручной переход, синхронизация и возврат из словаря',()=>{
 const b=run(null,'#template-022')
 b.js(`
 fields['scene-sound']={currentTime:0,isConnected:true}
 fields['scene-caption']={dataset:{slide:'0'}}
 Template.jumpScene(1)
 assert.equal(fields['scene-sound'].currentTime,5.8)
 assert.match(fields['scene-overlay'].textContent,/Бассейн/)
 fields['scene-sound'].currentTime=19
 Template.syncScene(fields['scene-sound'])
 assert.match(fields['scene-overlay'].textContent,/Датчик/)
 go(3)`)
 assert.match(b.view.innerHTML,/glossary-note/)
 assert.ok(b.view.innerHTML.includes('onclick="lesson(22)"><span>022</span>'+b.js("lessons[22][0]")))
 b.js('Template.open(22)')
 assert.match(b.view.innerHTML,/Датчик рядом/)
})

test('Меню LANW · Ping через ядро, сохранение окна, журнал и переключение устройства',()=>{
 let b=run(null,'#template-022')
 b.js(`
 Template.nav(4);Template.respond('forecast',1);Template.nav(5)
 click('tab:manage');click('page:ip')
 const pane=fields['#net-pane']
 assert.match(pane.innerHTML,/IP → Addresses/)
 click('page:identity');assert.match(pane.innerHTML,/System → Identity/)
 click('page:ping');fields['#net-ping']={value:'n4'};click('ping')
 assert.match(pane.innerHTML,/seq=1/)
 assert.doesNotMatch(pane.innerHTML,/seq=2/)
 advancePing()
 assert.match(fields['#net-echo'].textContent,/seq=2/)
 assert.doesNotMatch(fields['#net-echo'].textContent,/seq=3/)
 advancePing(2)
 assert.equal(fields['#net-echo'].textContent.match(/Ответ получен/g).length,4)
 assert.match(fields['#net-echo'].textContent,/ответов 4 \\/ 4/)
 click('page:ports');click('port:n2p2');click('disable');click('page:ping');click('ping')
 advancePing(3)
 assert.equal(fields['#net-echo'].textContent.match(/Превышено время ожидания/g).length,4)
 assert.match(fields['#net-echo'].textContent,/ответов 0 \\/ 4/)
 `)
 b=run(b.save(),'#template-022')
 b.js(`
 const pane=fields['#net-pane']
 assert.match(pane.innerHTML,/Tools → Ping/)
 click('journal');assert.match(pane.innerHTML,/Link down/)
 click('tab:manage')
 fields.network.onchange({target:{id:'net-device',value:'n4'}})
 assert.doesNotMatch(pane.innerHTML,/data-branch=|Tools → Ping/)
 assert.match(pane.innerHTML,/Только просмотр|Выбери порт/)
 `)
})
test('Ping · повторный запуск и выход не оставляют фоновых запросов',()=>{
 const b=run()
 b.js(`
 Topology.open();click('tab:cli');enter('ping CAM-03')
 advancePing();enter('ping CAM-03 count=2')
 assert.equal(packets.size,1)
 advancePing()
 assert.match(fields['#net-output'].textContent,/Проверка прервана/)
 assert.match(fields['#net-output'].textContent,/ответов 2 \\/ 2/)
 enter('ping CAM-03');go(2);assert.equal(packets.size,0)
 `)
})
test('Лаборатория · общие режимы вне карточек, тренировки внутри своего урока',()=>{
 const b=run(null,'#template-022')
 b.js('go(2)')
 assert.match(b.js('menu.innerHTML'),/>Лаборатория</)
 const head=b.view.innerHTML,cards=[]
 assert.ok(!head.includes('Practice.train('))
 for(let i=0;i<8;i++){
  assert.ok(head.includes('Practice.group('+i+')'))
  b.js('Practice.group('+i+')')
  const group=b.view.innerHTML.split('<section class="panel lab-course">').slice(1)
  assert.equal(group.length,i===7?1:8)
  cards.push(...group)
 }
 b.js('go(2)')
 for(const action of ['Topology.open()','Practice.shift()']){
  assert.ok(head.includes(action))
  assert.equal(b.view.innerHTML.split(action).length,2)
 }
 assert.equal(cards.length,57)
 for(const id of cards.keys()){
  assert.ok(cards[id].includes('Practice.train('+id+')'))
  assert.ok(cards[id].includes('Template.open('+id+')'))
 }
 b.js('go(3)')
 for(const id of [0,22,23])assert.ok(b.view.innerHTML.includes(b.js('link('+id+')')))
})
test('000-021 · прежние баллы, пасхалки и незавершённая попытка',()=>{
 const b=run(null)
 b.js(`
 loadProgress({...fresh(),found:true,score:95,garden:{...fresh(),score:85},extra:[{...fresh(),score:90},{...fresh(),solved:true}]})
 assert.equal(done(3),false)
 assert.ok(!home().includes('Пройти заново'))
 Template.open(0);assert.ok(view.innerHTML.includes('Пасхалка найдена'))
 Template.nav(1);Template.setText('моя гипотеза');go(3);lesson(0)
 assert.equal(Study.book().attempts[0].page,1)
 `)
 run(b.save()).js(`
 assert.deepEqual(ids(),[0,1,2])
 assert.equal(Study.book().attempts[0].best,95)
 assert.equal(Study.book().attempts[0].text,'моя гипотеза')
 assert.equal(demo[1],85);assert.equal(demo[2],90)
 `)
})
for(let id=0;id<22;id++)test('Новый шаблон · полный маршрут '+id,()=>{
 const b=run(null,'#lesson-'+String(id).padStart(3,'0'))
 b.js(`
 const id=${id},cfg=Template.entry(id),x=Study.book().attempts[id]
 assert.equal(Template.active(),id)
 assert.equal(cfg.scene.slides.length,7)
 assert.ok(view.innerHTML.includes('kira'+pad(id)+'.mp3'))
 Template.nav(1);Template.reveal(true);Template.nav(2)
 assert.equal(view.innerHTML.match(/class="videoPlay"/g).length,2)
 assert.ok(!view.innerHTML.includes('undefined'))
 Template.nav(3);Template.example()
 Template.respond('case1',cfg.cases[1][2]);Template.respond('case2',cfg.cases[2][2])
 Template.nav(4);Template.respond('forecast',cfg.forecast[2])
 Template.nav(5)
 const op=Template.labAction
 op('read')
 if(id===1){
  assert.match(view.innerHTML,/Схема теплицы/)
  assert.match(view.innerHTML,/id="extra-interface" open/)
  assert.doesNotMatch(view.innerHTML,/study-bench|CAM-03|проводных датчиков/)
  assert.equal(cfg.lab.host,null)
  const trial=cfg.lab.init()
  cfg.lab.apply(trial,'read')
  assert.match(cfg.lab.apply(trial,'step:Маршрутизатор').message,/проводными портами/)
  assert.equal(trial.stage,0)
  assert.equal(cfg.lab.apply(x.network,'check').pass,false)
 }
 if(id===6)assert.match(view.innerHTML,/lab-actions[^>]*gap:12px[^>]*>.*?Попробовать в песочнице.*?Подсказка Киры/)
 const solutions={0:['MikroTik','RouterOS','RouterBOARD'],1:['Коммутатор','Точка доступа','Маршрутизатор'],10:[120],11:[6],12:[2],14:['Ethernet','IPv4','TCP'],16:[5],18:[1550],19:[10],20:[6],21:[1000]}
 for(const value of solutions[id]||[])op('step:'+value)
 op('set'+(id%3===1?0:1));op('measure')
 for(let j=0;j<2;j++)op('answer'+cfg.reviews[j][2])
 if(cfg.lab.host){
  assert.ok(view.innerHTML.includes('id="study-network"'))
  assert.equal(cfg.lab.apply(x.network,'check').pass,false)
  click('send')
  if(id===6){
   fields.network.onchange({target:{id:'net-node',value:'n4'}});click('port:n4p0');click('rewire')
   fields.network.onchange({target:{id:'net-node',value:'n2'}});click('port:n2p4')
  }else if(id===9){
   fields.network.onchange({target:{id:'net-from',value:'n3'}})
   fields.network.onchange({target:{id:'net-to',value:'n4'}})
  }else if([13,16,17,21].includes(id))click('health:ok')
  else click('toggle')
  click('send')
  assert.equal(x.network.after,6000)
 }
 op('check');assert.equal(x.answers.lab,true)
 Template.nav(6);Template.respond('control',cfg.tests[0][2]);Template.nav(7)
 assert.equal(x.score,100);assert.ok(done(id));assert.ok(states[id].templateCredit)
 assert.ok(view.innerHTML.includes('victory-'+pad(id)+'.png'))
 `)
 run(b.save()).js('assert.ok(done('+id+'));assert.equal(Study.book().attempts['+id+'].page,7)')
})
test('Повторная попытка · ошибка и пауза сохраняются, тренировка не меняет зачёт',()=>{
 const b=run(null,'#lesson-010')
 b.js(`
 Template.nav(4);Template.respond('forecast',Template.entry(10).forecast[2]);Template.nav(5)
 Template.labAction('read');Template.labAction('step:15')
 assert.equal(Study.book().attempts[10].first.lab,false)
 Template.pause()
 `)
 run(b.save()).js(`
 Template.open(10)
 assert.ok(view.innerHTML.includes('на паузе'))
 Template.pause();Template.labAction('step:120')
 go(2);Practice.train(10);Practice.action(10,'read')
 Practice.action(10,'step:120');Practice.action(10,'set0');Practice.action(10,'measure')
 for(const q of Template.entry(10).reviews.slice(0,2))Practice.action(10,'answer'+q[2])
 Practice.action(10,'check')
 assert.match(fields['training-result'].textContent,/пройдена/)
 assert.equal(Study.book().attempts[10].network.choice,null)
 assert.equal(done(10),false)
 `)
})
test('План · 401 урок, словарь, награды и поиск после вставки RADIUS',()=>{
 const b=run(null)
 b.js(`
 assert.equal(lessons.length,401)
 assert.equal(blocks.length,51)
 assert.ok(blocks.slice(0,-1).every(g=>g.length===9))
 assert.equal(blocks.at(-1).length,2)
 assert.equal(topics.length,blocks.length)
 assert.equal(Object.keys(modules).length,57)
 assert.equal(specials[272],'Укротитель точек')
 assert.equal(specials[284],'Верните адрес!')
 assert.match(security[396],/учётной записи/)
 for(const [key,n] of Object.entries({'CAPsMAN':272,'RADIUS':241,'802.1X':288,'ИБ':360,'Уязвимость':362,'Минимальные привилегии':365,'Zero Trust':366,'Матрица доступа':377,'Инцидент ИБ':392})){
  assert.equal(lex.find(row=>row[1]===key)[0],n)
 }
 const search={value:'радиус'},passed={checked:false},list={}
 mapBlocks()
 for(const n of [240,247,288,295])assert.ok(list.innerHTML.includes('id="row'+n+'"'))
 search.value='400';mapBlocks()
 assert.ok(list.innerHTML.includes('id="row400"'))
 assert.equal(list.innerHTML.match(/class="entry"/g).length,1)
 `)
})
test('Лаборатория · будущие инструменты показаны без активных команд',()=>{
 const b=run(null)
 b.js(`
 go(2)
 assert.ok(view.innerHTML.includes('В разработке · RADIUS и 802.1X'))
 assert.equal(LanMenu.roadmap().match(/ disabled/g).length,LanMenu.planned.length+LanMenu.scenarios.size)
 assert.doesNotMatch(LanMenu.roadmap(),/onclick|data-act=/)
 for(const t of LanMenu.planned){
  const path=t.path
  assert.ok(LanMenu.children(t.group).includes(path),path)
  assert.equal(LanMenu.actions[path],undefined)
  assert.equal(LanMenu.pending(path),t)
  for(const n of t.lessons)assert.ok(full(n).includes(t.name))
 }
 assert.ok(LanMenu.search('радиус').includes('RADIUS / Client'))
 assert.ok(LanMenu.search('сертификат').includes('Dot1X / Certificates'))
 Topology.open()
 assert.ok(view.innerHTML.includes('В разработке · RADIUS и 802.1X'))
 `)
})

test('LANW · полное покрытие меню, сохранение упражнений и поиск по вложенному пути',()=>{
 run(null).js(`
 const m=LanMenu
 assert.equal(new Set(m.all).size,226)
 assert.equal(m.bindings.size,m.all.length)
 for(const path of m.all){
  const t=m.bindings.get(path)
  assert.ok(t.lessons.length)
  for(const n of t.lessons){
   assert.ok(lessons[n],path)
   assert.ok(full(n).includes(path),path)
  }
 }
 for(const [n,t] of Object.entries(bench456))assert.ok(m.forLesson(+n).some(x=>x.path===t.path),t.path)
 for(const n of [248, 249, 250, 251, 252, 253, 254, 255, 169, 170, 173, 180, 181, 182, 268, 183, 329, 330, 328, 331, 332, 334, 227, 229, 64, 65, 67, 70, 338, 339, 340, 343])assert.ok(security[n]&&lessons[n].length===3)
 const search={value:'Routing → OSPF → Neighbors'},passed={checked:false},list={}
 mapBlocks()
 assert.ok(list.innerHTML.includes('id="row315"'))
 for(const [n,key] of lex)if(n>=24)assert.equal(lex.filter(t=>t[1]===key).length,1)
 `)
})

test('401 занятие · опорные темы, сценарии, сроки и 51 награда',()=>{
 run(null).js(`
 const {requires,tools,timing}=LanMenu.studyMap
 assert.equal(new Set(blocks.map(g=>g[0][3])).size,51)
 assert.equal(new Set(lessons.map(l=>l[0])).size,401)
 go(4)
 for(const [i,[header]] of blocks.entries()){
  assert.ok(view.innerHTML.includes(header[3]),header[3])
  assert.equal(badge(i*8),header[3])
 }
 for(const [n,row] of lessons.entries()){
  assert.ok(row.length===3&&row.every(x=>x.trim()))
  if(n)assert.ok(requires[n].length)
  assert.ok(requires[n].every(k=>Number.isInteger(k)&&k>=0&&k<n),String(n))
  assert.ok(tools[n]&&full(n).includes(tools[n]))
  if(n>=57){
   assert.ok(full(n).includes(timing[n]))
   assert.ok(LanMenu.scenarios.get(tools[n]).lessons.includes(n))
   for(const k of requires[n])assert.ok(full(n).includes(lessons[k][0]))
  }
 }
 for(const t of LanMenu.bindings.values())assert.ok(t.lessons.every(n=>lessons[n]))
 assert.ok(LanMenu.forLesson(91).some(t=>t.label==='Active Directory'))
 assert.ok(LanMenu.forLesson(188).some(t=>t.path==='Bridge / VLANs'))
 assert.ok(LanMenu.forLesson(289).some(t=>t.label==='Certificates'))
 assert.equal(lex.find(t=>t[1]==='Active Directory')[0],91)
 assert.ok(lex.every(t=>lessons[t[0]]))
 `)
})

test('Кабинет · карусели, план, сброс и восстановление',()=>{
 const b=run(null)
 b.js(`
 loadProgress({...fresh(),score:95,garden:{...fresh(),score:85}})
 for(let n=0;n<16;n++)Study.record(n,false)
 keep()
 const h=home()
 assert.equal(h.match(/class="deck-slide"/g).length,15)
 assert.equal(h.match(/class="deck-slide" hidden/g).length,13)
 assert.doesNotMatch(h,/Пройти заново|<summary>Мои навыки/)
 assert.ok(full(0).includes("<b>Зачтено</b>"))
 assert.ok(full(0).includes("<b>До начала</b>"))
 const elements=[{hidden:false},{hidden:true}],status={}
 const deck={closest:()=>deck,querySelectorAll:()=>elements,querySelector:()=>status}
 Study.turn(deck,-1);assert.equal(status.textContent,'2 / 2');assert.equal(elements[1].hidden,false)
 Study.turn(deck,1);assert.equal(elements[0].hidden,false)
 $('profile').close=()=>{}
 localStorage.setItem('lanw.topology','untouched')
 resetCourse()
 assert.equal(ids().length,0);assert.equal(Study.queue().length,0)
 assert.equal(localStorage.getItem('lanw.topology'),'untouched')
 resetCourse(true)
 assert.equal(demo[0],95);assert.equal(demo[1],85)
 assert.equal(Study.queue().length,5)
 for(let n=0;n<44;n++){
  if(n===41)assert.match(full(n),/В разработке для свободной лаборатории · IP \\/ ARP/);else assert.doesNotMatch(full(n),/В разработке для свободной лаборатории/)
  assert.ok(LanMenu.forLesson(n).length)
  Practice.train(n,true)
  assert.ok(view.innerHTML.includes('Practice.group('+(n>>3)+')'))
 }
 `)
})

for(const [id,steps] of [
 [24,[[1],[3],[0]]],
 [25,[[0,2,5],[1,3,5],[0,4,6]]],
 [26,[[3],[0,1,3],[0,3]]],
 [27,[[0,3],[1,4],[2,5],[0,6]]]
])test('Склад · неверный шаг, восстановление и зачёт '+id,()=>{
 const route='#template-0'+id
 let b=run(null,'','/urok-0'+id)
 assert.ok(b.view.innerHTML.includes('scene0'+id+'.mp3'))
 b.js(`const config=Template.entry(${id}), storeLab=config.lab, first=storeLab.init()
 assert.equal(storeLab.apply(first,'run').pass,false)
 assert.equal(first.step,0)
 assert.equal(storeLab.apply(first,'check').pass,false)
 Template.nav(1);Template.reveal(true);Template.nav(2)
 assert.ok(view.innerHTML.includes('kira0${id}.mp4'))
 Template.nav(3);Template.example();Template.respond('case1',config.cases[1][2]);Template.respond('case2',config.cases[2][2])
 Template.nav(4);Template.respond('forecast',config.forecast[2]);Template.nav(5)`)
 for(const [k,picks] of steps.entries()){
  b.js(`for(const i of ${JSON.stringify(picks)})Template.labAction('pick'+i);Template.labAction('run')`)
  if(k===0)b=run(b.save(),route)
  assert.equal(b.js('Study.book().attempts['+id+'].network.step'),k+1)
 }
 b.js(`Template.labAction('check');Template.nav(6);Template.respond('control',Template.entry(${id}).tests[0][2]);Template.nav(7);assert.equal(demo[${id}],100)`)
 assert.ok(b.view.innerHTML.includes('victory-0'+id+'.png'))
 if(id===27)b.js('assert.deepEqual(Study.book().attempts[27].network.table,{0:4,1:2,2:3})')
})

for(const [id,steps] of [
 [28,[[1,2],[0],[1],[1,2]]],
 [29,[[1],[1],[3],[0,2]]],
 [30,[[1,3,4],[1,2],[1]]],
 [31,[[0],[0,2],[2],[0],[0],[0]]]
])test('Отгрузка · прямой вход, ошибка, восстановление, результат и тренировка '+id,()=>{
 let b=run(null,'','/urok-0'+id)
 assert.ok(b.view.innerHTML.includes('scene0'+id+'.mp3'))
 b.js(`const unit=Template.entry(${id}),sim=unit.lab,start=sim.init()
 assert.equal(sim.apply(start,'check').pass,false)
 assert.equal(sim.apply(start,'run').pass,false)
 assert.equal(sim.valid({...start,step:99}),false)
 Template.findGuest()
 Template.nav(1);Template.reveal(true);Template.nav(2)
 assert.equal(view.innerHTML.includes('kira0${id}.mp4'),${id}<=35)
 Template.nav(3);Template.example();Template.respond('case1',unit.cases[1][2]);Template.respond('case2',unit.cases[2][2])
 Template.nav(4);Template.respond('forecast',unit.forecast[2]);Template.nav(5)`)
 for(const [k,picks] of steps.entries()){
  b.js(`for(const i of ${JSON.stringify(picks)})Template.labAction('p'+i);Template.labAction('run')`)
  if(k===0)b=run(b.save(),'','/urok-0'+id)
  assert.equal(b.js('Study.book().attempts['+id+'].network.step'),k+1)
 }
 b.js(`Template.labAction('check');Template.nav(6);Template.respond('control',Template.entry(${id}).tests[0][2]);Template.nav(7);assert.equal(demo[${id}],100)`)
 assert.ok(b.view.innerHTML.includes('victory-0'+id+'.png'))
 if(id===31)b.js(`assert.equal(complete(3),false);for(let z=24;z<31;z++)demo[z]=90;assert.ok(prizes(31).includes('Адресат найден'))`)
 b.js(`Practice.train(${id},true);Practice.action(${id},'p${steps[0][0]}');Practice.train(${id});assert.ok(view.innerHTML.includes('aria-pressed="true"'));assert.equal(demo[${id}],100)`)
})

for(const [id,steps] of [
 [32,[[1,4,5,7],[1],[2],[0,2,5,7]]],
 [33,[[23],[25],[19],[1]]],
 [34,[['clear'],[0,1],[1],[2]]],
 [35,[[1],[1],[2],[1],[1],[0]]],
 [36,[[1],[0],[1],[1]]],
 [37,[[1],[0],[1],[1]]],
 [38,[[1],[0],[1],[1],[0],[1],[0]]]
])test('Адресация IPv4 · прямой вход, ошибка, восстановление, результат и тренировка '+id,()=>{
 let b=run(null,'','/urok-0'+id)
 assert.ok(b.view.innerHTML.includes('scene0'+id+'.mp3'))
 b.js(`const unit=Template.entry(${id}),sim=unit.lab,start=sim.init()
 assert.equal(sim.apply(start,'check').pass,false)
 sim.apply(start,'p0');assert.equal(sim.apply(start,'run').pass,false);assert.equal(start.step,0)
 assert.equal(sim.valid({...start,step:99}),false)
 Template.findGuest()
 Template.nav(1);Template.reveal(true);Template.nav(2)
 assert.equal(view.innerHTML.includes('kira0${id}.mp4'),${id}<=35)
 Template.nav(3);Template.example();Template.respond('case1',unit.cases[1][2]);Template.respond('case2',unit.cases[2][2])
 Template.nav(4);Template.respond('forecast',unit.forecast[2]);Template.nav(5)`)
 for(const [k,picks] of steps.entries()){
  b.js(`for(const i of ${JSON.stringify(picks)})Template.labAction(i==='clear'?i:'p'+i);Template.labAction('run')`)
  if(k===0)b=run(b.save(),'','/urok-0'+id)
  assert.equal(b.js('Study.book().attempts['+id+'].network.step'),k+1)
 }
 b.js(`Template.labAction('check');Template.nav(6);Template.respond('control',Template.entry(${id}).tests[0][2]);Template.nav(7);assert.equal(demo[${id}],100)`)
 assert.ok(b.view.innerHTML.includes('victory-0'+id+'.png'))
 b.js('assert.equal(complete(4),false)')
 b.js(`Practice.train(${id},true);Practice.action(${id},'p1');Practice.train(${id});assert.ok(view.innerHTML.includes('aria-pressed="true"'));assert.equal(demo[${id}],100)`)
})

test('Теория · по два ролика YouTube во всех опубликованных уроках',()=>{
 run(null).js(`
 const seenClips=new Set()
 for(const n of Object.keys(modules).map(Number)){
  const entry=Template.entry(n),pair=lessonVideos[n].pair
  assert.equal(pair.length,2)
  assert.equal(entry.videos.filter(v=>v.youtube).length,2)
  assert.equal(new Set(pair.map(v=>v.id)).size,2)
  assert.ok(lessonVideos[n].question)
  for(const v of pair){
   assert.match(v.id,/^[a-zA-Z0-9_-]{11}$/)
   if(n>=24){
    assert.ok(!seenClips.has(v.id)&&v.note&&v.topic&&v.language)
    assert.ok(v.end!=null? v.end>v.at&&Study.duration([v])===v.end-v.start : Study.duration([v])>v.at)
   }
   seenClips.add(v.id)
  }
  Template.open(n);Template.nav(2)
  assert.equal(view.innerHTML.split('class="videoPlay"').length-1,2)
  if(n>=24&&n<=35)assert.ok(view.innerHTML.includes('kira'+pad(n)+'.mp4'))
 }
 `)
})
test('Пост · награда только за целый блок и только на финале, включая короткий блок',()=>{
 run(null).js(`
 for(const [i,b] of blocks.entries()){
  const last=i*8+b.length-2
  for(let n=i*8;n<=last;n++)demo[n]=95
  assert.equal(earnedBlockAward(last),badge(last))
  assert.ok(prizes(last).includes(badge(last)))
  if(last>i*8)assert.equal(earnedBlockAward(last-1),null)
  delete demo[i*8]
  assert.equal(earnedBlockAward(last),null)
 }
 `)
})
test('Сцена · в каждом уроке есть схема с последовательной подсветкой',()=>{
 const b=run(null,'#template-022')
 b.js(`
 for(let id=0;id<lessons.length;id++){
  const unit=Template.entry(id)
  if(!unit)continue
  Template.open(id,0)
  fields['scene-sound']={currentTime:0,isConnected:true,dataset:{}}
  fields['scene-caption']={dataset:{slide:'0'}}
  let found=false
  unit.scene.slides.forEach((s,i)=>{
   Template.jumpScene(i)
   if(i&&fields['scene-motion'].innerHTML.includes('cue-path'))found=true
  })
  assert.ok(found,'Сцена '+id)
 }`)
})
test('Теория и прогноз · практическая заявка только перед прогнозом во всех готовых уроках',()=>{
 run(null).js(`
 for(const n of Object.keys(modules).map(Number)){
  const c=Template.entry(n)
  Template.open(n,2)
  assert.ok(!view.innerHTML.includes('Заявка · '+c.place),String(n))
  assert.ok(!view.innerHTML.includes('<h2>'+c.issue+'</h2>'),String(n))
  assert.ok(view.innerHTML.includes('Одна тема, два взгляда'),String(n))
  Template.nav(4)
  assert.ok(view.innerHTML.includes('aria-label="Заявка урока"'),String(n))
  assert.ok(view.innerHTML.includes('<h3>'+c.issue+'</h3>'),String(n))
  assert.ok(view.innerHTML.includes(c.labGuide),String(n))
 }
 `)
})
test('Единый заголовок теории и новый экран зачёта во всех готовых уроках',()=>{
 run(null).js(`
 for(const n of Object.keys(modules).map(Number)){
  Template.open(n,2)
  assert.equal((view.innerHTML.match(/class="label theory-heading"/g)||[]).length,1,String(n))
  assert.ok(view.innerHTML.includes('ТЕОРИЯ · '),String(n))
  const a=Study.book().attempts[n]
  for(const k of ['case0','case1','case2','forecast','lab','control']){a.answers[k]=true;a.first[k]=true}
  a.elapsed[0]=60;a.retries[0]=30;a.video=10
  Template.nav(7)
  assert.ok(view.innerHTML.includes('Урок пройден!'),String(n))
  assert.ok(!view.innerHTML.includes('заявка закрыта'),String(n))
  assert.ok(view.innerHTML.includes('100% за попытку'),String(n))
  assert.ok(view.innerHTML.includes('1:40'),String(n))
  assert.equal((view.innerHTML.match(/class="time-row"/g)||[]).length,9,String(n))
  assert.equal((view.innerHTML.match(/class="result-check"/g)||[]).length,5,String(n))
  assert.ok(view.innerHTML.includes('pilot-win'),String(n))
  assert.ok(view.innerHTML.includes('Пост для соцсетей'),String(n))
 }
 `)
})
test('Вспомнить и вступления к практике во всех готовых уроках',()=>{
 run(null).js(`
 for(const n of Object.keys(modules).map(Number)){
  Template.open(n,1)
  assert.ok(view.innerHTML.includes('recall-layout'))
  if(n===0)assert.ok(view.innerHTML.includes('ПК · ?'))
  Template.reveal(true)
  if(n===0)assert.ok(view.innerHTML.includes('ПК с настроенной пересылкой'))
  for(const page of [2,3,4,5,6]){
   Template.nav(page)
   assert.equal((view.innerHTML.match(/class="stage-guide"/g)||[]).length,[3,4,5].includes(page)?1:0,n+' / '+page)
  }
  Study.book().attempts[n].answers.forecast=true
  Template.nav(5)
  assert.ok(view.innerHTML.includes(Template.entry(n).labGuide))
 }
 `)
})
test('Прогноз: одно объяснение после сверки, первый выбор и данные опыта сохраняются',()=>{
 run(null).js(`
 for(const n of Object.keys(modules).map(Number)){
  Template.open(n,4)
  const c=Template.entry(n),[,choices,correct,why]=c.forecast
  assert.ok(!view.innerHTML.includes('forecast-feedback'))
  const wrong=(correct+1)%choices.length
  Template.respond('forecast',wrong)
  assert.ok(!view.innerHTML.includes('forecast-feedback'))
  Template.respond('forecast',correct)
  const feedback=view.innerHTML.split('class="forecast-feedback"')[1].split('</div>')[0]
  assert.ok(feedback.includes('Первый прогноз · '+choices[wrong]))
  assert.ok(feedback.includes('После исправления · '+choices[correct]))
  assert.equal(feedback.split(why).length,2)
  if(c.demo)assert.ok(feedback.includes(c.demo))
  Template.nav(5)
  assert.ok(c.labGuide.length>65 && c.issue.length>45,String(n))
  assert.ok(view.innerHTML.includes(c.labGuide),String(n))
  assert.ok(view.innerHTML.includes('Первый прогноз</b> · '+choices[wrong]),String(n))
  assert.ok(view.innerHTML.includes('После исправления</b> · '+choices[correct]),String(n))
  if(n<22)assert.equal(!!c.lab.host,[6,8,16,17].includes(n))
 }
 `)
})

test('Рабочие смены · 7 объектов, 19 заявок, отдельные сохранения и приглашение',()=>{
 run().js(`
 Practice.shift()
 for(const name of ['Мастерская Киры','Цветочная ферма','Рыбная ферма','Склад','Металлургический комбинат'])assert.ok(view.innerHTML.includes(name))
 assert.ok(Practice.catalog().includes('7 смен · 19 заявок'))
 assert.equal(Shifts.invite(7),'')
 for(let n=0;n<8;n++)demo[n]=100
 assert.ok(Shifts.invite(7).includes('Shifts.open(0)'))
 assert.equal(Shifts.invite(31),'')
 Shifts.open(0);Shifts.edit('hyp','Проверить мастерскую')
 Shifts.open(3);Shifts.edit('hyp','Проверить склад')
 Shifts.open(0);assert.match(fields.duty.innerHTML,/Проверить мастерскую/)
 Shifts.open(3);assert.match(fields.duty.innerHTML,/Проверить склад/)
 assert.ok(localStorage.getItem('lanw.shift')==null)
 `)
})
for(const [id,path] of [
 [6,[[{router:1},0,1],[{address:24},2,0],[{profile:1},1,1]]],
 [5,[[{meter:30},1,0],[{gateway:1},0,1]]],
 [5,[[{meter:31},1,0],[{gateway:1},0,1]]],
 [0,[[{uplink:1},0,1],[{device:1,client:1},1,0]]],
 [0,[[{uplink:1},0,1],[{device:1,client:2},1,0]]],
 [1,[[{line:1},2,0],[{server:1,transport:1},0,1],[{rate:8},0,0]]],
 [1,[[{line:1},2,0],[{server:1,transport:1},0,1],[{copy:10},0,0]]],
 [3,[[{port:3},1,1],[{scanner:1},2,0],[{extra:0},0,1]]],
 [3,[[{port:3},1,1],[{scanner:1},2,0],[{main:0},0,1]]],
 [4,[[{terminalPrefix:25},0,0],[{instrument:130},0,0],[{newBlock:192},0,0],[{aggregate:27},0,0]]],
 [4,[[{terminalPrefix:25},0,0],[{instrument:131},0,0],[{newBlock:208},0,0],[{aggregate:27},0,0]]]
]){
 test('Смена '+id+' · прохождение, откат, доказательства '+JSON.stringify(path.at(-1)[0]),()=>{
  run().js(`
  const id=${id},tasks=${JSON.stringify(path)}
  const state=()=>JSON.parse(localStorage.getItem('lanw.shift.block.'+id))
  const {act,edit}=Shifts
  Shifts.open(id)
  tasks.forEach(([settings,cause,proof],i)=>{
   assert.match(fields.duty.innerHTML,/Сообщение с объекта/)
   edit('hyp','<тест>');act('hint');act('close')
   assert.equal(state().stage,i)
   act('test');assert.ok(state().before)
   act('side')
   for(const [k,v] of Object.entries(settings))edit(k,String(v))
   assert.equal(state().side,null)
   act('reset');assert.deepEqual(state().net,state().baseline)
   act('test')
   for(const [k,v] of Object.entries(settings))edit(k,String(v))
   edit('cause',String(cause));edit('proof',String(proof))
   act('test');act('close');assert.equal(state().stage,i)
   act('side')
   assert.equal((fields.duty.innerHTML.match(/duty-measure good/g)||[]).length,2)
   assert.equal(state().result,null)
   assert.equal(state().side,null)
   const saved=state()
   localStorage.setItem('lanw.shift.block.'+id,JSON.stringify({...saved,result:[true,'старый замер'],side:[true,'старый замер']}))
   Shifts.list();Shifts.open(id)
   assert.doesNotMatch(fields.duty.innerHTML,/duty-measure|старый замер/)
   assert.deepEqual(state().net,saved.net)
   act('close');assert.equal(state().stage,i)
   act('test');act('close');assert.equal(state().stage,i)
   act('side')
   assert.equal((fields.duty.innerHTML.match(/duty-measure good/g)||[]).length,2)
   edit('proof',String(1-proof));act('close');assert.equal(state().stage,i)
   edit('proof',String(proof));act('close')
   assert.equal(state().stage,i+1)
   assert.equal(state().log.length,i+1)
  })
  assert.match(fields.duty.innerHTML,/Смена завершена/)
  assert.doesNotMatch(fields.duty.innerHTML,/<тест>/)
  assert.equal(ids().length,0)
  Shifts.open(id,true);assert.equal(state().stage,0)
  `)
 })
}
test('Смена · отключение провайдера и ошибочные действия на складе не дают зачёт',()=>{
 run().js(`
 const {act,edit}=Shifts
 Shifts.open(0);act('test');edit('uplink','2');act('test')
 assert.doesNotMatch(fields.duty.innerHTML,/duty-measure good/)
 Shifts.open(3);act('test');edit('port','0');act('test')
 assert.doesNotMatch(fields.duty.innerHTML,/duty-measure good/);assert.match(fields.duty.innerHTML,/SW-01 выдаёт на .*ether3/)
 `)
})
test('Вход в любую смену не показывает прошлые измерения, подсказка не запускает тест',()=>{
 run().js(`
 for(const id of [0,1,2,3,4]){
  Shifts.open(id,true)
  const html=()=>id===2?view.innerHTML+fields['#net-report'].innerHTML:fields.duty.innerHTML
  assert.match(html(),/duty-grid/)
  assert.match(html(),/Проверка на стенде/)
  assert.doesNotMatch(html(),/duty-measure/)
  if(id===2)Practice.help()
  else {Shifts.act('hint');Shifts.act('side')}
  assert.doesNotMatch(html(),/duty-measure/)
 }
 `)
})

test('039 · адресный план, независимый аудит, отказ от перекрытия, награда и переход в смену',()=>{
 let b=run(null,'','/urok-039')
 b.js(`
 const u=Template.entry(39),planLab=u.lab
 assert.equal(Template.active(),39)
 const x=planLab.init()
 assert.equal(planLab.apply(x,'check').pass,false)
 assert.equal(planLab.apply(x,'verify').pass,false)
 // Два допустимых размещения, включая перестановку соседних отделов.
 for(const plan of [[0,128,192,208,224],[0,128,240,224,192]]){
  const y=planLab.init()
  ;[25,26,28,28,29].forEach((p,i)=>planLab.apply(y,'p'+i+':'+p))
  plan.forEach((v,i)=>planLab.apply(y,'o'+i+':'+v))
  planLab.apply(y,'verify');assert.equal(y.step,1)
  planLab.apply(y,'s:'+(plan[2]===192?192:224));planLab.apply(y,'r:48')
  assert.equal(planLab.apply(y,'audit').pass,false);assert.equal(y.step,1)
  planLab.apply(y,'r:64');planLab.apply(y,'audit');assert.equal(y.step,2);assert.ok(planLab.apply(y,'check').pass)
 }
 Template.nav(1);Template.reveal(true);Template.nav(2);Template.nav(3);Template.example()
 Template.respond('case1',u.cases[1][2]);Template.respond('case2',u.cases[2][2]);Template.nav(4);Template.respond('forecast',u.forecast[2]);Template.nav(5)
 assert.match(view.innerHTML,/Прокат/)
 Template.labAction('check');assert.ok(!Study.book().attempts[39].answers.lab)
 ;[25,26,28,28,29].forEach((p,i)=>Template.labAction('p'+i+':'+p))
 ;[0,128,192,208,224].forEach((v,i)=>Template.labAction('o'+i+':'+v))
 Template.labAction('verify');assert.equal(Study.book().attempts[39].network.step,1)
 `)
 b=run(b.save(),'','/urok-039')
 b.js(`
 assert.equal(Study.book().attempts[39].network.step,1)
 assert.equal(Study.book().attempts[39].first.lab,false)
 Template.labAction('s:192');Template.labAction('r:64');Template.labAction('audit');Template.labAction('check')
 Template.nav(6);Template.respond('control',Template.entry(39).tests[0][2]);Template.nav(7)
 assert.equal(demo[39],80);assert.equal(earnedBlockAward(39),null)
 for(let n=32;n<39;n++)demo[n]=100
 assert.equal(earnedBlockAward(39),'Повелитель масок')
 assert.ok(Shifts.invite(39).includes('Shifts.open(4)'))
 assert.match(nextLessonLink(39),/040.*Знакомство с Wireshark/)
 Practice.train(39,true);Practice.action(39,'p0:25');assert.match(view.innerHTML,/Прокат/)
 assert.equal(demo[39],80)
 `)
})
test('Смена IPv4 · ошибочная маска, конфликт, перекрытие и широкая сводка не дают закрыть заявку',()=>{
 run().js(`
 Shifts.open(4);Shifts.act('test');Shifts.edit('terminalPrefix','24');Shifts.act('test')
 assert.doesNotMatch(fields.duty.innerHTML,/duty-measure good/)
 Shifts.edit('terminalPrefix','25');Shifts.edit('hyp','маска');Shifts.edit('cause','0');Shifts.edit('proof','0');Shifts.act('test');Shifts.act('side');Shifts.act('close')
 Shifts.act('test');Shifts.edit('instrument','132');Shifts.act('test');Shifts.act('side');assert.doesNotMatch(fields.duty.innerHTML,/duty-measure good/)
 Shifts.edit('instrument','130');Shifts.edit('hyp','граница');Shifts.edit('cause','0');Shifts.edit('proof','0');Shifts.act('test');Shifts.act('side');Shifts.act('close')
 Shifts.act('test');Shifts.edit('newBlock','224');Shifts.act('test');assert.doesNotMatch(fields.duty.innerHTML,/duty-measure good/)
 Shifts.edit('newBlock','192');Shifts.edit('hyp','перекрытие');Shifts.edit('cause','0');Shifts.edit('proof','0');Shifts.act('test');Shifts.act('side');Shifts.act('close')
 Shifts.act('test');Shifts.edit('aggregate','25');Shifts.act('test');assert.doesNotMatch(fields.duty.innerHTML,/duty-measure good/)
 assert.equal(JSON.parse(localStorage.getItem('lanw.shift.block.4')).stage,3)
 `)
})

// Блок сетевого анализа: неправильное действие не даёт зачёт, сохранение
// восстанавливает стенд. Самостоятельная тренировка не меняет баллы.
for(const [id,ops] of [
 [40,['port:0','capture','filter:icmp','check','filter:ip.addr == 192.168.10.11 && ip.addr == 192.168.10.22','filter:']],
 [41,['row:1','row:3','mac:1']],
 [42,['send','send','clear','send','proof:1']],
 [43,['capture','row:2','field0:0','field1:2','field2:0','field3:3']],
 [44,['open:0','open:1','field0:0','field1:0','field2:1','field3:1','field4:0','expired:1']],
 [45,['ping:0','view:0','ping:1','view:1','ping:2','view:2','answer0:0','answer1:1','answer2:2','source:1','limit:2']],
[47, ["open", "pick:1", "pick:2", "repeat", "ans:1"]],
[48, ["open", "pick:1", "pick:3", "pick:5", "repeat", "ans:0"]],
[49, ["open", "pick:0", "pick:2", "pick:3", "repeat", "ans:2"]],
[50, ["open", "pick:3", "pick:4", "repeat", "ans:1"]],
[51, ["open", "pick:0", "pick:1", "repeat", "ans:0"]],
[52, ["open", "set:0:1", "set:1:1", "after", "side", "why:0"]],
[53, ["open", "set:0:2", "set:1:3", "set:2:1", "set:3:0", "set:4:1", "after", "side", "why:1"]],
[54, ["open", "set:0:2", "set:1:1", "set:2:0", "after", "side", "why:1"]],
[55, ["open", "set:0:2", "set:1:1", "after", "side", "why:2"]],
[56, ["open", "set:0:0", "set:1:1", "set:2:2", "set:3:1", "after", "side", "why:1"]],
 [46,['ttl1','ttl2','ttl3','inspect','first:1','gap:2','end:0','back:1']]
])test('Пакетный анализ · сценарий, восстановление и зачёт '+id,()=>{
 let b=run(null,'','/urok-0'+id)
 assert.match(b.view.innerHTML,new RegExp('workshop-0'+id))
 b.js(`const u=Template.entry(${id});const x=u.lab.init();assert.equal(u.lab.apply(x,'check').pass,false)
 Template.nav(1);Template.reveal(true);Template.nav(2);Template.nav(3);Template.example();
 Template.respond('case1',u.cases[1][2]);Template.respond('case2',u.cases[2][2]);Template.nav(4);Template.respond('forecast',u.forecast[2]);Template.nav(5);
 Template.labAction('check');assert.ok(!Study.book().attempts[${id}].answers.lab)`)
 const initOps=ops.slice(0,2)
 for(const op of initOps)b.js('Template.labAction('+JSON.stringify(op)+')')
 const prior=b.js('JSON.stringify(Study.book().attempts['+id+'].network)')
 b=run(b.save(),'','/urok-0'+id)
 assert.equal(b.js('JSON.stringify(Study.book().attempts['+id+'].network)'),prior)
 for(const op of ops.slice(2))b.js('Template.labAction('+JSON.stringify(op)+')')
 b.js(`const entry=Template.entry(${id});Template.labAction('check');assert.ok(Study.book().attempts[${id}].answers.lab);
 Template.nav(6);Template.respond('control',entry.tests[0][2]);Template.nav(7);assert.equal(demo[${id}],80);
 Practice.train(${id},true);assert.equal(demo[${id}],80)`)
})

test('044–056 · задания содержат контекст и критерии, случайный ответ без наблюдения не засчитывается',()=>{
 run().js(`
 for(const n of [44,45,46,47,48,49,50,51,52,53,54,55,56]){
  const u=Template.entry(n);assert.ok(u.issue.length>35);assert.ok(u.goal.length>80);
  for(const [question] of [...u.cases,u.forecast,...u.tests])assert.ok(question.length>90, question);
  const x=u.lab.init();assert.equal(u.lab.apply(x,'check').pass,false);
  assert.match(u.lab.render(x,false),/Открой|открой/);
 }
 const t=Template.entry(44).lab, x=t.init();[0,0,1,1,0].forEach((a,i)=>t.apply(x,'field'+i+':'+a));t.apply(x,'expired:1');assert.equal(t.apply(x,'check').pass,false);
 const p=Template.entry(45).lab,y=p.init();[0,1,2].forEach((a,i)=>p.apply(y,'answer'+i+':'+a));p.apply(y,'source:1');p.apply(y,'limit:2');p.apply(y,'view:0');assert.equal(p.apply(y,'check').pass,false);
 `)
})

// Для каждой тренировки проверяем реальный обработчик, ошибку, повтор и независимость от зачёта.
for(const [id,steps,bad,fix] of [
 [40,['port:0','capture','filter:ip.addr == 192.168.10.22 && ip.addr == 192.168.10.11'],'filter:icmp',['filter:ip.addr == 192.168.10.11 && ip.addr == 192.168.10.22','filter:']],
 [41,['row:1','row:2','mac:1'],'check',['row:3']],
 [42,['send','send','clear','send','proof:1'],'clear',['send']],
 [43,['capture','row:0','row:1','field0:0','field1:2','field2:0','field3:3'],'check',['row:2']],
 [44,['open:0','open:1','field0:0','field1:0','field2:1','field3:1','field4:0'],'expired:0',['expired:1']],
 [45,['ping:0','view:0','ping:1','view:1','ping:2','view:2','answer0:0','answer1:1','answer2:2','source:1'],'limit:0',['limit:2']],
[47, ["open", "pick:1", "pick:2", "repeat"], "ans:2", ["ans:1"]],
[48, ["open", "pick:1", "pick:3", "pick:5", "repeat"], "ans:1", ["ans:0"]],
[49, ["open", "pick:0", "pick:2", "pick:3", "repeat"], "ans:0", ["ans:2"]],
[50, ["open", "pick:3", "pick:4", "repeat"], "ans:2", ["ans:1"]],
[51, ["open", "pick:0", "pick:1", "repeat"], "ans:1", ["ans:0"]],
[52, ["open", "set:0:1", "set:1:1", "after", "side"], "why:1", ["why:0"]],
[53, ["open", "set:0:2", "set:1:3", "set:2:1", "set:3:0", "set:4:1", "after", "side"], "why:2", ["why:1"]],
[54, ["open", "set:0:2", "set:1:1", "set:2:0", "after", "side"], "why:2", ["why:1"]],
[55, ["open", "set:0:2", "set:1:1", "after", "side"], "why:0", ["why:2"]],
[56, ["open", "set:0:0", "set:1:1", "set:2:2", "set:3:1", "after", "side"], "why:2", ["why:1"]],
 [46,['ttl1','ttl2','ttl3','inspect','first:1','gap:2','end:0'],'back:0',['back:1']]
])test('Проверка 0'+id+' · самостоятельная тренировка и вывод восьми этапов',()=>{
 const b=run(null,'','/urok-0'+id)
 const u=b.js('Template.entry('+id+')')
 assert.notEqual(u.issue,u.goal)
 assert.ok(u.recallDiagram(false).includes('?'))
 assert.ok(!u.recallDiagram(true).includes('?'))
 for(const [q,items,key,why] of [...u.cases,u.forecast,...u.tests]){
  assert.ok(q.length>=90,q);assert.ok(why.trim().length>20,why)
  if(items.length)assert.ok(items[key])
 }
 const before=b.js('JSON.stringify(demo)')
 b.js('Practice.train('+id+',true)')
 // Браузер пропускает disabled без selected и показывает первый реальный ответ.
 for(const [html] of b.view.innerHTML.matchAll(/<select[^>]*>.*?<\/select>/gs)){
  assert.match(html,/<option value="-1" disabled selected>Выбери/)
  assert.equal(html.match(/ selected/g).length,1)
 }
 const act=op=>b.js('Practice.action('+id+','+JSON.stringify(op)+')')
 for(const op of steps){
  act(op);assert.doesNotMatch(b.view.innerHTML,/Template\.labAction|undefined|\[object Object\]|NaN/)
  if(id===43&&/^row/.test(op))assert.match(b.view.innerHTML,/ARP opcode/)
  if(id===41&&op==='row:1')assert.match(b.view.innerHTML,/Sender MAC: 02:00:00:00:10:11/)
 }
 act(bad);act('check')
 assert.doesNotMatch(b.js("fields['training-result'].textContent"),/Проверка пройдена/)
 for(const op of fix)act(op)
 act('check');assert.match(b.js("fields['training-result'].textContent"),/Проверка пройдена/)
 assert.equal(before,b.js('JSON.stringify(demo)'))
 act('reset');act('check');assert.doesNotMatch(b.js("fields['training-result'].textContent"),/Проверка пройдена/)
 const c=run(null,'','/urok-0'+id)
 c.js('const u=Template.entry('+id+')')
 for(let i=0;i<8;i++){
  c.js('Template.nav('+i+')')
  assert.doesNotMatch(c.view.innerHTML,/undefined|NaN|\[object Object\]|Осталось выполнить/)
  if(i===1)c.js('Template.reveal(true)')
  if(i===3)c.js("Template.example(); Template.respond('case1',u.cases[1][2]);Template.respond('case2',u.cases[2][2])")
  if(i===4){assert.ok(c.view.innerHTML.includes(u.issue));c.js("Template.respond('forecast',u.forecast[2])")}
  if(i===5){
   for(const op of [...steps,...fix,'check'])c.js('Template.labAction('+JSON.stringify(op)+')')
   assert.match(c.view.innerHTML,/Результат лабораторной/)
  }
  if(i===6)c.js("Template.respond('control',u.tests[0][2])")
 }
 assert.equal(c.js('demo['+id+']'),100)
})

// Проверяем все комбинации, в том числе устаревшие замеры, а не только правильный маршрут.
test('052-056 · по одному доказанному решению, повторный замер после правки обязателен',()=>{
 const b=run()
 for(const [id,sizes,answer] of [[52,[3,2],0],[53,[4,4,4,4,3],1],[54,[4,2,2],1],[55,[3,3],2],[56,[3,3,3,2],1]]){
  const u=b.js('Template.entry('+id+')'),lab=u.lab
  let wins=0
  for(let k=0;k<sizes.reduce((a,b)=>a*b);k++){
   const x=lab.init(),go=op=>lab.apply(x,op)
   go('open')
   let j=k
   sizes.forEach((s,i)=>{go('set:'+i+':'+j%s);j=Math.floor(j/s)})
   go('after');go('why:'+answer)
   assert.equal(go('check').pass,false)
   go('side')
   if(go('check').pass){
    wins++
    const v=x.values[0]
    go('set:0:'+((v+1)%sizes[0]));go('set:0:'+v);go('why:'+answer)
    assert.equal(go('check').pass,false)
    assert.ok(!x.after&&!x.side)
   }
  }
  assert.equal(wins,1,String(id))
  assert.equal(u.scene.slides.length,4)
  assert.ok(u.scene.slides.every(([t,,line],i)=>line&&(!i||t>u.scene.slides[i-1][0])))
 }
})


test('002 · прогноз, паспорт и LANW показывают версии одного устройства после перезагрузки страницы',()=>{
 const b=run(null,'#lesson-002')
 b.js(`
 Template.nav(4)
 const cfg=Template.entry(2)
 assert.match(view.innerHTML,/7.14.3.*7.16.2/)
 assert.ok(!view.innerHTML.includes('Разнести характеристики'))
 Template.respond('forecast',1)
 Template.respond('forecast',0)
 Template.nav(5)
 Template.labAction('read')
 Template.labAction('set0')
 Template.labAction('measure')
 `)
 run(b.save(),'#lesson-002').js(`
 assert.ok(view.innerHTML.includes('Первый прогноз</b> · 7.16.2'))
 assert.ok(view.innerHTML.includes('После исправления</b> · 7.14.3'))
 assert.ok(view.innerHTML.includes('загрузчик здесь не указан'))
 Template.labAction('set1')
 Template.labAction('measure')
 assert.ok(view.innerHTML.includes('Current Firmware 7.14.3 · Upgrade Firmware 7.16.2'))
 const cfg=Template.entry(2)
 assert.equal(cfg.lab.apply(Study.book().attempts[2].network,'check').pass,false)
 Template.labAction('answer1')
 Template.labAction('answer0')
 Template.labAction('check')
 assert.ok(view.innerHTML.includes('Заявка закрыта'))
 `)
})
test('Старое прохождение сохраняет зачёт без подмены текста первого прогноза',()=>{
 const b=run(null,'#lesson-002')
 b.js(`
 Template.nav(4)
 Template.respond('forecast',0)
 const x=Study.book().attempts[2]
 delete x.forecastText
 x.predicted=1;Template.nav(4)
 `)
 run(b.save(),'#lesson-002').js(`
 assert.ok(Study.book().attempts[2].answers.forecast)
 assert.ok(!view.innerHTML.includes('Первый прогноз'))
 Template.nav(5)
 assert.ok(view.innerHTML.includes('Заявка 002'))
 assert.ok(!view.innerHTML.includes('Первый прогноз'))
 `)
})
test('Пост · сцена и победа занимают всю ширину квадрата во всех уроках',()=>{
 run(null).js(`
 const draws=[]
 document.createElement=()=>({getContext:()=>({fillRect(){},fillText(){},drawImage(...args){draws.push(args)}})})
 for(const n of Object.keys(modules).map(Number)){
  for(const kind of ['workshop','victory']){
   const source=lessonArt(kind,n)
   const card=renderCard(n,source,kind==='workshop'&&n===1?32:0)
   assert.equal(card.width,1000);assert.equal(card.height,1000)
   assert.equal(draws.length,1)
   const [img,x,y,w,h]=draws.pop()
   assert.equal(img,source);assert.equal(x,0);assert.equal(w,1000);assert.equal(h,1000)
   assert.ok(y<=0&&y+h>=855)
  }
 }
 `)
})
