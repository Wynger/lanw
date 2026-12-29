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
 function path(net,from,to){
  net.node(from);net.node(to)
  requireState(from!==to,'Выбери разные узлы')
  const seen=new Set([from]),queue=[[from,[]]]
  for(const [id,steps] of queue){
   for(const p of net.node(id).ports){
    const {up,remote,l}=net.info(p.id)
    if(!up||seen.has(remote.node.id))continue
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
  net.state.time+=seconds
  let delivered=steps.length?frames:0
  for(const step of steps){
   const left=net.port(step.out).p,right=net.port(step.in).p
   // Для учебной линии с помехой отбрасываем каждый двухсотый кадр.
   const bad=net.line(step.id).health==='noise'?Math.floor(delivered/200):0
   left.tx+=delivered;right.fcs+=bad;right.rx+=delivered-bad
   net.emit('frames',{...step,count:delivered,bad});delivered-=bad
  }
  const result={from,to,steps,frames,delivered,seconds}
  net.emit('test',result)
  return result
 })
})()
