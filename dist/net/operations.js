// Операции сетевой панели и учебного терминала. Одни и те же команды работают с общим состоянием модели.
// Общие операции панели LANW и терминала. Адреса существуют только внутри
// стенда. У маршрутизатора адрес привязан к ether1, у коммутатора к мосту.
const LanOps=(()=>{
 const managed=n=>['router','switch'].includes(n.type)
 const address=n=>+n.id.slice(1)<=254?'192.0.2.'+n.id.slice(1):null
 const identity=n=>n.name+' · '+(address(n)?address(n)+'/24':'без адреса')
 const port=(net,n,name)=>{
  const p=n.ports.find(p=>net.port(p.id).name===name)
  if(!p)throw Error('Нет такого порта у '+n.name)
  return net.info(p.id)
 }
 // Применение сетевых параметров к выбранному учебному устройству.
 function configure(net,n,name,op){
  if(!managed(n))throw Error('Для этого узла доступен только просмотр портов.')
  const i=port(net,n,name)
  if(op==='reset-counters')net.resetCounters(i.p.id)
  else if(['enable','disable'].includes(op))net.setPort(i.p.id,op==='enable')
  else throw Error('Операция не поддерживается')
  return net.info(i.p.id)
 }
 // События получают имена в момент создания. Старым снимкам без подписей
 // восстанавливаем известные имена по истории соединений.
 // Подготовка диагностических записей и журнала событий.
 function events(net){
  const names=new Map(net.state.nodes.map(n=>[n.id,n.name])),links=new Map()
  const name=id=>names.get(id)||id
  const label=id=>{
   if(!id)return '?'
   const [node,i]=id.split('p')
   let suffix=''
   if(i!=null){
    try{suffix=' / '+net.port(id).name}catch{suffix=' / порт '+(+i+1)}
   }
   return name(node)+suffix
  }
  return net.state.events.map(e=>{
   for(const [id,title] of Object.entries(e.names||{}))names.set(id,title)
   if(e.kind==='connect')links.set(e.id,[e.a,e.b])
   const [a,b]=e.ends||links.get(e.id)||[e.a,e.b]
   let k='config',ids=[e.id],text=label(e.id)
   const pair=(x,y)=>label(x)+' ↔ '+label(y)
   switch(e.kind){
    case 'add':text+=' · добавлено устройство';break
    case 'remove':text+=' · устройство удалено';break
    case 'reset':text+=' · счётчики сброшены';break
    case 'admin':text+=e.on?' · порт включён':' · порт отключён';break
    case 'connect':case 'disconnect':case 'link':case 'cable':
     k='link';ids=[a,b]
     text=(a&&b?pair(a,b):e.id)+' · '+({connect:'кабель подключён',disconnect:'кабель снят',link:e.up?'Link up':'Link down',cable:({ok:'кабель заменён',noise:'помехи',broken:'обрыв'})[e.health]})[e.kind]
     break
    case 'frames':
     k=e.bad?'error':'frames';ids=[e.out,e.in]
     text=label(e.out)+' → '+label(e.in)+' · кадров '+e.count+(e.bad?' · FCS +'+e.bad:'');break
    case 'test':case 'ping':
     k='test';ids=[e.from,e.to,...(e.steps||[]).flatMap(t=>[t.out,t.in])]
     text=label(e.from)+' → '+label(e.to)+' · '+(e.kind==='ping'?'Ping · ответов '+e.replies+' / '+e.count:'Ethernet · доставлено '+e.delivered+' / '+e.frames);break
    default:text='Событие · '+e.kind
   }
   return {time:e.time,k,ids:ids.filter(Boolean).map(id=>id.split('p')[0]),text}
  })
 }
 const stamp=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(v=>String(v).padStart(2,'0')).join(':')
 function list(net,n){
  return ['PORT       LINK             Mbps   RX      TX      FCS',...n.ports.map(({id})=>{
   const i=net.info(id)
   return [i.name.padEnd(10),i.status.padEnd(16),String(i.rate).padEnd(6),String(i.p.rx).padEnd(7),String(i.p.tx).padEnd(7),i.p.fcs].join(' ')
  })].join('\n')
 }
 function commands(n){
  const pc=n.type==='pc'
  return ['help','clear',...(pc?['hostname','ipconfig','get-netadapter']:['/system identity print','/ip address print','/interface print stats','/interface ethernet monitor ether1 once','/interface disable ether1','/interface enable ether1','/interface reset-counters ether1','/log print']),'ping <узел>','test <узел>']
 }
 // Только явно перечисленные команды. Ввод не передаётся оболочке, DNS или сетевым API.
 // Разбор поддерживаемых команд и возврат ответа терминалу.
 function run(net,n,input,interactive=false){
  if(!managed(n)&&n.type!=='pc')throw Error('У этого устройства нет учебного терминала.')
  const cmd=input.trim().toLowerCase().replace(/^\//,'').replace(/\s+/g,' ')
  const pc=n.type==='pc'
  if(cmd==='help'||cmd==='?')return {text:commands(n).join('\n')}
  if(cmd==='clear'||cmd==='cls')return {clear:true}
  if(cmd===(pc?'hostname':'system identity print'))return {text:n.name}
  if(cmd===(pc?'ipconfig':'ip address print'))return {text:identity(n)+' · '+(n.type==='switch'?'bridge':'ether1')}
  if(pc?cmd==='get-netadapter':/^interface( ethernet)? print( stats)?$/.test(cmd))return {text:list(net,n)}
  if(!pc&&cmd==='log print')return {text:events(net).filter(e=>e.ids.includes(n.id)).slice(-20).map(e=>stamp(e.time)+' '+e.text).join('\n')||'Событий нет'}
  const monitor=cmd.match(/^interface ethernet monitor (\w+)( once)?$/)
  if(!pc&&monitor){
   const i=port(net,n,monitor[1])
   return {text:[i.name,i.status,i.rate+' Мбит/с',i.medium,'FCS '+i.p.fcs].join(' · '),port:i.p.id}
  }
  const action=cmd.match(/^interface(?: ethernet)? (enable|disable|reset-counters) (\w+)$/)
  if(!pc&&action){
   const i=configure(net,n,action[2],action[1])
   return {text:i.name+' · '+i.status+' · FCS '+i.p.fcs,port:i.p.id,changed:true}
  }
  const probe=cmd.match(/^(ping|test) ([a-zа-яё0-9.-]+)(?: count=([1-9]|10))?$/)
  if(probe){
   const dst=net.state.nodes.find(x=>x.name.toLowerCase()===probe[2]||address(x)===probe[2])
   if(!dst)throw Error('Узел отсутствует в этой схеме. Выбери имя или адрес из списка.')
   if(dst===n)throw Error('Выбери другой узел.')
   const args={from:n.id,to:dst.id}
   if(probe[1]==='test'){
    if(probe[3])throw Error('Тест всегда передаёт 6 000 кадров.')
    const result=net.send('ethernet',args)
    return {text:'Ethernet · доставлено '+result.delivered+' / 6000 · потери '+(6000-result.delivered),result}
   }
   const next=net.send('ping-series',{...args,count:Number(probe[3]||4)})
   const lines=['Ping '+dst.name+' ['+address(dst)+']']
   // В модели нет измерителя задержки. Выводим номер и фактический исход запроса.
   // Обработка следующего измерения диагностической серии.
   function step(){
    const r=next(),done=r.sent===r.count
    lines.push('seq='+r.sent+'  '+address(dst)+'  '+(r.ok?'Ответ получен':'Превышено время ожидания'))
    if(done)lines.push('Отправлено '+r.count+' · ответов '+r.replies+' / '+r.count+' · потери '+Math.round(100-100*r.replies/r.count)+'%'+(r.reason?'\n'+r.reason:''))
    return {text:lines.join('\n'),done}
   }
   if(interactive)return {step}
   let result
   do{result=step()}while(!result.done)
   return result
  }
  throw Error('Команда не поддерживается. Введи help для списка команд.')
 }
 // В песочнице одна сеть /24. Мосты не уменьшают TTL.
 function trace(net,n,dst){
  if(!dst||dst===n||!address(dst))throw Error('Выбери другой адресованный узел.')
  const probe=net.send('ping-series',{from:n.id,to:dst.id,count:3})
  const cells=[]
  return ()=>{
   const r=probe()
   cells.push(r.ok?'Echo Reply':'*')
   return {done:r.sent===3,text:'ICMP · '+address(n)+' → '+address(dst)+'\nTTL 1 · '+cells.join(' | ')+(r.sent===3?'\n'+(r.replies?'Цель ответила · '+r.replies+' из 3':'Нет ответа за три пробы. Проверь порты и линии.'):'')}
  }
 }
 return {trace,run,commands,events,configure,stamp,identity,address,managed}
})()
