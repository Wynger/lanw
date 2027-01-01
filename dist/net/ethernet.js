// Модель Ethernet и диагностических передач. Использует ядро для состояния линий и событий; не является полным стеком RouterOS.
// Первая модель проверяет путь Ethernet. Маршрутизатор здесь конечный узел.
// Пересылка между его портами потребует отдельного модуля маршрутизации.
;(()=>{
 const {device,types,protocol,requireState}=LanCore
 function ports(count,speed=1000,fiber=false){
  const list=Array.from({length:count},(_,i)=>({name:'ether'+(i+1),medium:'RJ45',speed}))
  if(fiber)list.push({name:'sfp1',medium:'SFP',speed:1000})
  return list
 }
 device('router',{label:'Маршрутизатор',prefix:'R',ports:ports(5,1000,true)})
 device('switch',{label:'Коммутатор',prefix:'SW',ports:ports(8,1000,true),bridge:true})
 device('pc',{label:'Компьютер',prefix:'PC',ports:ports(1)})
 device('camera',{label:'Камера',prefix:'CAM',ports:ports(1,100)})
 // Детерминированный поиск одного кратчайшего пути, без моделирования STP и обучения MAC.
 // Поиск доступного пути между узлами с учётом состояния линий.
 function path(net,from,to,ip=false){
  net.node(from);net.node(to)
  requireState(from!==to,'Выбери разные узлы')
  const seen=new Set([from]),queue=[[from,[]]]
  for(const [id,steps] of queue){
   for(const p of net.node(id).ports){
    const {up,remote,l}=net.info(p.id)
    if(!up||seen.has(remote.node.id))continue
    if(ip&&((net.node(id).type==='router'&&p.id!==id+'p0')||
      (remote.node.type==='router'&&remote.p.id!==remote.node.id+'p0')))continue
    const next=steps.concat({id:l.id,out:p.id,in:remote.p.id})
    if(remote.node.id===to)return next
    seen.add(remote.node.id)
    if(types.get(remote.node.type).bridge)queue.push([remote.node.id,next])
   }
  }
  return []
 }
 protocol('ethernet',(net,{from,to,frames=6000,seconds=60})=>{
  requireState(Number.isSafeInteger(frames)&&frames>0&&frames<=1000000&&Number.isSafeInteger(seconds)&&seconds>0&&seconds<=3600,'Некорректная нагрузка')
  const steps=path(net,from,to)
  return forward(net,from,to,steps,frames,seconds,true)
 })
 // Передача по найденному пути и формирование событий/счётчиков.
 function forward(net,from,to,steps,frames,seconds,test,meta={}){
  net.state.time+=seconds
  let delivered=steps.length?frames:0
  for(const step of steps){
   const left=net.port(step.out).p,right=net.port(step.in).p
   // Для учебной линии с помехой отбрасываем каждый двухсотый кадр.
   const bad=net.line(step.id).health==='noise'?Math.floor(delivered/200):0
   left.tx+=delivered;right.fcs+=bad;right.rx+=delivered-bad
   net.emit('frames',{...step,count:delivered,bad,source:from,dest:to,...meta});delivered-=bad
  }
  const result={from,to,steps,frames,delivered,seconds}
  if(test)net.emit('test',result)
  return result
 }
 // Упрощённое эхо в одной учебной подсети. Проверяем путь туда и обратно.
 // Счётчики растут только на реально пройденных участках модели.
 // Один вызов шага отправляет один запрос. Состояние портов проверяем заново.
 // Зачёт и журнал получают общий результат только после последнего шага.
 // Серия диагностических передач для формирования результата измерения.
 function series(net,{from,to,count=4}){
  requireState(Number.isInteger(count)&&count>=1&&count<=10,'Допустимо от 1 до 10 запросов')
  requireState(+from.slice(1)<=254&&+to.slice(1)<=254,'Узел без учебного IP')
  let sent=0,replies=0
  return ()=>{
   requireState(sent<count,'Серия уже завершена')
   const steps=path(net,from,to,true)
   const delivered=forward(net,from,to,steps,1,1,false,{proto:"ICMP"}).delivered
   const ok=!!(delivered&&forward(net,to,from,path(net,to,from,true),1,0,false,{proto:"ICMP"}).delivered)
   sent++;if(ok)replies++
   const r={from,to,count,replies,steps,reason:!steps.length?'Нет пути между адресованными интерфейсами. Проверь порты и кабели.':''}
   if(sent===count)net.emit('ping',r)
   return {...r,sent,ok}
  }
 }
 // Учебный обмен только внутри модели. Обе стороны используют действующие линии.
 protocol('exchange',(net,{from,to,service})=>{
  requireState(['https','dns'].includes(service),'Неизвестная служба')
  const tcp=service==='https',proto=tcp?'TCP':'UDP',sport=49152+net.state.time%16000,dport=tcp?443:53
  const flow=from+'-'+to+'-'+sport+'-'+dport
  const send=(a,b,phase)=>{
   const srcPort=a===from?sport:dport,dstPort=a===from?dport:sport
   return forward(net,a,b,path(net,a,b,true),1,1,false,{client:from,server:to,flow,proto,sport,dport,srcPort,dstPort,phase}).delivered
  }
  return !!(send(from,to,tcp?'syn-sent':'запрос')&&send(to,from,tcp?'syn-received':'получен ответ')&&(!tcp||send(from,to,'established')))
 })
 protocol('ping-series',series)
 // Проверки заданий без терминала проходят те же шаги в виртуальном времени.
 protocol('ping',(net,args)=>{
  const next=series(net,args)
  let r
  do{r=next()}while(r.sent<r.count)
  return r
 })
})()
