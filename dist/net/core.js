// Ядро общей сетевой модели: устройства, порты, кабели, события и снимки. UI не должен менять внутреннее состояние в обход публичных операций.
// Ядро не зависит от DOM. Идентификаторы портов сохраняются при переносе
// узла и при переподключении кабеля. Координаты хранятся отдельно в layout.
const LanCore=(()=>{
 const types=new Map(), protocols=new Map()
 const copy=x=>JSON.parse(JSON.stringify(x))
 const requireState=(ok,why)=>{if(!ok)throw Error(why)}
 // Регистрация типа устройства и описания портов.
 function device(type,spec){
  requireState(!types.has(type)&&spec.ports.length,'Неизвестный или повторный тип')
  types.set(type,spec)
 }
 function protocol(name,fn){
  requireState(!protocols.has(name),'Протокол уже зарегистрирован')
  protocols.set(name,fn)
 }
 // Модель отдельного экземпляра сети; снимки копируются и валидируются при импорте.
 class Network{
  constructor(state){
   this.listeners=new Set()
   this.state=state?copy(state):{version:1,next:1,time:0,nodes:[],links:[],events:[],layout:{}}
   const s=this.state
   requireState(s.version===1&&Number.isSafeInteger(s.next)&&s.next>0&&Number.isSafeInteger(s.time)&&Array.isArray(s.events),'Неизвестный формат сети')
   const used=new Set()
   for(const node of s.nodes){
    const spec=types.get(node.type),pos=s.layout[node.id]
    requireState(spec&&/^n[1-9]\d*$/.test(node.id)&&!used.has(node.id)&&+node.id.slice(1)<s.next&&typeof node.name==='string'&&Number.isFinite(pos?.x)&&Number.isFinite(pos?.y),'Повреждён узел')
    used.add(node.id)
    requireState(node.ports.length===spec.ports.length&&node.ports.every((p,i)=>p.id===node.id+'p'+i&&typeof p.on==='boolean'&&['rx','tx','fcs'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)),'Повреждён порт')
   }
   for(const l of s.links){
    requireState(/^l[1-9]\d*$/.test(l.id)&&!used.has(l.id)&&+l.id.slice(1)<s.next&&['ok','broken','noise'].includes(l.health),'Повреждена линия')
    used.add(l.id);this.check(l.a,l.b,l.id)
   }
  }
  snapshot(){return copy(this.state)}
  subscribe(fn){this.listeners.add(fn);return ()=>this.listeners.delete(fn)}
  // Рассылка событий диагностики и журнал; события содержат идентификаторы устройств и линий.
  emit(kind,data){
   const e={time:this.state.time,kind,...data}
   // Сохраняем участников события, даже если позже у линии сменятся концы.
   const line=this.state.links.find(l=>l.id===e.id)
   if(line)e.ends=[line.a,line.b]
   const ids=[e.id,e.a,e.b,e.from,e.to,e.in,e.out,...(e.ends||[])].filter(Boolean).map(id=>id.split('p')[0])
   e.names=Object.fromEntries(this.state.nodes.filter(n=>ids.includes(n.id)).map(n=>[n.id,n.name]))
   if(e.kind==='remove')e.names[e.id]=data.name
   this.state.events.push(e)
   if(this.state.events.length>200)this.state.events.shift()
   for(const fn of this.listeners)fn(copy(e))
  }
  node(id){const n=this.state.nodes.find(x=>x.id===id);requireState(n,'Выбери устройство');return n}
  port(id){
   const node=this.node(id.split('p')[0]),i=node.ports.findIndex(p=>p.id===id)
   requireState(i>=0,'Порт не найден')
   return {node,p:node.ports[i],...types.get(node.type).ports[i]}
  }
  // Создаёт устройство с новыми идентификаторами и положением на схеме.
  add(type,x,y,name){
   const spec=types.get(type),s=this.state
   requireState(spec&&Number.isFinite(x)&&Number.isFinite(y),'Неверные параметры устройства')
   const id='n'+s.next++
   const node={id,type,name:name||spec.prefix+'-'+id.slice(1).padStart(2,'0'),ports:spec.ports.map((_,i)=>({id:id+'p'+i,on:true,rx:0,tx:0,fcs:0}))}
   s.nodes.push(node);this.move(id,x,y);this.emit('add',{id,type});return id
  }
  move(id,x,y){
   this.node(id);requireState(Number.isFinite(x)&&Number.isFinite(y),'Ошибка координат')
   this.state.layout[id]={x,y}
  }
  remove(id){
   const node=this.node(id)
   for(const p of node.ports){const l=this.cable(p.id);if(l)this.disconnect(l.id)}
   this.state.nodes=this.state.nodes.filter(n=>n.id!==id)
   delete this.state.layout[id];this.emit('remove',{id,name:node.name})
  }
  cable(id){return this.state.links.find(l=>l.a===id||l.b===id)}
  line(id){const l=this.state.links.find(x=>x.id===id);requireState(l,'Линия не найдена');return l}
  // Проверка совместимости и занятости двух портов перед соединением.
  check(a,b,skip){
   const left=this.port(a),right=this.port(b)
   requireState(left.node!==right.node,'Выбери два разных устройства')
   requireState(left.medium===right.medium,'Несовместимые порты. Соедини два RJ45 или два SFP')
   requireState(!this.state.links.some(l=>l.id!==skip&&[l.a,l.b].some(p=>p===a||p===b)),'Порт уже занят. Выбери свободный порт')
  }
  info(id){
   const local=this.port(id),l=this.cable(id)
   const remote=l?this.port(l.a===id?l.b:l.a):null
   const status=local.node.powered===false||remote?.node.powered===false?'Нет питания':!local.p.on?'Выключен':!remote?'Свободен':!remote.p.on?'Сосед выключен':l.health==='broken'?'Обрыв':'Link up'
   return {...local,remote,l,status,up:status==='Link up',rate:status==='Link up'?Math.min(local.speed,remote.speed):0}
  }
  // Перед изменением проверяем оба конца. При ошибке исходная линия остаётся целой.
  // Соединение с проверкой портов; при замене сохраняется корректная топология.
  connect(a,b,id){
   this.check(a,b,id)
   const l=id?this.line(id):{id:'l'+this.state.next++,health:'ok'}
   if(id)this.disconnect(id)
   Object.assign(l,{a,b});this.state.links.push(l)
   this.emit('connect',{id:l.id,a,b});this.emit('link',{id:l.id,up:this.info(a).up})
   return l.id
  }
  disconnect(id){
   const l=this.line(id)
   this.state.links.splice(this.state.links.indexOf(l),1)
   if(l.health!=='broken'&&this.port(l.a).p.on&&this.port(l.b).p.on)this.emit('link',{id,up:false,ends:[l.a,l.b]})
   this.emit('disconnect',{id,a:l.a,b:l.b})
  }
  // Сброс диагностических счётчиков конкретного порта.
  resetCounters(id){
   const {p}=this.port(id)
   p.tx=0;p.rx=0;p.fcs=0;this.emit('reset',{id})
  }
  // Старые снимки без поля powered считаем включёнными.
  setPower(id,on){
   const node=this.node(id)
   const prev=node.ports.map(p=>this.info(p.id).up)
   node.powered=on
   node.ports.forEach((p,i)=>{
    const info=this.info(p.id)
    if(info.up!==prev[i])this.emit('link',{id:info.l.id,up:info.up})
   })
  }
  setPort(id,on){
   const old=this.info(id)
   requireState(typeof on==='boolean','Неверное состояние порта')
   old.p.on=on;this.emit('admin',{id,on})
   if(old.up!==this.info(id).up)this.emit('link',{id:old.l.id,up:!old.up})
  }
  setCable(id,health){
   requireState(['ok','broken','noise'].includes(health),'Неизвестное состояние кабеля')
   const l=this.line(id),up=this.info(l.a).up
   l.health=health;this.emit('cable',{id,health})
   if(up!==this.info(l.a).up)this.emit('link',{id,up:!up})
  }
  // Единая точка запуска протокола, зарегистрированного другими модулями.
  send(protocol,args){
   requireState(protocols.has(protocol),'Эта операция пока не поддерживается')
   return protocols.get(protocol)(this,args)
  }
 }
 return {Network,device,protocol,types,requireState}
})()
