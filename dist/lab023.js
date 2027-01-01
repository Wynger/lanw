// Сетевой адаптер лабораторной 023: камера, датчик, питание PoE и проверка доступности.
// Питание камеры независимо от административного состояния порта.
// В стенде недостаток мощности вызывает перезапуск, а не ошибку FCS.
const Lab023=(()=>{
 // Начальное состояние питания, сети и диагностики.
 function init(){
  const s=LanSession.create(LanScenarios.cameraTest)
  s.from='n4';s.to='n3';s.port='n2p2'
  return {s,watts:9,baseline:false,night:false,neighbor:false,note:'Начни с исходного источника.'}
 }
 function valid(x){
  return [9,18].includes(x?.watts)&&[x.baseline,x.night,x.neighbor].every(v=>typeof v==='boolean')&&
   Lab022.valid({...x,before:null,after:null,delta:''})
 }
 function intact(net){
  return ['n1','n3','n4','n5'].every((id,i)=>{
   const p=net.info('n2p'+i)
   return p.up&&p.remote.node.id===id&&p.l.health==='ok'
  })
 }
 // Отчёт по текущим измерениям; результат не заменяет критерий проверки.
 function report(x,done=false){
  return `<div class="study-bench"><b>CAM-03 · отдельное питание 12 В</b>
   <p>День 6 Вт · с ИК 12 Вт · источник ${x.watts===9?'0,75':'1,5'} А</p>
   <div>Исходный сбой ${x.baseline?'✓':'·'}　Ночной поток ${x.night?'✓':'·'}　Датчик ${x.neighbor?'✓':'·'}</div>
   <p role="status">${Study.esc(x.note)}</p></div>`+(done?'':`<div class="net-tools">
   <button data-act="power:night">Включить ИК и передать 6 000 кадров</button>
   <button data-act="power:supply">Установить 12 В · 1,5 А</button>
   <button data-act="probe">Проверить датчик</button></div>`)
 }
 // Связывает учебную попытку с редактором сети.
 function host(x,save,reset){
  return {session:x.s,reset,save(){save();return report(x)},
   allow(){throw Error('Кабель уже проверен. В этой заявке меняем только питание.')},
   observe(net,e){
    if(['admin','connect','disconnect','cable'].includes(e.kind)){x.night=x.neighbor=false;x.note='Сеть изменилась. Повтори ночной тест.'}
   },
   power(net,key){
    if(!intact(net))return 'Восстанови подключения и включи порты.'
    if(key==='supply'){
     if(!x.baseline)return 'Сначала воспроизведи сбой с исходным источником.'
     x.watts=18;x.night=x.neighbor=false
     return x.note='Установлен совместимый блок. Повтори тот же ночной тест.'
    }
    x.neighbor=false
    const down=x.watts<12
    if(down)net.setPower('n4',false)
    const r=net.send('ethernet',{from:'n4',to:'n3'})
    if(down)net.setPower('n4',true)
    x.s.last=r;x.night=!down&&r.delivered===6000
    if(down)x.baseline=true
    return x.note=down?'Доставлено 0 / 6 000. На ether3 Link down. Через минуту защита сняла нагрузку, Link up. Сверь журнал.':'Доставлено '+r.delivered+' / 6 000 при включённой подсветке. Проверь соседний датчик.'
   },
   probe(net){
    const r=net.send('ping',{from:'n3',to:'n5'})
    x.neighbor=x.night&&r.replies===r.count
    return x.note='Датчик · '+r.replies+' / '+r.count+(x.night?'':' · повтори после ночного теста')
   }}
 }
 function render(x,done){
  return done?report(x,true):`<h2>Заявка № 023 · Дальний бассейн</h2>
   <p>На ether3 камера, на ether4 датчик. Кабель проверен. Сравни работу камеры с подсветкой до и после одной замены. Используй кнопки ночного теста под схемой. Обычная передача моделирует день. Проверь журнал коммутатора и соседний датчик.</p>
   <div id="study-network"></div>${Study.confidence()}<button class="cta" onclick="Template.labAction('check')">Сдать лабораторную</button>`
 }
 // Применяет действие ученика и возвращает состояние/результат для Template.
 function apply(x,key){
  if(key!=='check')return {}
  return x.baseline&&x.watts===18&&x.night&&x.neighbor&&intact(new LanCore.Network(x.s.state))?{pass:true}:
   {pass:false,message:'Подтверди исходный сбой, затем ночную передачу на новом источнике и ответ датчика. Проверь все четыре линии.'}
 }
 return {init,valid,render,host,apply}
})()
