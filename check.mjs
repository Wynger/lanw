// Проверки оболочки сайта, прямых ссылок, медиа и базовых сценариев. Запуск из корня: node --test check.mjs.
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
 for(const id of ['000','001','002','003','004','005','006','007','008','009','010','011','012','013','014','015','016','017','018','019','020','021','022','023','024','025','026','027','028','029','030','031','032','033','034','035','036','037','038','039','040','041','042','043','044','045','046','047','048','049','050','051','052','053','054','055','056']){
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
 for(const name of ['index','urok-000','urok-001','urok-002','urok-003','urok-004','urok-005','urok-006','urok-007','urok-008','urok-009','urok-010','urok-011','urok-012','urok-013','urok-014','urok-015','urok-016','urok-017','urok-018','urok-019','urok-020','urok-021','urok-022','urok-023','urok-024','urok-025','urok-026','urok-027','urok-028','urok-029','urok-030','urok-031','urok-032','urok-033','urok-034','urok-035','urok-036','urok-037','urok-038','urok-039','urok-040','urok-041','urok-042','urok-043','urok-044','urok-045','urok-046','urok-047','urok-048','urok-049','urok-050','urok-051','urok-052','urok-053','urok-054','urok-055','urok-056']){
  const html=read('dist/'+name+'.html','utf8')
  assert.equal(html.split('src="visits.js').length,2)
  assert(!html.includes('id="skipStats"'))
  for (const [,file] of html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css))/g))assert(read('dist/'+file).length)
 }
 assert(!read('dist/course.js','utf8').includes("?post"))
})
test('Fifty-seven lessons, legacy progress, trainers, retries and sharing',()=>{
 const box={assert,location:{origin:'https://demo.test',pathname:'/',hash:''},Image:class {},window:{addEventListener(){},scrollTo(){}},menu:{},view:{},localStorage:{getItem(){},setItem(k,v){this.save=v}},document:{getElementById(){return {pause(){},addEventListener(){}}}}}
 for(const file of ['net/menu','router','lesson000','videos','poster','lesson001','lessons23','lessons456','lessons789','lessons1013','lessons1416','lessons1718','lessons1920','lesson021','net/core','net/ethernet','net/scenarios','net/session','net/diagram','net/operations','net/panels','net/cables','net/editor','study','template','lab022','lesson022','lab023','lesson023','warehouse','net/forwarding','dispatch','net/ipv4','steel','lesson039','packets','services','course'])runInNewContext(read('dist/'+file+'.js','utf8'),box,{filename:file})
 runInNewContext(`
 // Вход в более поздний урок не должен пропускать первый незачтённый урок.
 for(const [scores,visited,expected] of [
  [[],[],0], [[],[2,6],0], [[0],[2],1], [[0],[1,6],1],
  [[0,2,3],[6],1], [[0,1],[6],2], [[0,1,2,3,4,5],[6],6],
  [[0,1,2,3,4,5,6],[],7], [[0,1,2,3,4,5,6,7,8],[9],9], [[0,1,2,3,4,5,6,7,8,9],[],10], [[0,1,2,3,4,5,6,7,8,9,10,11,12,13],[],14], [[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16],[],17], [[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18],[],19],[Array.from({length:20},(_,i)=>i),[],20],[Array.from({length:21},(_,i)=>i),[],21],[Array.from({length:22},(_,i)=>i),[],22],[Array.from({length:23},(_,i)=>i),[],23],[Array.from({length:24},(_,i)=>i),[],24],[Array.from({length:28},(_,i)=>i),[],28],[Array.from({length:32},(_,i)=>i),[],32],[Array.from({length:36},(_,i)=>i),[],36],[Array.from({length:39},(_,i)=>i),[],39],[Array.from({length:40},(_,i)=>i),[],40],[Array.from({length:44},(_,i)=>i),[],44],[Array.from({length:46},(_,i)=>i),[],46],[Array.from({length:47},(_,i)=>i),[],47],[Array.from({length:57},(_,i)=>i),[],56]
 ]){
  loadProgress({...fresh()})
  for(const n of scores){states[n].score=100;demo[n]=100}
  for(const n of visited)states[n].seen=[0]
  const html=home()
  const footer=html.slice(html.lastIndexOf('<footer class="home-footer"'))
  assert.ok(footer.includes('Готово уроков: <b>57 из 401 (14.21%)</b>'))
  assert.ok(homeFooter([]).includes('0 из 401 (0.00%)'))
  assert.ok(footer.includes('Доступные тренажёры: Песочница · IP-калькулятор · Рабочая смена'))
  assert.ok(footer.includes('Кадры и таблица MAC'))
  assert.ok(footer.includes('Wireshark и кэш соседей'))
  assert.ok(footer.includes('Автор - <a href="https://vk.ru/wynger"'))
  assert.ok(footer.endsWith('</footer>'))
  assert.equal(current,expected)
  const banner=html.split('<section class="panel side">')[0]
  assert.ok(banner.includes(lessons[expected][0]))
  assert.ok(banner.includes(lessonArt('workshop',expected)))
  assert.equal(banner.includes('Все доступные уроки пройдены'),scores.length===57)
 }
 // Сохранённый зачёт переживает повторную попытку, а новый урок со всеми шагами
 // всё ещё требует открытия результата, прежде чем кабинет предложит следующий урок.
 loadProgress({...fresh(),score:95,garden:{...fresh(),seen:[0,1,2,3,4,5,6],theory:true,cases:[0,1,2],inspect:3,solved:true}})
 home();assert.equal(current,1);assert.equal(missing(),-1)
 finish();home();assert.equal(current,2)
 for(let n=0;n<56;n++){
  const link=nextLessonLink(n)
  assert.ok(link.includes('class="next-lesson-button"'))
  assert.ok(link.includes('onclick="lesson('+(n+1)+')"'))
  assert.ok(link.includes(lessons[n+1][0]))
  assert.ok(!link.includes('class="cta"'))
 }
 assert.ok(nextLessonLink(56).includes('в разработке'))
 assert.ok(!nextLessonLink(56).includes('onclick'))
 loadProgress({...fresh(),score:95,garden:{...fresh(),score:100}})
 home();assert.equal(current,2)
 const courseIds=Array.from({length:401},(_,i)=>i)
 assert.deepEqual(quickLessons(2),courseIds.slice(0,8))
 for(const [active,first] of [[0,0],[2,0],[100,97],[399,393],[400,393]]){
  assert.deepEqual(quickLessons(active,courseIds),courseIds.slice(first,first+8))
 }
 assert.deepEqual(quickLessons(12,[0,1,4,5,7,9,12,16,19,21,24]),[5,7,9,12,16,19,21,24])
 lesson=(n,s)=>{selectLesson(n);step=s}
 for(const n of [2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21]){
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
 const el={style:{},getBoundingClientRect(){return {top:0}},clientHeight:400,offsetHeight:100,classList:{add(){},remove(){}},querySelector(){return el},querySelectorAll(){return []},scrollIntoView(){}}
 el.parentElement=el
 document.getElementById=()=>el
 RouterLab.resetView()
 RouterLab.mount()
 const press=dataset=>el.onclick({target:{closest:()=>({dataset,classList:el.classList})}})
 if(n>=4){
 const task=bench456[n]
 if(n===6){press({nav:'Bridge'});assert.equal(z.inspect,1);assert.ok(el.innerHTML.includes('Hosts'))}
 if(n===9){press({nav:'IP'});press({path:'IP / Firewall'});assert.ok(el.innerHTML.includes('Connections'))}
 press({path:task.path})
 assert.ok(el.innerHTML.includes('data-inspect="'+task.target+'"'))
 if(n!==7){press({inspect:'0'});assert.equal(z.inspect,2)}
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
 // Интерактивные схемы должны менять состояние и возвращаться к исходному виду.
 const output={textContent:''}, wan={dataset:{wan:'on'},querySelector:()=>output}
 const toggle={closest:()=>wan,setAttribute(){},textContent:''}
 toggleWan789(toggle);assert.equal(wan.dataset.wan,'off');assert.ok(output.textContent.includes('✗ Облачный архив'))
 toggleWan789(toggle);assert.equal(wan.dataset.wan,'on');assert.ok(output.textContent.includes('✓ Облачный архив'))
 const nodes={'[data-client]':{},'[data-server]':{},output:{}}
 const buttons=[{setAttribute(){}},{setAttribute(){}}]
 const ex={querySelectorAll:()=>buttons,querySelector:k=>nodes[k]}
 buttons.forEach(b=>b.closest=()=>ex)
 clientMode789(buttons[1],1);assert.equal(nodes['[data-client]'].textContent,'Камера · клиент')
 clientMode789(buttons[0],0);assert.equal(nodes['[data-server]'].textContent,'Камера · сервер')
 // Интерактивные упражнения: вычисления, выбор графика, порядок полей и уровни.
 const size={value:'900'},rate={value:'100'},units={value:'1.048576'},calcOutput={}
 const calculator={querySelectorAll:()=>[size,rate],querySelector:k=>k==='select'?units:calcOutput}
 recalc1013({closest:()=>calculator})
 assert.ok(calcOutput.textContent.includes('75,5'))
 units.value='1';recalc1013({closest:()=>calculator});assert.ok(calcOutput.textContent.includes('72'))
 rate.value='0';recalc1013({closest:()=>calculator});assert.ok(calcOutput.textContent.includes('положительные'))
 const graphOut={},graphView={querySelectorAll:()=>buttons,querySelector:()=>graphOut}
 const graphBtn={setAttribute(){},closest:()=>graphView}
 profilePick1013(graphBtn,2);assert.ok(graphOut.textContent.includes('пропущенный'))
 layerPick1013(graphBtn,6);assert.ok(graphOut.textContent.includes('кабель'))
 const packetPre={dataset:{packet:''}},packetOut={},packetView={querySelector:k=>k==='pre'?packetPre:packetOut,querySelectorAll:()=>[]}
 const packetBtn={closest:()=>packetView}
 packetPick1013(packetBtn,0);assert.equal(packetPre.dataset.packet,'')
 for(const field of [2,1,3,0])packetPick1013(packetBtn,field)
 assert.equal(packetPre.textContent,['HTTP/1.1 200 OK','Content-Length: 5','','HELLO'].join(String.fromCharCode(10)))
 packetReset1013(packetBtn);assert.equal(packetPre.dataset.packet,'')
 const encapInner={dataset:{level:'0'}},encapOut={},encapView={querySelector:k=>k==='.pack1416'?encapInner:encapOut}
 const encapBtn={closest:()=>encapView}
 for(let i=0;i<5;i++)wrap1416(encapBtn,1)
 assert.equal(encapInner.dataset.level,'4');assert.ok(encapInner.innerHTML.includes('HELLO'))
 for(let i=0;i<5;i++)wrap1416(encapBtn,-1)
 assert.equal(encapInner.dataset.level,'0');assert.ok(!encapInner.innerHTML.includes('shell1416'))
 const diagOut={},diagStep={},diagView={dataset:{diag:'0'},querySelector:k=>k==='output'?diagOut:diagStep}
 const diagBtn={closest:()=>diagView}
 diagPick1416(diagBtn,1);assert.equal(diagView.dataset.diag,'0')
 for(const choice of [0,1,2,0])diagPick1416(diagBtn,choice)
 assert.equal(diagView.dataset.diag,'4');assert.ok(diagStep.innerHTML.includes('завершена'))
 diagReset1416(diagBtn);assert.equal(diagView.dataset.diag,'0')
 const sigNodes={'.trace1416':{setAttribute(k,v){this[k]=v}},output:{},'.duplex1416':{dataset:{}},'.duplexText1416':{}}
 const sigView={querySelector:k=>sigNodes[k]},sigBtn={closest:()=>sigView,parentElement:{querySelectorAll:()=>buttons}}
 sigPick1416(sigBtn,1);assert.equal(sigNodes['.trace1416'].d,signalPath1416(1));assert.ok(sigNodes.output.textContent.includes('Шум'))
 duplex1416(sigBtn,1);assert.equal(sigNodes['.duplex1416'].dataset.mode,'full')
 duplex1416(sigBtn,0);assert.equal(sigNodes['.duplex1416'].dataset.mode,'half')
 const wireOutput={},wireBody={},wireBox={dataset:{wire:'0'},querySelector:k=>k==='output'?wireOutput:wireBody}
 const wb={closest:()=>wireBox,parentElement:{querySelectorAll:()=>[]}}
 wirePick1718(wb,1);assert.ok(wireBody.innerHTML.includes('обрыв'))
 wireAnswer1718(wb,0);assert.ok(wireOutput.textContent.includes('Не совпадает'))
 wireAnswer1718(wb,1);assert.ok(wireOutput.textContent.includes('✓'))
 const opticOut={},opticDiagram={dataset:{}},opticBox={querySelector:k=>k==='output'?opticOut:opticDiagram,querySelectorAll:()=>[]}
 const ob={closest:()=>opticBox}
 opticPick1718(ob,2);assert.equal(opticDiagram.dataset.ready,'false')
 opticPick1718(ob,0);assert.equal(opticDiagram.dataset.ready,'true')
 assert.match(budget1920(19,-4,7),/7 дБ/);assert.match(budget1920(19,0,1),/Перегрузка на 2/);assert.match(budget1920(19,-4,16),/не хватает 2/);assert.match(budget1920(20,4,15),/хватает 8/);assert.match(budget1920(20,3,15),/Остаётся 7/);assert.match(budget1920(20,2,18),/Превышен/)
 assert.equal(agreed021([100,1000],[100]),100);assert.equal(agreed021([1000],[100]),0);assert.equal(agreed021([100,1000],[1000]),1000)
 assert.equal(ids().length,22)
 assert.ok(prizes(7).includes('Первый контакт'))
 `,box)
})

test('Комбинат · все сцены, победы и дорожки 032-035 доступны и различаются',()=>{
 const seen=[]
 for(const id of ['032','033','034','035']){
  for(const path of ['workshop-'+id+'.png','victory-'+id+'.png','scene'+id+'.mp3','kira'+id+'.mp4']){
   const buf=read('dist/'+path)
   assert.ok(buf.length>1024,path)
   assert.ok(!seen.some(b=>b.equals(buf)),path)
   seen.push(buf)
   if(path.endsWith('.png')){
    assert.equal(buf.toString('ascii',1,4),'PNG')
    assert.equal(buf.readUInt32BE(16),buf.readUInt32BE(20))
   }
   if(path.endsWith('.mp4'))assert.equal(buf.toString('ascii',4,8),'ftyp')
  }
 }
})
test('036–039 · уникальные сцены, результаты и озвучка',()=>{
 const seen=[]
 for(const id of ['036','037','038','039']){
  for(const path of ['workshop-'+id+'.png','victory-'+id+'.png','scene'+id+'.mp3']){
   const buf=read('dist/'+path);assert.ok(buf.length>1024,path)
   assert.ok(!seen.some(b=>b.equals(buf)),path);seen.push(buf)
   if(path.endsWith('.png')){assert.equal(buf.toString('ascii',1,4),'PNG');assert.equal(buf.readUInt32BE(16),buf.readUInt32BE(20))}
  }
 }
})

// Контроль учебных PCAP: формат Ethernet, корректные границы записей и
// ожидаемое количество кадров ARP. Файлы не содержат реального трафика.
test('040–043 · учебные файлы PCAP',()=>{
 for(const [name,count,arp] of [['040',7,2],['041',6,4],['042-cold',4,2],['042-warm',2,0],['043',3,2]]){
  const b=read('dist/lab'+name+'.pcap')
  assert.equal(b.readUInt32LE(0),0xa1b2c3d4)
  assert.equal(b.readUInt32LE(20),1)
  let offset=24,n=0,a=0
  while(offset<b.length){
   const len=b.readUInt32LE(offset+8)
   assert.equal(len,b.readUInt32LE(offset+12))
   assert.ok(len>=60&&offset+16+len<=b.length)
   const kind=b.readUInt16BE(offset+16+12)
   assert.ok([0x0800,0x0806].includes(kind));if(kind===0x0806)a++
   offset+=16+len;n++
  }
  assert.equal(offset,b.length);assert.equal(n,count);assert.equal(a,arp)
 }
})

test('040–056 · уникальные сцены, результаты и озвучка',()=>{
 const seen=[]
 for(const id of ['040','041','042','043','044','045','046','047','048','049','050','051','052','053','054','055','056']){
  for(const path of ['workshop-'+id+'.png','victory-'+id+'.png','scene'+id+'.mp3']){
   const buf=read('dist/'+path);assert.ok(buf.length>1024,path)
   assert.ok(!seen.some(b=>b.equals(buf)),path);seen.push(buf)
   if(path.endsWith('.png')){assert.equal(buf.toString('ascii',1,4),'PNG');assert.equal(buf.readUInt32BE(16),buf.readUInt32BE(20))}
   else assert.ok(buf.toString('ascii',0,3)==='ID3'||(buf[0]===255&&(buf[1]&224)===224))
  }
 }
})

test('044–051 · проверка заголовков PCAP, TTL, MAC и ICMP ошибок',()=>{
 const frames=n=>{
  const b=read('dist/lab'+n+'.pcap');assert.equal(b.readUInt32LE(0),0xa1b2c3d4);let off=24,out=[]
  while(off<b.length){let len=b.readUInt32LE(off+8);out.push(b.subarray(off+16,off+16+len));off+=16+len}
  assert.equal(off,b.length);return out
 }
 const a=frames('044-in')[0], b=frames('044-out')[0]
 assert.equal(a[22],64);assert.equal(b[22],63);assert.equal(a.readUInt16BE(18),440);assert.equal(b.readUInt16BE(18),440)
 assert.deepEqual(a.subarray(26,34),b.subarray(26,34));assert.notDeepEqual(a.subarray(0,12),b.subarray(0,12));assert.deepEqual(a.subarray(34),b.subarray(34))
 const conflict=frames('047')
 assert.deepEqual(conflict.map(f=>f.readUInt16BE(20)),[1,2,2,1,2])
 assert.deepEqual(conflict[1].subarray(28,32),conflict[2].subarray(28,32))
 assert.notDeepEqual(conflict[1].subarray(22,28),conflict[2].subarray(22,28))
 const ports=frames('048');assert.deepEqual(ports.map(f=>[f.readUInt16BE(34),f.readUInt16BE(36)]),[[51001,443],[51002,443],[443,51001],[443,51002],[51001,443],[51002,443]])
 const hands=frames('049');assert.deepEqual(hands.map(f=>f[47]),[2,2,18,16,2])
 assert.deepEqual(hands[1],hands[4])
 const seq=frames('050');assert.deepEqual(seq[3],seq[4]);assert.equal(seq[3].readUInt32BE(38),101);assert.equal(seq[3].length-54,100);assert.equal(seq[6].readUInt32BE(38),201);assert.equal(seq[7].readUInt32BE(42),251)
 const udp=frames('051');assert.deepEqual(udp.map(f=>f.subarray(42,51).toString()),['sample=31','sample=33','sample=34'])
 for(const f of udp){assert.equal(f.readUInt16BE(36),5000);assert.equal(f.readUInt16BE(38),17)}
 const tr=frames('046');assert.deepEqual(tr.map(f=>f[34]),[8,11,8,11,8,11,8,8,8,8,0,8,0,8,0]);assert.deepEqual(tr.filter(f=>f[34]===8).map(f=>f[22]),[1,1,1,2,2,2,3,3,3]);for(const i of [1,3,5])assert.deepEqual(tr[i].subarray(42,70),tr[i-1].subarray(14,42))
 const p=frames('045');assert.deepEqual(p.map(f=>f[34]),[8,0,8,8,3]);assert.equal(p[4][35],0);assert.deepEqual(p[4].subarray(42,70),p[3].subarray(14,42))
})
