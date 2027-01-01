// Автоматические проверки модели Ethernet, редактора, меню, терминала и IPv4. Используются изолированные учебные сети и хранилища.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

// Подключаем ровно те модули, которые открывает пользователь.
const files=['core','ethernet','forwarding','scenarios','session','diagram','operations','menu','ipv4','panels','cables','editor']
const source=files.map(f=>readFileSync('dist/net/'+f+'.js','utf8')).join('\n;')
const api=runInNewContext(source+'\n;({LanCore,LanScenarios,LanSession,LanDiagram})')
const {LanCore:C,LanScenarios:S,LanSession:L,LanDiagram:D}=api
const send=net=>net.send('ethernet',{from:'n4',to:'n3'})
test('Маршрут, светодиоды, выключение порта и события',()=>{
 const net=S.build(),events=[]
 const stop=net.subscribe(e=>events.push(e))
 assert.equal(net.info('n2p2').rate,100)
 assert.equal(net.info('n2p1').rate,1000)
 assert.equal(send(net).delivered,6000)
 assert.equal(events.filter(e=>e.kind==='frames').length,2)
 net.setPort('n2p2',false)
 assert.equal(net.info('n4p0').status,'Сосед выключен')
 assert.equal(send(net).delivered,0)
 assert.equal(net.port('n4p0').p.tx,6000)
 net.setPort('n2p2',true)
 assert.equal(send(net).delivered,6000)
 assert.deepEqual(events.filter(e=>e.kind==='link').map(e=>e.up),[false,true])
 stop()
})
test('Помехи на активной линии, замена без сброса FCS, обрыв',()=>{
 const net=S.build(),l=net.cable('n4p0')
 net.setCable(l.id,'noise')
 assert(net.info('n4p0').up)
 assert.equal(send(net).delivered,5970)
 assert.equal(net.port('n2p2').p.fcs,30)
 assert.equal(net.port('n3p0').p.rx,5970)
 net.setCable(l.id,'ok')
 assert.equal(send(net).delivered,6000)
 assert.equal(net.port('n2p2').p.fcs,30)
 net.setCable(l.id,'broken')
 assert.equal(net.info('n4p0').status,'Обрыв')
 assert.equal(send(net).delivered,0)
})
test('Порты, несовместимость, перенос конца кабеля и удаление узла',()=>{
 const net=S.build(),l=net.cable('n4p0'),before=JSON.stringify(net.state)
 assert.throws(()=>net.connect('n4p0','n2p1',l.id),/занят/)
 assert.throws(()=>net.connect('n4p0','n2p8',l.id),/Несовместимые/)
 assert.throws(()=>net.connect('n2p4','n2p5'),/разных/)
 assert.equal(JSON.stringify(net.state),before)
 assert.equal(net.connect('n4p0','n2p4',l.id),l.id)
 assert.equal(net.info('n2p2').status,'Свободен')
 assert.equal(net.info('n2p4').remote.node.id,'n4')
 net.remove('n2')
 assert.equal(net.state.links.length,0)
 assert.equal(send(net).delivered,0)
})
test('Отдельное хранение координат, восстановление и миграция снимка',()=>{
 const db=new Map(),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
 const s=L.create(),net=new C.Network(s.state)
 const before=JSON.stringify(net.state.events)
 net.move('n4',712,81)
 assert.equal(JSON.stringify(net.state.events),before)
 s.view.zoom=.8
 L.save(storage,s,net)
 const restored=L.restore(storage)
 assert.equal(restored.view.zoom,.8)
 assert.equal(restored.state.layout.n4.x,712)
 assert.equal(restored.initial.layout.n4.x,600)
 assert.equal(send(new C.Network(restored.state)).delivered,6000)
 const old=JSON.stringify({version:1,state:net.snapshot()})
 db.set(L.key,old)
 assert.equal(L.restore(storage).version,2)
 assert.equal(db.get(L.key+'.backup.v1'),old)
})
test('Расширение реестров, второй сценарий и отсутствие транзита через маршрутизатор',()=>{
 C.device('sensor',{label:'Датчик',prefix:'T',ports:[{name:'lan',medium:'RJ45',speed:100}]})
 const net=S.build({devices:[['sensor',0,0],['router',200,0],['pc',400,0]],links:[[0,0,1,0],[1,1,2,0]]})
 C.protocol('links',model=>model.state.links.length)
 assert.equal(net.send('links'),2)
 assert.equal(net.send('ethernet',{from:'n1',to:'n3'}).delivered,0)
 assert.throws(()=>net.send('unknown'),/не поддерживается/)
})
test('Схема для узкого и широкого экрана, подсветка передачи',()=>{
 const net=S.build(),s=L.create()
 for(const width of [292,360,409,1040]){
  s.view=D.fit(net,width,365)
  const {x,y,zoom}=s.view
  for(const p of Object.values(net.state.layout)){
   assert(x+(p.x-56)*zoom>=0&&x+(p.x+56)*zoom<=width)
   assert(y+(p.y-42)*zoom>=0&&y+(p.y+42)*zoom<=365)
  }
  const svg=D.paint(net,s)
  assert.equal(svg.match(/class="net-led"/g).length,6)
  assert(!svg.includes('net-flow'))
  const active=D.paint(net,s,[{id:'l7',out:'n4p0'}])
  assert.equal(active.match(/net-pulse/g).length,2)
  assert(!/NaN|undefined/.test(active))
 }
})
test('Редактор на ширине 360 и 409 px и на ПК. Перенос, отмена, кабели и восстановление',()=>{
 for(const width of [360,409,1200]){
  const fields={},db=new Map(),packets=[]
  const storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
  function element(id){
   return fields[id]??={classList:{contains:()=>false},clientWidth:width,clientHeight:410,
    focus(){},pause(){},setPointerCapture(){},scrollIntoView(){},querySelector:element,querySelectorAll:()=>[]}
  }
  const box={view:{},document:{},window:{scrollTo(){}},location:{protocol:'file:'},renderMenu(){},Template:{leave(){}},$:element,
   ResizeObserver:class{observe(){}disconnect(){}},localStorage:storage,setTimeout(fn,ms){if(ms===1000)packets.push(fn)},clearTimeout(){},confirm:()=>true}
  const ui=runInNewContext(source+'\n;Topology',box)
  ui.open()
  const root=fields.network,field=fields['#net-field']
  const click=act=>root.onclick({target:{closest:()=>({dataset:{act}})}})
  const state=()=>JSON.parse(storage.getItem(L.key))
  const drag=(id,x,y)=>{
   const e={target:{closest:v=>v==='[data-node]'&&id?{dataset:{node:id}}:null},pointerId:1,button:0,clientX:0,clientY:0}
   field.onpointerdown(e)
   field.onpointermove({...e,clientX:x,clientY:y});field.onpointerup(e)
  }
  const pane=fields['#net-pane']
  const enter=value=>{
   element('#net-input').value=value
   root.onsubmit({target:{id:'net-form'},preventDefault(){}})
  }
  click('tab:manage');click('port:n2p2');click('disable')
  assert.match(pane.innerHTML,/Выключен/)
  click('tab:map');assert.match(fields['#net-panel'].innerHTML,/Выключен/)
  click('tab:logs');assert.match(pane.innerHTML,/Link down/)
  root.onchange({target:{id:'net-kind',value:'link'}})
  const ping=()=>{
   enter('ping CAM-03')
   for(let i=0;i<3;i++)packets.shift()()
   return element('#net-output').textContent
  }
  click('tab:cli');assert.match(ping(),/0 \/ 4/)
  enter('/interface enable ether3')
  assert.match(ping(),/4 \/ 4/)
  enter('<script>');assert.doesNotMatch(pane.innerHTML,/<script>/)
  click('tab:logs');assert.match(pane.innerHTML,/Link up/);assert.doesNotMatch(pane.innerHTML,/ответов/)
  click('tab:manage');assert.equal(state().port,'n2p2')
  click('tab:map')
  const before=state()
  drag('n4',-57,26)
  assert.notDeepEqual(state().state.layout,before.state.layout)
  assert.deepEqual(state().state.events,before.state.events)
  click('undo')
  assert.deepEqual(state().state.layout,before.state.layout)
  drag(null,20,25);click('in')
  const after=state()
  ui.open()
  assert.deepEqual(state().view,after.view)
  click('send');assert.equal(state().last.delivered,6000)
  click('port:n4p0');click('health:noise');click('send')
  assert.equal(state().last.delivered,5970)
  click('health:ok');click('rewire');drag('n2',0,0)
  click('port:n2p1');assert.match(fields['#net-message'].innerHTML,/занят/)
  click('port:n2p5');assert.equal(state().state.links.at(-1).b,'n2p5')
  click('toggle');click('send');assert.equal(state().last.delivered,0)
  click('add:camera');assert.equal(state().state.nodes.length,5)
  click('remove');assert.equal(state().state.nodes.length,4)
  ui.stop()
 }
})

test('Панель, журнал, терминал и эхо работают с одной сетью',()=>{
 const ops=runInNewContext(source+'\n;LanOps'),net=S.build(),sw=net.node('n2'),pc=net.node('n3'),r=net.node('n1')
 const run=(n,c)=>ops.run(net,n,c).text
 assert.match(run(pc,'ping 192.0.2.4'),/4 \/ 4/)
 assert.equal(net.port('n2p2').p.rx,4)
 assert.equal(net.port('n2p2').p.tx,4)
 ops.configure(net,r,'ether1','disable')
 assert.match(run(pc,'ping R-01'),/0 \/ 4/)
 assert.match(run(r,'/log print'),/Link down/)
 run(r,'/interface enable ether1')
 assert.match(run(pc,'ping R-01 count=2'),/2 \/ 2/)
 net.setCable('l7','noise')
 assert.match(run(pc,'ping CAM-03'),/4 \/ 4/)
 assert.match(run(sw,'test CAM-03'),/5970/)
 assert.equal(net.port('n4p0').p.fcs,30)
 assert(ops.events(net).some(e=>e.k==='error'&&e.ids.includes(sw.id)))
 net.send('ethernet',{from:'n4',to:'n3'})
 assert.match(run(sw,'/interface ethernet monitor ether3 once'),/FCS 30/)
 run(sw,'/interface reset-counters ether3')
 assert.equal(net.port('n2p2').p.fcs,0)
 const snapshot=net.snapshot()
 for(const c of ['ping example.org','ping 8.8.8.8','/interface disable ether55','test CAM-03 count=4','/system reboot'])assert.throws(()=>run(sw,c))
 assert.throws(()=>run(pc,'/interface disable ether1'))
 assert.deepEqual(net.snapshot(),snapshot)
 net.remove('n4')
 assert(ops.events(net).some(e=>/CAM-03.*кабель снят/.test(e.text)))
})

test('Два свободных штекера, выбор порта, отмена и перенос подключённого конца',()=>{
 for(const width of [360,409,1200]){
  const fields={},db=new Map()
  function element(id){
   return fields[id]??={classList:{contains:()=>false},clientWidth:width,clientHeight:410,
    offsetLeft:0,offsetTop:40,offsetWidth:254,offsetHeight:290,style:{},
    getBoundingClientRect:()=>({left:35,top:100}),focus(){},pause(){},setPointerCapture(){},querySelector:element,querySelectorAll:()=>[]}
  }
  const storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
  const ui=runInNewContext(source+'\n;Topology',{view:{},document:{},window:{scrollTo(){}},location:{protocol:'file:'},renderMenu(){},Template:{leave(){}},$:element,
   ResizeObserver:class{observe(){}disconnect(){}},localStorage:storage,setTimeout(){},clearTimeout(){}})
  ui.open()
  const root=fields.network,field=fields['#net-field']
  const click=act=>root.onclick({target:{closest:()=>({dataset:{act}})}})
  const state=()=>JSON.parse(storage.getItem(L.key))
  function drop(key,id){
   const {view,state:{layout}}=state(),p=layout[id]
   const e={button:0,pointerId:6,target:{closest:k=>k==='[data-plug]'?{dataset:{plug:key}}:null},clientX:60,clientY:120}
   field.onpointerdown(e)
   const end={...e,clientX:35+view.x+view.zoom*p.x,clientY:100+view.y+view.zoom*p.y}
   field.onpointermove(end)
   assert.match(field.innerHTML,/net-node snap/)
   field.onpointerup(end)
   const picker=fields['#net-picker']
   assert.equal(picker.hidden,false)
   assert.match(picker.style.left,/^\d+(\.\d+)?px$/)
   return picker.innerHTML
  }
  click('in');click('lead')
  assert.match(field.innerHTML,/data-plug="1"/)
  const before=state().state
  assert.match(drop('1','n1'),/Занят/)
  click('plug:n1p1')
  assert.deepEqual(state().state,before)
  ui.open()
  assert.equal(state().lead[1].port,'n1p1')
  assert.match(drop('0','n1'),/Тот же узел/)
  root.onkeydown({key:'Escape',target:field})
  assert.match(drop('0','n2'),/Нужен RJ45/)
  click('plug:n2p3')
  const line=state().state.links.at(-1)
  assert.deepEqual([line.a,line.b],['n2p3','n1p1'])
  assert.equal(state().lead,null)
  drop('n2p3','n2');click('cancel')
  assert.deepEqual(state().state.links.at(-1),line)
  drop('n2p3','n2');click('plug:n2p4')
  assert.deepEqual(state().state.links.at(-1),{...line,a:'n2p4'})
  drop('n2p2','n1');click('plug:n1p2')
  click('send');assert.equal(state().last.delivered,0)
  drop('n1p2','n2');click('plug:n2p2')
  click('send');assert.equal(state().last.delivered,6000)
  ui.stop()
 }
})

test('LANW · карта курса, поиск и разделение действующих и будущих пунктов',()=>{
 const m=runInNewContext(source+'\n;LanMenu')
 const paths=[]
 function visit(path){
  for(const p of m.children(path)){
   assert(!paths.includes(p),p)
   paths.push(p)
   if(m.search(p).some(x=>x.startsWith(p+' / ')))visit(p)
  }
 }
 visit('')
 for(const p of Object.keys(m.actions))assert(paths.includes(p),p)
 for(const p of ['IP / Firewall / NAT','IPv6 / ND','Routing / OSPF / Neighbors','Bridge / VLANs','WiFi / CAPsMAN','Tools / Packet Sniffer','System / Users / Groups','Queues / Queue Tree','WireGuard / Peers'])assert(paths.includes(p),p)
 assert.equal(m.search('ip addr')[0],'IP / Addresses')
 assert.equal(m.search('system → identity')[0],'System / Identity')
 assert.equal(m.search('несуществующий').length,0)
 assert.match(m.render('ip'),/data-branch="IP" aria-expanded="false"/)
 assert.doesNotMatch(m.render('ip'),/data-act="page:ip"/)
})
test('LANW · касание, подменю, возврат, фильтрация, Escape и снятие обработчиков',()=>{
 const events=new Map(),document={addEventListener:(k,f)=>events.set(k,f),removeEventListener:(k,f)=>{if(events.get(k)===f)events.delete(k)}}
 const m=runInNewContext(source+'\n;LanMenu',{document})
 for(const mobile of [false,true]){
  let expanded=false,focus
  const el=dataset=>({dataset,style:{},focus(){focus=this},closest(){return this},setAttribute(k,v){this[k]=v},getBoundingClientRect:()=>({top:10})})
  const ip=el({branch:'IP'}),fw=el({branch:'IP / Firewall'}),input=el({}),toggle=el({}),fly=el({}),list=el({})
  toggle.getClientRects=()=>mobile?[{}]:[]
  const rail={...el({}),clientHeight:360,classList:{contains:()=>expanded,toggle:(k,v)=>{expanded=v}},contains:()=>false,
   querySelector:k=>({'.lan-items':list,input,'#lan-fly':fly,'.lan-toggle':toggle})[k]}
  list.innerHTML=m.render('ports');list.contains=b=>b===ip
  fly.offsetHeight=300
  fly.querySelector=()=>({...el({}),parentElement:{classList:{contains:()=>false}}})
  const dispose=m.mount({querySelector:()=>rail},'ports')
  const click=target=>rail.onclick({target})
  const key=(key,target)=>rail.onkeydown({key,target,preventDefault(){},stopPropagation(){}})
  if(mobile){click(toggle);assert(expanded)}
  click(ip);assert.equal(ip['aria-expanded'],'true')
  assert.match(fly.innerHTML,/data-act="page:ip"/)
  assert.equal(list.inert,mobile)
  click(fw);assert.match(fly.innerHTML,/disabled[^>]*>\s*<span>NAT<small>Урок 128<\/small><\/span>/)
  key('ArrowLeft',fw);assert.match(fly.innerHTML,/data-act="page:ip"/)
  key('Escape',fw);assert(fly.hidden);assert.equal(focus,ip)
  input.value='NPS';input.oninput()
  assert.match(list.innerHTML,/disabled[^>]*>[^]*Windows NPS[^]*Урок 242[^]*lan-clock/)
  assert.doesNotMatch(list.innerHTML,/data-act=/)
  input.value='identity';input.oninput();assert.match(list.innerHTML,/data-act="page:identity"/)
  key('Escape',input);assert.equal(input.value,'')
  click(ip);events.get('pointerdown')({target:{}});assert(fly.hidden);assert(!expanded)
  dispose();assert.equal(events.size,0)
 }
})

test('Ping · изменение состояния между запросами и один итог в журнале',()=>{
 const ops=runInNewContext(source+'\n;LanOps'),net=S.build(),sw=net.node('n2')
 const {step}=ops.run(net,sw,'ping CAM-03',true)
 const before=net.state.time
 assert.match(step().text,/seq=1 .*Ответ получен/)
 net.setPort('n2p2',false)
 assert.match(step().text,/seq=2 .*Превышено/)
 assert.match(step().text,/seq=3 .*Превышено/)
 assert.equal(net.state.events.some(e=>e.kind==='ping'),false)
 net.setPort('n2p2',true)
 const final=step()
 assert.equal(final.done,true)
 assert.match(final.text,/seq=4 .*Ответ получен/)
 assert.match(final.text,/ответов 2 \/ 4 · потери 50%/)
 assert.equal(net.state.time-before,4)
 assert.equal(net.state.events.filter(e=>e.kind==='ping').length,1)
 assert.equal(ops.run(net,sw,'ping CAM-03 count=2').text.match(/seq=/g).length,2)
})

test('Свободная лаборатория · данные платы, мост, соединения и захват',()=>{
 const {LanMenu:m,LanScenarios:sc,LanPanels:p}=runInNewContext(source+'\n;({LanMenu,LanScenarios,LanPanels})',{$:()=>null})
 const net=sc.build(),sw=net.node('n2'),router=net.node('n1')
 const v={...p.create(),tab:'manage'}
 const win=(page,n=sw)=>{v.page=page;return p.render(net,n,{port:null},v)}
 for(const path of ['System / Resources','System / RouterBOARD','Bridge / Hosts','Bridge / Ports','Bridge / Bridge','IP / Firewall / Connections','Tools / Packet Sniffer','Interfaces / Ethernet']){
   assert.ok(m.actions[path]);assert.equal(m.pending(path),undefined)
 }
 assert.equal(m.actions['Tools / Traceroute'],'page:trace')
 assert.match(win('trace'),/Запустить трассировку/)
 assert.match(win('resources'),/Board Name/)
 assert.match(win('board',router),/Current Firmware/)
 assert.match(win('ethernet'),/Предел порта/)
 assert.match(win('ethernet'),/MAC Address.*02:00:00:00:00:02/)
 assert.match(p.render(net,sw,{port:'n2p1'},v),/02:01:00:00:00:02/)
 assert.match(win('ip'),/Address.*Network.*192\.0\.2\.2\/24.*192\.0\.2\.0.*bridge/)
 assert.match(win('ip',router),/192\.0\.2\.1\/24.*ether1/)
 assert.match(win('members'),/CAM-03/)
 assert.match(win('hosts'),/Нет записей/)
 send(net)
 assert.match(win('hosts'),/02:00:00:00:00:04/)
 assert.ok(net.send('exchange',{from:'n2',to:'n3',service:'https'}))
 assert.match(win('connections'),/established/)
 assert.match(win('sniff'),/192.0.2.3:443/)
 assert.ok(net.send('exchange',{from:'n1',to:'n3',service:'dns'}))
 assert.match(win('sniff'),/192.0.2.3:53/)
 assert.doesNotMatch(win('connections'),/192.0.2.3:53/)
 assert.match(win('connections',router),/192.0.2.3:53/)
 net.setPort('n2p1',false)
 assert.ok(!net.send('exchange',{from:'n2',to:'n3',service:'https'}))
 net.state.time+=310
 assert.match(win('hosts'),/Нет записей/)
 assert.doesNotMatch(win('connections'),/established/)
})

test('FDB · обучение, ответ, фильтрация входа, граница VLAN и старение',()=>{
 const net=S.build({devices:[['switch',0,0],...Array.from({length:4},(_,i)=>['pc',100,i*100])],links:[0,1,2,3].map(i=>[0,i,i+1,0])})
 const frame=(source,dest)=>net.send('bridge-frame',{source,dest,age:60,vlan:{n1p3:2}})
 assert.equal(frame('n2','n3').outputs.n1.join(','),'ether2,ether3')
 assert.equal(frame('n3','n2').outputs.n1.join(','),'ether1')
 assert.equal(frame('n2','n2').outputs.n1.length,0)
 net.state.time+=65
 assert.equal(frame('n2','n3').outputs.n1.join(','),'ether2,ether3')
 assert.equal(frame('n5','all').arrivals.length,0)
})
test('Защита модели · ограниченная петля, разрыв и повторный замер',()=>{
 const net=S.build({devices:[['switch',0,0],['switch',200,0],['pc',0,100],['pc',200,100]],links:[[0,0,1,0],[0,1,1,1],[0,2,2,0],[1,2,3,0]]})
 const probe=()=>net.send('bridge-frame',{source:'n3',limit:24})
 const r=probe()
 assert.ok(r.truncated&&r.changes.length>0&&r.arrivals.filter(v=>v==='n4').length>1)
 net.disconnect(net.cable('n1p1').id)
 assert.equal(probe().arrivals.join(','),'n4')
 assert.equal(probe().changes.length,0)
})

test('IPv4 · границы, маски, /31 на линии и /32, некорректный ввод',()=>{
 const calc=runInNewContext(readFileSync('dist/net/ipv4.js','utf8')+'\n;LanIPv4')
 for(const [p,mask,net,bcast,first,last,count] of [
  [0,'0.0.0.0','0.0.0.0','255.255.255.255','0.0.0.1','255.255.255.254',4294967294],
  [24,'255.255.255.0','192.168.10.0','192.168.10.255','192.168.10.1','192.168.10.254',254],
  [26,'255.255.255.192','192.168.10.64','192.168.10.127','192.168.10.65','192.168.10.126',62],
  [27,'255.255.255.224','192.168.10.64','192.168.10.95','192.168.10.65','192.168.10.94',30],
  [31,'255.255.255.254','192.168.10.76',null,'192.168.10.76','192.168.10.77',2],
  [32,'255.255.255.255','192.168.10.77',null,'192.168.10.77','192.168.10.77',1]
 ]){
  const r=calc.subnet('192.168.10.77',p)
  assert.deepEqual([r.mask,r.network,r.broadcast,r.first,r.last,r.count],[mask,net,bcast,first,last,count])
 }
 for(let p=0;p<=32;p++){
  const r=calc.subnet('172.16.45.12',p)
  assert.equal(r.maskBits,'1'.repeat(p)+'0'.repeat(32-p))
  assert.equal(r.networkBits,r.bits.slice(0,p)+'0'.repeat(32-p))
 }
 for(const s of ['1.2.3','1..3.4','12.3.4.256','1.2.-1.4','1.2.03.4','<img>'])assert.equal(calc.subnet(s,24),null)
 for(const p of [-1,33,1.5,NaN])assert.equal(calc.subnet('1.2.3.4',p),null)
})
test('IPv4 · следующий узел, специальные диапазоны и размещение VLSM',()=>{
 const calc=runInNewContext(readFileSync('dist/net/ipv4.js','utf8')+'\n;LanIPv4')
 assert.equal(calc.nextHop('192.168.10.20',24,'192.168.10.77','192.168.10.65').hop,'192.168.10.77')
 assert.equal(calc.nextHop('192.168.10.77',26,'192.168.10.20','192.168.10.65').hop,'192.168.10.65')
 assert.equal(calc.nextHop('192.168.10.77',26,'192.168.10.20','192.168.10.1').kind,'none')
 assert.equal(calc.nextHop('192.168.10.77',26,'192.168.10.20','192.168.10.127').kind,'none')
 assert.equal(calc.classify('172.31.255.255'),'Частный RFC1918')
 assert.match(calc.classify('172.32.0.0'),/Вне/)
 assert.match(calc.classify('100.127.255.255'),/RFC6598/)
 assert.match(calc.classify('100.128.0.0'),/Вне/)
 assert.match(calc.classify('192.0.2.1'),/Документационный/)
 const x=calc.allocate('192.168.40.0',24,[20,100,50])
 assert.equal(x.rows.map(r=>r.network+'/'+r.prefix).join(','),'192.168.40.0/25,192.168.40.128/26,192.168.40.192/27')
 assert.equal(x.remaining,32)
 assert.equal(calc.allocate('192.168.40.0',25,[100,50,20]),null)
 assert.equal(calc.allocate('192.168.40.1',24,[10]),null)
})

test('IP-калькулятор в Лаборатории и в блоке IPv4 использует одни и те же формы',()=>{
 const panel={open:false},view={querySelector:()=>panel}
 const noop=()=>{}
 const practice=runInNewContext(source+'\n;'+readFileSync('dist/net/practice.js','utf8')+'\n;'+readFileSync('dist/net/shifts.js','utf8')+'\n;Practice',{
  blocks:Array.from({length:5},()=>[['Блок']]),lessons:[],view,Study:{esc:String},Template:{leave:noop},
  Topology:{stop:noop},renderMenu:noop,window:{scrollTo:noop},location:{protocol:'file:'}
 })
 assert.match(practice.catalog(),/Topology\.open\(\).*Practice\.calculator\(\).*Practice\.shift\(\)/s)
 practice.calculator()
 assert.equal(panel.open,true)
 assert.match(view.innerHTML,/go\(2\)/)
 const forms=runInNewContext(source+'\n;LanIPv4.panel()+LanIPv4.freePanels()')
 assert.ok(view.innerHTML.includes(forms))
 assert.ok(practice.catalog(4).includes(forms))
 assert.ok(!practice.catalog(3).includes(forms))
})

test('Десятичные октеты совпадают с битами адреса, маски и сети при любом префиксе',()=>{
 const ip=runInNewContext(source+'\n;LanIPv4')
 for(let prefix=0;prefix<=32;prefix++){
  const s=ip.subnet('192.168.10.77',prefix),html=ip.explain(s)
  assert.ok(html.includes('Адрес сети · '+s.network))
  const pairs=[...html.matchAll(/class="ip-decimal">(\d+)<\/span><span class="ip-binary"><b>([01]*)<\/b><i>([01]*)<\/i>/g)]
  assert.deepEqual(pairs.map(m=>m[1]),[s.address,s.mask,s.network].join('.').split('.'))
  pairs.forEach(([,decimal,net,host],i)=>{
   assert.equal(net.length,Math.min(8,Math.max(0,prefix-8*(i%4))))
   assert.equal(net+host,Number(decimal).toString(2).padStart(8,'0'))
  })
 }
})

test('IPv4 · аудит плана, границы, вместимость, точная агрегация',()=>{
 const ip=runInNewContext(readFileSync('dist/net/ipv4.js','utf8')+'\n;LanIPv4')
 const row=(name,address,prefix,need)=>({name,address,prefix,need})
 const good=[row('A','192.168.46.0',25,96),row('B','192.168.46.128',26,51),row('C','192.168.46.192',28,13),row('D','192.168.46.208',28,13),row('E','192.168.46.224',29,6)]
 const p=ip.auditPlan('192.168.46.0',24,good)
 assert.equal(p.ok,true);assert.equal(p.free,24);assert.equal(ip.exactSummary(p.ranges.slice(2,4)).network,'192.168.46.192')
 assert.equal(ip.exactSummary(p.ranges.slice(2,4)).prefix,27)
 assert.equal(ip.exactSummary([p.ranges[1],p.ranges[3]]),null)
 assert.equal(ip.auditPlan('192.168.46.0',24,[...good,row('F','192.168.46.208',28,3)]).ok,false)
 assert.equal(ip.auditPlan('192.168.46.0',24,[row('X','192.168.46.193',28,3)]).ok,false)
 assert.equal(ip.auditPlan('192.168.46.0',24,[row('X','192.168.46.192',28,15)]).ok,false)
 assert.equal(ip.auditPlan('192.168.46.0',24,[row('X','192.168.47.0',28,3)]).ok,false)
})
test('046 · Traceroute в подсети песочницы учитывает состояние порта',()=>{
 const ops=runInNewContext(source+'\n;LanOps'),net=S.build(),sw=net.node('n2'),cam=net.state.nodes.find(n=>n.name==='CAM-03')
 const step=ops.trace(net,sw,cam)
 assert.match(step().text,/TTL 1 · Echo Reply/)
 net.setPort('n2p2',false)
 assert.match(step().text,/Echo Reply \| \*/)
 assert.match(step().text,/1 из 3/)
 const again=ops.trace(net,sw,cam)
 again();again();assert.match(again().text,/Нет ответа/)
})
