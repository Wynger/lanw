// Проверяем сценарии с реальными модулями курса и изолированным хранилищем.
import {readFileSync as read} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
import assert from 'node:assert/strict'
import {test} from 'node:test'
const shell=read('dist/index.html','utf8')
function run(saved,hash=''){
 let now=1000
 const fields={},view={},location={hash,pathname:'/',search:'',protocol:'https:'}
 const box=createContext({assert,location,view,Image:class {},window:{addEventListener(){},scrollTo(){}},
  history:{replaceState(a,b,url){location.hash=new URL(url,'https://example.test').hash}},
  document:{getElementById(id){return fields[id]??={addEventListener(){},pause(){},value:''}}},menu:{querySelectorAll(){return []}},
  localStorage:{getItem(){return saved},setItem(k,data){saved=data}},now:()=>now,fields})
 const js=s=>runInContext(s,box)
 js('Date.now=now')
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
 b.js('Template.pause()');b.wait(50000);b.js('Template.pause();Template.nav(2);Template.example();Template.respond("case1",0);Template.respond("case2",2);Template.nav(3);Template.respond("forecast",1);Template.nav(4);Template.labAction("sample");Template.labAction("replace");go(3)')
 assert.match(b.view.innerHTML,/Вернуться к заданию 022/)
 b=run(b.save(),'#template-022')
 assert.match(b.view.innerHTML,/Новый кабель/)
 b.js('Template.labAction("sample");Template.labAction("neighbor");Template.labAction("check");Template.nav(5);Template.respond("control",0);Template.nav(6)')
 assert.match(b.view.innerHTML,/100% за попытку/)
 b.js('assert.equal(Study.book().attempts[22].elapsed[1],7.5);assert.equal(ids().length,0);Template.nav(0)')
 assert.match(b.view.innerHTML,/&lt;img&gt;/)
 b.js('Template.nav(6);Template.restart();assert.equal(Study.book().attempts[22].best,100)')
})
test('Уверенная ошибка, помощь Киры, проверка нагрузки и второй вариант',()=>{
 const b=run()
 b.js('go(2);Template.open(22,2);Template.example();fields.certainty={value:"yes"};Template.respond("case1",1);assert.equal(Study.queue()[0],22);Template.respond("case1",0);Template.respond("case2",2);Template.nav(3);Template.respond("forecast",1);Template.nav(4);Template.hint();Template.hint();Template.hint();Template.labAction("sample");Template.labAction("replace");Template.labAction("load");Template.labAction("sample");Template.labAction("check");assert.ok(!Study.book().attempts[22].answers.lab)')
 b.js('Template.labAction("load");Template.labAction("sample");Template.labAction("neighbor");Template.labAction("check");Template.nav(5)')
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
 other.js("assert.equal(Study.skill(7).status,'Закреплено');assert.equal(demo[0],95);assert.ok(full(22).includes('27 минут'))")
})
