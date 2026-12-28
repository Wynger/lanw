import {readFileSync as read} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const code=read('dist/visits.js','utf8')
async function simulate(path,privateMode=false,offline=false){
  const window={},scripts=[]
  let address='https://demo.web.app'+path
  await runInNewContext(code,{URL,window,document:{title:'Курс',
    querySelector:()=>null,createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}},
    navigator:{globalPrivacyControl:privateMode},location:{href:address},
    history:{replaceState(a,b,p){address=new URL(p,address).href}},
    fetch:async()=>{if(offline)throw Error();return {ok:true,json:async()=>({measurementId:'G-TEST123'})}}})
  return {address,scripts,events:(window.dataLayer||[]).filter(e=>e[0]==='event')}
}
test('Standard views, legacy links and browser privacy',async()=>{
 for(const id of ['000','001','002','003','004','005','006']){
  const p='/urok-'+id
  const visit=await simulate(p+'?post&x=1')
  assert.equal(visit.address,'https://demo.web.app'+p+'?post&x=1')
  assert.deepEqual(Array.from(visit.events,e=>e[1]),['page_view'])
  assert.equal((await simulate(p)).events.length,1)
  assert.equal((await simulate(p+'?post',true)).scripts.length,0)
  assert.equal((await simulate(p,false,true)).scripts.length,0)
 }
 assert.equal((await simulate('/')).events.length,1)
})
test('Hosting pages',()=>{
 const cfg=JSON.parse(read('firebase.json')).hosting
 assert.equal(cfg.cleanUrls,true)
 for(const name of ['index','urok-000','urok-001','urok-002','urok-003','urok-004','urok-005','urok-006']){
  const html=read('dist/'+name+'.html','utf8')
  assert.equal(html.split('src="visits.js').length,2)
  assert(!html.includes('id="skipStats"'))
  for (const [,file] of html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css))/g))assert(read('dist/'+file).length)
 }
 assert(!read('dist/course.js','utf8').includes("?post"))
})
test('Seven lessons, legacy progress, trainers, retries and sharing',()=>{
 const box={assert,location:{origin:'https://demo.test',pathname:'/',hash:''},Image:class {},window:{addEventListener(){},scrollTo(){}},menu:{},view:{},localStorage:{getItem(){},setItem(k,v){this.save=v}},document:{getElementById(){return {pause(){},addEventListener(){}}}}}
 for(const file of ['router','lesson000','videos','poster','lesson001','lessons23','lessons456','course'])runInNewContext(read('dist/'+file+'.js','utf8'),box,{filename:file})
 runInNewContext(`
 // Visiting a later lesson must never skip the first lesson without a credit.
 for(const [scores,visited,expected] of [
  [[],[],0], [[],[2,6],0], [[0],[2],1], [[0],[1,6],1],
  [[0,2,3],[6],1], [[0,1],[6],2], [[0,1,2,3,4,5],[6],6],
  [[0,1,2,3,4,5,6],[],6]
 ]){
  loadProgress({...fresh()})
  for(const n of scores){states[n].score=100;demo[n]=100}
  for(const n of visited)states[n].seen=[0]
  const html=home()
  assert.equal(current,expected)
  const banner=html.split('<section class="panel side">')[0]
  assert.ok(banner.includes(lessons[expected][0]))
  assert.ok(banner.includes(lessonArt('workshop',expected)))
  assert.equal(banner.includes('Все доступные уроки пройдены'),scores.length===7)
 }
 // Completed score survives a retry, but a new lesson with all steps completed
 // still must visit Result before the dashboard moves on.
 loadProgress({...fresh(),score:95,garden:{...fresh(),seen:[0,1,2,3,4,5,6],theory:true,cases:[0,1,2],inspect:3,solved:true}})
 home();assert.equal(current,1);assert.equal(missing(),-1)
 finish();home();assert.equal(current,2)
 for(let n=0;n<6;n++){
  const link=nextLessonLink(n)
  assert.ok(link.includes('class="next-lesson-button"'))
  assert.ok(link.includes('onclick="lesson('+(n+1)+')"'))
  assert.ok(link.includes(lessons[n+1][0]))
  assert.ok(!link.includes('class="cta"'))
 }
 assert.ok(nextLessonLink(6).includes('в разработке'))
 assert.ok(!nextLessonLink(6).includes('onclick'))
 loadProgress({...fresh(),score:95,garden:{...fresh(),score:100}})
 home();assert.equal(current,2)
 const courseIds=Array.from({length:297},(_,i)=>i)
 assert.deepEqual(quickLessons(2),courseIds.slice(0,7))
 for(const [active,first] of [[0,0],[2,0],[100,97],[295,289],[296,289]]){
  assert.deepEqual(quickLessons(active,courseIds),courseIds.slice(first,first+8))
 }
 assert.deepEqual(quickLessons(12,[0,1,4,5,7,9,12,16,19,21,24]),[5,7,9,12,16,19,21,24])
 lesson=(n,s)=>{selectLesson(n);step=s}
 for(const n of [2,3,4,5,6]){
 selectLesson(n)
 assert.equal(missing(),0)
 assert.equal(captions.length,7)
 assert.ok(scene().includes('kira'+pad(n)+'.mp3'))
 assert.ok(modules[n][1]().includes('ИНФОБЕЗОПАСНИКА'))
 assert.equal(lessonVideos[n].pair.length,2);assert.ok(!videoBlock(n).includes("undefined"))
 assert.equal(cases().split('<details').length,4)
 assert.ok(!win().includes('class="correct"'))
 assert.ok(finish().includes('Осталось'))
 z.seen=[0,1,2,3,4,5,6];z.theory=true;z.cases=[0,1,2]
 const el={style:{},classList:{add(){},remove(){}},querySelector(){return el},querySelectorAll(){return []},scrollIntoView(){}}
 el.parentElement=el
 document.getElementById=()=>el
 RouterLab.resetView()
 RouterLab.mount()
 const press=dataset=>el.onclick({target:{closest:()=>({dataset,classList:el.classList})}})
 if(n>=4){
 const task=bench456[n]
 if(n===6){press({nav:'Bridge'});assert.equal(z.inspect,1);assert.ok(el.innerHTML.includes('Hosts'))}
 press({path:task.path})
 assert.ok(el.innerHTML.includes('data-inspect="'+task.target+'"'))
 press({inspect:'0'});assert.equal(z.inspect,2)
 press({inspect:String(task.target)})
 }else{
 press({path:n===2?'System / RouterBOARD':'Interfaces'})
 assert.ok(el.innerHTML.includes(n===2?'data-boot="4"':'data-port="3"'))
 press(n===2?{boot:'5'}:{port:'1'})
 assert.equal(z.inspect,2)
 press(n===2?{boot:'4'}:{port:'3'})
 }
 assert.equal(z.inspect,3)
 const quiz=extraLessons[n].quiz
 extraAnswer((quiz[0][2]+1)%3)
 for(const q of quiz){assert.ok(labExtra().includes(q[0]));extraAnswer(q[2])}
 assert.ok(finish().includes('ЗАЧЁТ'))
 assert.equal(z.score,95)
 retry()
 for(const q of quiz)extraAnswer(q[2])
 finish();assert.equal(z.score,100)
 assert.ok(post(n).includes('/urok-'+pad(n)))
 loadProgress(JSON.parse(localStorage.save))
 assert.equal(states[n].score,100)
 assert.equal(states[0].score,95)
 assert.equal(states[1].score,100)
 }
 assert.equal(ids().length,7)
 `,box)
})
