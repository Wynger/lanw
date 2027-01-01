// Модель обучения MAC-адресов, VLAN и пересылки кадров для коммутаторов. Функция зарегистрирована в ядре как bridge-frame.
// Покадровая модель для чистых линий без STP. Работает на общей топологии.
// Ограничение обхода защищает интерфейс даже при замкнутом пути.
// По умолчанию порт в VLAN 1. В этой модели один порт принадлежит одной VLAN.
;(()=>{
 const {types,protocol,requireState}=LanCore
 protocol('bridge-frame',(net,{source,dest='all',age=300,vlan={},limit=48})=>{
  requireState(Number.isInteger(limit)&&limit>0&&limit<=256&&Number.isInteger(age)&&age>0,'Неверный предел симуляции')
  const start=net.node(source).ports[0].id
  if(dest!=='all')net.node(dest)
  // Динамическая таблица MAC-адресов; устаревшие и потерявшие линию записи удаляются.
  const table=net.state.fdb??={}
  const now=++net.state.time
  for(const [key,e] of Object.entries(table))if(now-e.at>=age||!net.state.links.some(l=>l.id===e.link))delete table[key]
  // Очередь выходов кадра; предел обхода предотвращает бесконечную симуляцию петли.
  const queue=[start],arrivals=[],changes=[],outputs={}
  let hops=0
  // Обрабатываем доступные выходы и фиксируем прибытия и изменения MAC-таблицы.
  while(queue.length&&hops<limit){
   const out=queue.shift(),edge=net.info(out)
   if(!edge.up)continue
   hops++
   const {node,p}=edge.remote
   edge.p.tx++;p.rx++
   net.emit('frames',{id:edge.l.id,out,in:p.id,source,dest,count:1,bad:0})
   if(!types.get(node.type).bridge){arrivals.push(node.id);continue}
   const group=vlan[p.id]??1,prefix=node.id+'/'+group+'/',key=prefix+source
   const old=table[key]
   if(old&&old.port!==p.id)changes.push({bridge:node.id,from:old.port,to:p.id})
   table[key]={port:p.id,at:now,link:edge.l.id}
   const target=table[prefix+dest]
   const known=target&&net.info(target.port).up
   const exits=node.ports.filter(q=>q.id!==p.id&&(vlan[q.id]??1)===group&&net.info(q.id).up&&(!known||q.id===target.port))
   ;(outputs[node.id]??=[]).push(...exits.map(q=>net.port(q.id).name))
   queue.push(...exits.map(q=>q.id))
  }
  return {outputs,arrivals,changes,truncated:queue.length>0}
 })
})()
