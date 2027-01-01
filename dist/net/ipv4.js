// Общие вычисления IPv4, подсетей, следующего узла и распределения VLSM. Используется в уроках и отдельном IP-калькуляторе.
// Математика адресации не зависит от DOM. Значения от 0 до 2^32 точны в Number.
// Не используем знаковый сдвиг на 32 позиции, в том числе для нулевого префикса.
const LanIPv4=(()=>{
 const binary=(n,width=8)=>n.toString(2).padStart(width,'0')
 const dotted=n=>[24,16,8,0].map(k=>Math.floor(n/2**k)%256).join('.')
 // Разбор десятичной записи адреса; недопустимые октеты отклоняются.
 function parse(s){
  if(typeof s!=='string')return null
  const parts=s.split('.')
  if(parts.length!==4||parts.some(v=>!/^(0|[1-9][0-9]{0,2})$/.test(v)||Number(v)>255))return null
  return parts.reduce((z,v)=>z*256+Number(v),0)
 }
 // Расчёт сети, маски, broadcast и диапазона адресов по префиксу.
 function subnet(address,prefix){
  const value=parse(address)
  if(value===null||!Number.isInteger(prefix)||prefix<0||prefix>32)return null
  const size=2**(32-prefix),mask=2**32-size
  const base=Math.floor(value/size)*size,top=base+size-1
  const ordinary=prefix<=30
  return {address,prefix,size,mask:dotted(mask),network:dotted(base),broadcast:ordinary?dotted(top):null,
   first:dotted(base+Number(ordinary)),last:dotted(top-Number(ordinary)),count:size-(ordinary?2:0),
   bits:binary(value,32),maskBits:binary(mask,32),networkBits:binary(base,32)}
 }
 // Сопоставление десятичных октетов и двоичных разрядов с цветом сети/узла.
 function renderBits(bits,prefix){
  return '<div class="ip-bits">'+bits.match(/.{8}/g).map((part,k)=>{
   const split=Math.min(8,Math.max(0,prefix-8*k))
   // Цвет показывает границу битов, а десятичное число относится ко всему октету.
   return '<div class="ip-octet" style="--network:'+split*12.5+'%">'+
    '<span class="ip-decimal">'+parseInt(part,2)+'</span>'+
    '<span class="ip-binary"><b>'+part.slice(0,split)+'</b><i>'+part.slice(split)+'</i></span></div>'
  }).join('')+'</div>'
 }
 // Объяснение побитового И и отображение результата расчёта.
 function explain(s){
  if(!s)return '<p role="alert">Нужны четыре числа от 0 до 255 через точки, без ведущих нулей. Длина префикса от 0 до 32.</p>'
  const info=s.prefix===31?'Линия точка-точка с поддержкой /31 на обоих концах. Оба адреса доступны.':s.prefix===32?'Одиночный адрес. Нет диапазона для других узлов.':'Расчёт по границам обычной подсети. Специальные диапазоны IPv4, уже занятые адреса и резервы не учитываются.'
  return '<p><b>'+s.address+'/'+s.prefix+'</b> · сеть '+s.prefix+' бит · узел '+(32-s.prefix)+' бит</p>'+
   '<div class="ip-note">IP-адрес · сверху десятичные числа, снизу биты. Синий фон обозначает сеть, золотой - узел.</div>'+renderBits(s.bits,s.prefix)+
   'Маска · '+s.mask+renderBits(s.maskBits,s.prefix)+'Адрес сети · '+s.network+renderBits(s.networkBits,s.prefix)+
   '<p><b>Как получился адрес сети?</b> К каждому биту IP-адреса применяем побитовое «И» (AND) с соответствующим битом маски. Единица в маске сохраняет бит адреса, ноль обнуляет его.</p>'+
   '<p>'+info+'</p><p>Всего адресов · '+s.size+'<br>Широковещательный · '+(s.broadcast||'нет')+'<br>Для узлов · '+s.count+'<br><b>'+s.first+(s.first===s.last?'':' - '+s.last)+'</b></p>'
 }
 function update(form){
  const p=form.elements.prefix.value.trim()
  form.querySelector('[data-result]').innerHTML=explain(subnet(form.elements.address.value.trim(),/^(0|[1-9]\d?)$/.test(p)?Number(p):-1))
 }
 // Определение локального назначения или необходимости шлюза.
 function nextHop(source,prefix,target,gateway=''){
  const net=subnet(source,prefix),dst=parse(target)
  if(!net||dst===null)return null
  const local=Math.floor(dst/net.size)*net.size===parse(net.network)
  if(local)return {kind:'direct',hop:target}
  const gw=parse(gateway)
  if(gw===null||Math.floor(gw/net.size)*net.size!==parse(net.network)||gateway===source)return {kind:'none'}
  if(prefix<=30&&(gateway===net.network||gateway===net.broadcast))return {kind:'none'}
  return {kind:'gateway',hop:gateway}
 }
 function classify(address){
  const n=parse(address)
  if(n===null)return 'Некорректный адрес'
  const inNet=(base,p)=>Math.floor(n/2**(32-p))===Math.floor(parse(base)/2**(32-p))
  if([['10.0.0.0',8],['172.16.0.0',12],['192.168.0.0',16]].some(([b,p])=>inNet(b,p)))return 'Частный RFC1918'
  if(inNet('100.64.0.0',10))return 'Общее пространство RFC6598 (CGNAT)'
  if(inNet('127.0.0.0',8))return 'Loopback'
  if(inNet('169.254.0.0',16))return 'Link-local'
  if([['192.0.2.0',24],['198.51.100.0',24],['203.0.113.0',24]].some(([b,p])=>inNet(b,p)))return 'Документационный диапазон'
  return 'Вне рассмотренных диапазонов. Проверь назначение в реестре IANA; публичность и доступность не гарантированы.'
 }
 // Распределение подсетей VLSM в родительской сети; проверяем вместимость.
 function allocate(address,prefix,needs){
  const parent=subnet(address,prefix)
  if(!parent||parent.network!==address||prefix>30||!Array.isArray(needs)||!needs.length||needs.length>32||needs.some(v=>!Number.isInteger(v)||v<1||v>2**32-2))return null
  let cursor=parse(address),end=cursor+parent.size
  const rows=[]
  for(const need of [...needs].sort((a,b)=>b-a)){
   const size=2**Math.ceil(Math.log2(need+2))
   if(cursor%size||cursor+size>end)return null
   rows.push({...subnet(dotted(cursor),32-Math.log2(size)),need})
   cursor+=size
  }
  return {rows,remaining:end-cursor}
 }
 function free(form,mode){
  const f=form.elements, out=form.querySelector('[data-result]'),p=Number(f.prefix?.value)
  if(mode==='type'){out.textContent=classify(f.address.value.trim());return}
  if(mode==='hop'){
   const v=nextHop(f.address.value.trim(),p,f.target.value.trim(),f.gateway.value.trim())
   out.textContent=!v?'Проверь адреса и префикс.':v.kind==='none'?'Нет подходящего маршрута через указанный шлюз.':(v.kind==='direct'?'Прямо к соседу ':'Через шлюз ')+v.hop
   return
  }
  const v=allocate(f.address.value.trim(),p,f.needs.value.trim().split(/[,;\s]+/).map(Number))
  out.innerHTML=!v?'Проверь границы исходной сети и потребности: блоки должны помещаться.':v.rows.map(r=>'<p><b>'+r.network+'/'+r.prefix+'</b> · нужно '+r.need+' · узлы '+r.first+' – '+r.last+' · '+r.count+'</p>').join('')+'<p>Резерв: '+v.remaining+' адресов.</p>'
 }
 // Разметка вспомогательных калькуляторов в свободном режиме.
 function freePanels(){
  const address=(v)=>'<label>IPv4 <input name="address" value="'+v+'" required maxlength="15"></label>'
  const prefix=(p)=>'<label>Префикс <input type="number" min="0" max="32" name="prefix" value="'+p+'" required></label>'
  const card=(title,mode,body)=>'<details class="panel ip-calc"><summary>'+title+'</summary><form onsubmit="LanIPv4.free(this,\''+mode+'\');return false">'+body+'<button class="cta">Проверить</button><div data-result role="status"></div></form></details>'
  return card('Следующий узел · подключённая сеть или шлюз','hop',address('192.168.10.77')+prefix(26)+'<label>Назначение <input name="target" value="192.168.10.20" required></label><label>Шлюз <input name="gateway" value="192.168.10.65"></label>')+card('Тип адреса · RFC1918, RFC6598 и особые диапазоны','type',address('100.64.5.12'))+card('VLSM · разместить группы в исходной сети','vlsm',address('192.168.40.0')+prefix(24)+'<label>Потребности в адресах узлов (включая шлюз) <input name="needs" value="100,50,20" required></label>')
 }
 function panel(){
  return `<details class="panel ip-calc"><summary>Калькулятор подсетей · свободный расчёт</summary>
   <form onsubmit="LanIPv4.update(this);return false">
    <label>IPv4 <input name="address" maxlength="15" value="192.168.10.77" required></label>
    <label>Префикс / <input name="prefix" inputmode="numeric" maxlength="2" value="26" required></label>
    <button class="cta">Рассчитать</button>
    <div data-result aria-live="polite">${explain(subnet('192.168.10.77',26))}</div>
   </form></details>`
 }
 // Проверка адресного плана: вместимость, точность границ, отсутствие перекрытий.
 // Порядок ranges совпадает с исходной ведомостью; свободные адреса не равны свободным адресам узлов внутри выделенных сетей.
 function auditPlan(parent,prefix,rows){
  const outer=subnet(parent,prefix),ranges=[]
  if(!outer||outer.network!==parent||!Array.isArray(rows))return {ok:false,message:'Некорректная исходная сеть.',ranges}
  const low=parse(outer.network),high=low+outer.size-1
  for(const row of rows){
   const b=subnet(row.address,row.prefix)
   if(!b||row.prefix>30||b.network!==row.address)return {ok:false,message:row.name+': начало должно совпадать с границей обычной подсети.',ranges}
   const start=parse(b.network),end=start+b.size-1
   if(start<low||end>high)return {ok:false,message:row.name+': блок выходит за пределы исходной сети.',ranges}
   if(!Number.isInteger(row.need)||row.need<1||b.count<row.need)return {ok:false,message:row.name+': требуется '+row.need+' адресов узлов, доступно '+b.count+'.',ranges}
   const clash=ranges.find(r=>start<=r.end&&end>=r.start)
   if(clash)return {ok:false,message:row.name+' и '+clash.name+': пересекаются диапазоны.',ranges}
   ranges.push({...b,start,end,name:row.name})
  }
  return {ok:true,ranges,free:outer.size-ranges.reduce((n,r)=>n+r.size,0),message:'Границы, вместимость и отсутствие пересечения подтверждены.'}
 }
 // Точный общий префикс лишь если непрерывный диапазон без пропусков полностью заполняет выровненный блок.
 function exactSummary(ranges){
  if(!Array.isArray(ranges)||!ranges.length)return null
  const sorted=ranges.slice().sort((a,b)=>a.start-b.start)
  let end=sorted[0].start-1
  for(const r of sorted){if(!Number.isInteger(r.start)||!Number.isInteger(r.end)||r.start<0||r.end>=2**32||r.end<r.start||r.start!==end+1)return null;end=r.end}
  const start=sorted[0].start,size=end-start+1,bits=Math.log2(size)
  return Number.isInteger(bits)&&start%size===0?subnet(dotted(start),32-bits):null
 }
 return {parse,binary,dotted,subnet,renderBits,explain,panel,update,nextHop,classify,allocate,free,freePanels,auditPlan,exactSummary}
})()
