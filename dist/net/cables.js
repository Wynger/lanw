// Управление свободными кабелями и перетыканием в редакторе. Подключение подтверждает ядро, а визуальная геометрия рисуется отдельно.
// Свободный кабель живёт в редакторе. Ядро получает только проверенную пару
// портов. При перетыкании сохраняем рабочую линию до подтверждения порта.
const LanCables=(()=>{
 const {esc}=LanDiagram
 function create(view,w,h){
  const z=view.zoom
  return [-1,1].map(k=>({x:(w/2+k*Math.min(w/4,95)-view.x)/z,y:(h-54-view.y)/z}))
 }
 function valid(net,lead){
  if(!Array.isArray(lead)||lead.length!==2)return false
  let fixed=0
  for(const p of lead){
   if(p?.port){
    if(++fixed>1||net.cable(p.port)||!net.state.nodes.some(n=>n.ports.some(t=>t.id===p.port)))return false
   }else if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false
  }
  return true
 }
 // Начало перетаскивания конца кабеля или существующей линии.
 function begin(net,lead,key){
  if(key==='0'||key==='1')return {index:+key,ends:lead.slice()}
  const l=net.cable(key)
  return {index:l.a===key?0:1,ends:[{port:l.a},{port:l.b}],line:l.id,reserved:lead?.find(p=>p.port)?.port}
 }
 // Переводим экранные координаты в координаты схемы с учётом сдвига и масштаба.
 function track(net,view,op,x,y){
  const p={x:(x-view.x)/view.zoom,y:(y-view.y)/view.zoom}
  let best=Infinity
  op.target=null
  for(const n of net.state.nodes){
   const q=net.state.layout[n.id],dx=Math.abs(q.x-p.x),dy=Math.abs(q.y-p.y)
   if(dx<=56+9/view.zoom&&dy<=42+9/view.zoom&&dx*dx+dy*dy<best){
    op.target=n.id;best=dx*dx+dy*dy
   }
  }
  op.ends[op.index]=op.target?{node:op.target}:p
 }
 // Причина запрета соединения для подсказки пользователю.
 function reason(net,op,id){
  const other=op.ends[1-op.index].port,i=net.info(id)
  if(i.node.id!==op.target)return 'Другое устройство'
  if(id===op.reserved)return 'В работе'
  if(i.l&&i.l.id!==op.line)return 'Занят'
  if(other){
   const j=net.port(other)
   if(j.node===i.node)return 'Тот же узел'
   if(j.medium!==i.medium)return 'Нужен '+j.medium
  }
  if(op.line&&i.l)return 'Уже здесь'
  return ''
 }
 function menu(net,op){
  const n=net.node(op.target)
  return '<b>'+esc(n.name)+' · Выбери порт</b><div>'+n.ports.map(({id})=>{
   const i=net.info(id),why=reason(net,op,id)
   return `<button type="button" data-act="plug:${id}" ${why?'disabled':''}>${esc(i.name)} · ${esc(i.medium)}<small>${esc(why||(i.p.on?'Свободен':'Выключен'))}</small></button>`
  }).join('')+'</div><button type="button" data-act="cancel">Отмена</button>'
 }
 // Подтверждение выбранного порта и изменение модели только после проверки.
 function attach(net,op,id){
  const why=reason(net,op,id)
  if(why)throw Error(why)
  const ends=op.ends.slice()
  ends[op.index]={port:id}
  if(!ends[1-op.index].port)return ends
  net.connect(ends[0].port,ends[1].port,op.line)
  return null
 }
 // Подключённый штекер следует за карточкой, свободный остаётся на полотне.
 // Отображение свободных концов и предварительного кабеля.
 function draw(net,ends,z,preview=false){
  if(!ends)return ''
  const pts=ends.map(p=>net.state.layout[p.port?net.port(p.port).node.id:p.node]||p)
  const [a,b]=pts.map((p,i)=>{
   if(!ends[i].port&&!ends[i].node)return p
   const q=pts[1-i],dx=q.x-p.x,dy=q.y-p.y
   return Math.abs(dx)>Math.abs(dy)?{x:p.x+Math.sign(dx)*56,y:p.y}:{x:p.x,y:p.y+(Math.sign(dy)||1)*42}
  })
  const bend=26/z
  const plugs=[a,b].map((p,i)=>`<g transform="translate(${p.x} ${p.y}) scale(${1/z})" class="lan-plug" data-plug="${i}">
   <title>${ends[i].port?esc(net.port(ends[i].port).name):'Перетащи на устройство'}</title>
   <circle r="19" fill="transparent"/><circle r="12" fill="${ends[i].port?'#66edc2':'#ffce67'}" stroke="#18193f" stroke-width="2"/>
   <path d="M-5 -4H5V3H2V6H-2V3H-5Z" fill="#242146"/><path d="M-2 -3v3M0 -3v3M2 -3v3" stroke="white"/></g>`).join('')
  return `<g class="lan-loose" ${preview?'pointer-events="none"':''}><path d="M${a.x} ${a.y} C${a.x} ${a.y+bend} ${b.x} ${b.y+bend} ${b.x} ${b.y}" fill="none" stroke="#ffce67" stroke-width="3" vector-effect="non-scaling-stroke" stroke-dasharray="8 4"/>${plugs}</g>`
 }
 return {create,valid,begin,track,menu,attach,draw}
})()
