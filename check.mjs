import {readFileSync as read} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const code=read('dist/visits.js','utf8')
async function simulate(path,exclude=false,offline=false){
  const box={}, window={},scripts=[]
  let address='https://demo.web.app'+path
  await runInNewContext(code,{URL,window,document:{title:'Курс',getElementById:()=>box,
    querySelector:()=>null,createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}},
    navigator:{},localStorage:{getItem:()=>exclude?'yes':'no'},location:{href:address},
    history:{replaceState(a,b,p){address=new URL(p,address).href}},
    fetch:async()=>{if(offline)throw Error();return {ok:true,json:async()=>({measurementId:'G-TEST123'})}}})
  return {address,scripts,events:(window.dataLayer||[]).filter(e=>e[0]==='event')}
}
test('Post opens, refresh and opt out',async()=>{
 for(const id of ['000','001']){
  const p='/urok-'+id
  const visit=await simulate(p+'?post&x=1')
  assert.equal(visit.address,'https://demo.web.app'+p+'?x=1')
  assert.deepEqual(Array.from(visit.events,e=>e[1]),['page_view','post_entry'])
  assert.equal(visit.events[1][2].lesson_number,id)
  assert.equal((await simulate(p)).events.length,1)
  assert.equal((await simulate(p+'?post',true)).scripts.length,0)
  assert.equal((await simulate(p,false,true)).scripts.length,0)
 }
 assert.equal((await simulate('/')).events.length,1)
})
test('Hosting pages',()=>{
 const cfg=JSON.parse(read('firebase.json')).hosting
 assert.equal(cfg.cleanUrls,true)
 for(const name of ['index','urok-000','urok-001']){
  const html=read('dist/'+name+'.html','utf8')
  assert.equal(html.split('src="visits.js').length,2)
  assert(html.includes('id="skipStats"'))
  for (const [,file] of html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css))/g))assert(read('dist/'+file).length)
 }
 assert(read('dist/course.js','utf8').includes("location.origin+lessonPath(n)+'?post'"))
})
