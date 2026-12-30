// Проверяем сценарии с реальными модулями курса и изолированным хранилищем.
import {readFileSync as read} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
import assert from 'node:assert/strict'
import {test} from 'node:test'
const shell=read('dist/index.html','utf8')
function run(saved,hash=''){
 let now=1000
 const fields={}
 function el(id){return fields[id]??={id,addEventListener(){},pause(){},focus(){},scrollIntoView(){},value:'',classList:{contains:()=>false},
    querySelector:el,querySelectorAll:()=>[],clientWidth:820,clientHeight:410}}
 const view=el('view'),location={hash,pathname:'/',search:'',protocol:'https:'}
 const box=createContext({assert,location,view,Image:class {},window:{addEventListener(){},scrollTo(){}},
  history:{replaceState(a,b,url){location.hash=new URL(url,'https://example.test').hash}},
  document:{getElementById:el},ResizeObserver:class{observe(){}disconnect(){}},setTimeout(){},clearTimeout(){},confirm:()=>true,menu:{querySelectorAll(){return []}},
  localStorage:{getItem(){return saved},setItem(k,data){assert.equal(k,'oleg.path.v1');saved=data}},now:()=>now,fields})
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
 assert.match(b.view.innerHTML,/По памяти/)
 b.js('Template.nav(6)')
 assert.match(b.view.innerHTML,/Осталось выполнить/)
 b.js('Template.nav(0);Template.setText("<img>");Template.reveal(false);Template.nav(1)')
 b.wait(7500)
 b.js('Template.pause()');b.wait(50000);b.js('Template.pause();Template.nav(2);Template.example();Template.respond("case1",0);Template.respond("case2",2);Template.nav(3);Template.respond("forecast",1);Template.nav(4);click("send");assert.equal(pilotAttempt().network.before.end,1030);Template.measure("30");click("health:ok");go(3)')
 assert.match(b.view.innerHTML,/Вернуться к заданию 022/)
 b=run(b.save(),'#template-022')
 assert.match(b.view.innerHTML,/Заявка № 022/)
 b.js('click("send");click("probe");Template.labAction("check");Template.nav(5);Template.respond("control",0);Template.nav(6)')
 assert.match(b.view.innerHTML,/100% за попытку/)
 b.js('assert.equal(Study.book().attempts[22].elapsed[1],7.5);assert.equal(ids().length,1);assert.equal(demo[22],100);Template.nav(0)')
 assert.match(b.view.innerHTML,/&lt;img&gt;/)
 b.js('Template.nav(6);Template.restart();assert.equal(Study.book().attempts[22].best,100)')
})
test('Уверенная ошибка, помощь Киры, проверка нагрузки и второй вариант',()=>{
 const b=run()
 b.js('go(2);Template.open(22,2);Template.example();fields.certainty={value:"yes"};Template.respond("case1",1);assert.equal(Study.queue()[0],22);Template.respond("case1",0);Template.respond("case2",2);Template.nav(3);Template.respond("forecast",1);Template.nav(4);Template.hint();Template.hint();Template.hint();click("send");Template.measure("30");click("health:ok");click("tab:manage");click("disable");click("send");Template.labAction("check");assert.ok(!Study.book().attempts[22].answers.lab)')
 b.js('click("enable");click("send");click("probe");Template.labAction("check");Template.nav(5)')
 assert.match(b.view.innerHTML,/ether6/)
 b.js('Template.respond("control",2);Template.nav(6)')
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
 lesson(22);Template.nav(3);Template.respond('forecast',1);Template.nav(4)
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
 Template.nav(6);assert.equal(done(22),false)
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
 lesson(22);Template.nav(3);Template.respond('forecast',1);Template.nav(4)
 click('send');Template.measure('30');click('health:ok');click('send')
 click('tab:cli')
 fields.network.onchange({target:{id:'net-device',value:'n3'}})
 enter('ping Датчик')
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
 b.js('Template.nav(1)')
 const html=b.view.innerHTML
 assert.match(html,/kira022.mp4/)
 assert.equal(html.match(/class="videoPlay"/g).length,2)
 assert.match(html,/QW-o0HTbM-I&amp;t=282s/)
 assert.match(html,/n7te3M9I8tY&amp;t=56s/)
 assert.match(html,/видео 12:50 · всего 39:50/)
 assert.match(html,/16:35/)
 b.js('go(2)')
 assert.match(b.view.innerHTML,/39:50/)
})
