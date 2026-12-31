// Математика адресации не зависит от DOM. Значения от 0 до 2^32 точны в Number.
// Не используем знаковый сдвиг на 32 позиции, в том числе для нулевого префикса.
const LanIPv4=(()=>{
 const binary=(n,width=8)=>n.toString(2).padStart(width,'0')
 const dotted=n=>[24,16,8,0].map(k=>Math.floor(n/2**k)%256).join('.')
 function parse(s){
  if(typeof s!=='string')return null
  const parts=s.split('.')
  if(parts.length!==4||parts.some(v=>!/^(0|[1-9][0-9]{0,2})$/.test(v)||Number(v)>255))return null
  return parts.reduce((z,v)=>z*256+Number(v),0)
 }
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
 function renderBits(bits,prefix){
  return '<div class="ip-bits">'+bits.match(/.{8}/g).map((part,k)=>{
   const split=Math.min(8,Math.max(0,prefix-8*k))
   return '<span><b>'+part.slice(0,split)+'</b><i>'+part.slice(split)+'</i></span>'
  }).join('')+'</div>'
 }
 function explain(s){
  if(!s)return '<p role="alert">Нужны четыре числа от 0 до 255 через точки, без ведущих нулей. Длина префикса от 0 до 32.</p>'
  const info=s.prefix===31?'Линия точка-точка с поддержкой /31 на обоих концах. Оба адреса доступны.':s.prefix===32?'Одиночный адрес. Нет диапазона для других узлов.':'Расчёт по границам обычной подсети. Специальные диапазоны IPv4, уже занятые адреса и резервы не учитываются.'
  return '<p><b>'+s.address+'/'+s.prefix+'</b> · сеть '+s.prefix+' бит · узел '+(32-s.prefix)+' бит</p>'+
   '<div class="ip-note">Адрес · синий фон у сети, золотой у узла</div>'+renderBits(s.bits,s.prefix)+
   'Маска · '+s.mask+renderBits(s.maskBits,s.prefix)+'Результат И · '+s.network+renderBits(s.networkBits,s.prefix)+
   '<p>'+info+'</p><p>Всего адресов · '+s.size+'<br>Широковещательный · '+(s.broadcast||'нет')+'<br>Для узлов · '+s.count+'<br><b>'+s.first+(s.first===s.last?'':' - '+s.last)+'</b></p>'
 }
 function update(form){
  const p=form.elements.prefix.value.trim()
  form.querySelector('[data-result]').innerHTML=explain(subnet(form.elements.address.value.trim(),/^(0|[1-9]\d?)$/.test(p)?Number(p):-1))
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
 return {parse,binary,dotted,subnet,renderBits,explain,panel,update}
})()
