// Сетевой адаптер лабораторной 022. Создаёт повреждённую линию, наблюдает реальные события модели и проверяет устранение FCS.
// Условия зачёта читают события ядра независимо от выбранной вкладки.
// В профиль попадают только данные попытки. Автономный редактор хранится отдельно.
const Lab022=(()=>{
 const port='n2p2',camera='n4',pc='n3',sensor='n5'
 // Исходный снимок сети и данные попытки.
 function init(){
  const s=LanSession.create(LanScenarios.cameraTest)
  s.from=camera;s.to=pc;s.port=port
  const net=new LanCore.Network(s.state)
  net.port(port).p.fcs=1000
  net.setCable(net.cable(port).id,'noise')
  s.initial=net.snapshot();s.state=net.snapshot()
  return {s,before:null,after:null,neighbor:false,delta:'',note:''}
 }
 // Проверяем формат сохранённого стенда перед восстановлением.
 function valid(x){
  if(!x?.s||x.s.scenario!=='camera-check'||x.s.version!==2||typeof x.neighbor!=='boolean'||typeof x.delta!=='string'||typeof x.note!=='string')return false
  const net=new LanCore.Network(x.s.state),v=x.s.view,p=x.s.panel
  if(![v.x,v.y,v.zoom].every(Number.isFinite)||v.zoom<=0||net.state.nodes.length!==5)return false
  if(p&&(!Object.hasOwn(LanPanels.tabs,p.tab)||(p.page!==''&&!Object.hasOwn(LanMenu.titles,p.page))||typeof p.kind!=='string'||typeof p.filter!=='string'))return false
  if(x.s.lead&&!LanCables.valid(net,x.s.lead))return false
  if(x.s.port&&!net.port(x.s.port))return false
  if(!['router','switch','pc','camera','pc'].every((t,i)=>net.node('n'+(i+1)).type===t))return false
  if(x.s.last&&!Array.isArray(x.s.last.steps))return false
  return [camera,pc,sensor,'n1','n2'].every(id=>net.node(id))&&[x.before,x.after].every(m=>m===null||[m.start,m.end,m.delivered].every(Number.isSafeInteger))
 }
 const wired=(net,id,remote)=>net.info(id).remote?.node.id===remote
 const right=net=>wired(net,port,camera)&&wired(net,'n2p1',pc)
 // Запоминаем действия и события сети как доказательство ремонта.
 function observe(x,net,e){
  if(['connect','disconnect','admin','cable'].includes(e.kind)||e.kind==='reset'&&e.id===port){
   x.after=null;x.neighbor=false
   if(e.kind==='reset'&&net.info(port).l?.health==='noise'){x.before=null;x.delta=''}
   x.note=e.kind==='reset'?'Счётчик сброшен. Новый тест начнётся с текущего значения.':'Сеть изменилась. Повтори проверку под нагрузкой.'
  }
  if(e.kind==='test'&&e.from===camera&&e.to===pc){
   x.after=null;x.neighbor=false
   const i=net.info(port)
   if(e.frames!==6000||e.seconds!==60||!right(net)||!e.steps.some(k=>k.in===port)||!e.delivered){
    x.note='Поток не прошёл через нужный порт. Проверь линию камеры и приёмник.';return
   }
   // RX на этом порту учитывает хорошие кадры. Ошибки берём из события
   // приёма того же теста, а не из суммарных потерь на всём пути.
   const frame=net.state.events.slice(-1-e.steps.length,-1).find(f=>f.kind==='frames'&&f.in===port)
   if(!frame)return
   const m={start:i.p.fcs-frame.bad,end:i.p.fcs,delivered:e.delivered}
   if(frame.bad){
    x.before=m;x.delta='';x.note='Запиши прирост FCS за эту минуту. Затем проверь гипотезу заменой одного кабеля.'
   }else if(x.before&&i.l.health==='ok'&&e.delivered===6000){
    x.after=m;x.note='Теперь проверь связь ПК с датчиком.'
   }else x.note='Нужны исходный замер и доставка всей нагрузки после ремонта.'
  }
  if(e.kind==='ping'&&e.from===pc&&e.to===sensor){
   x.neighbor=!!x.after&&e.count===e.replies&&wired(net,'n2p3',sensor)
   x.note=!x.after?'Повтори проверку датчика после контрольной минуты.':x.neighbor?'Датчик отвечает. Можно сдавать работу.':'Нет подтверждения связи с датчиком на ether4.'
  }
 }
 // Условия зачёта: исправление и измерения после действия.
 function check(x){
  const net=new LanCore.Network(x.s.state),i=net.info(port),b=x.before,a=x.after
  const fail=message=>({pass:false,message})
  if(!b||b.end-b.start!==30||b.delivered!==5970)return fail('Сначала измерь потери камеры на исходном кабеле.')
  if(!/^\d+$/.test(x.delta.trim())||Number(x.delta)!==b.end-b.start)return fail('Вычти первое показание FCS из второго за исходную минуту.')
  if(!wired(net,'n2p0','n1')||!net.info('n2p0').up)return fail('Восстанови исходное подключение маршрутизатора к ether1 и повтори контроль.')
  if(!right(net)||!i.up||i.l.health!=='ok'||!net.info('n2p1').up||!a||a.delivered!==6000||a.start!==a.end||i.p.fcs!==a.end)
   return fail('Подтверди доставку всех 6 000 кадров без роста FCS на исправной линии. Без нагрузки нулевой прирост ничего не доказывает.')
  if(!x.neighbor||!wired(net,'n2p3',sensor)||!net.info('n2p3').up)return fail('После замера проверь доступность датчика с ПК.')
  return {pass:true}
 }
 function report(x,done=false){
  const row=(label,m)=>`<div class="study-line"><b>${label}</b><span>${m?'FCS '+m.start+' → '+m.end+' · доставлено '+m.delivered+' / 6000':'Нет замера'}</span></div>`
  return '<div class="study-bench">'+row('До замены',x.before)+row('После замены',x.after)+
   '<div class="study-line"><b>Датчик · ether4</b>'+(x.neighbor?'✓ Ответ получен':'Нет проверки')+'</div></div>'+
   (done?'':`<p>${Study.esc(x.note)}</p><div class="net-tools"><label>Прирост FCS до замены <input id="delta022" inputmode="numeric" maxlength="6" value="${Study.esc(x.delta)}" oninput="Template.measure(this.value)"></label><button type="button" data-act="probe">Проверить датчик с ПК</button></div>`)
 }
 // Подключение редактора к снимку урока; свободная песочница остаётся независимой.
 function host(x,save,reset){
  return {session:x.s,observe:(net,e)=>observe(x,net,e),reset,
   allow(net,id){
    if(id&&net.cable(port)?.id===id&&!x.before)throw Error('До изменения линии запусти минутный тест от камеры к ПК.')
   },
   probe(net){
    const r=net.send('ping',{from:pc,to:sensor})
    return 'Датчик · ответов '+r.replies+' / '+r.count
   },
   save(){save();return report(x)}
  }
 }
 function render(x,done){
  if(done)return '<h2>Проверка завершена</h2>'+report(x,true)+'<p class="study-ok">За контрольную минуту новых ошибок нет. Датчик отвечает.</p>'
  return `<h2>Заявка № 022 · Видео замирает</h2><p>CAM-03 → SW-01 (ether3) → PC-01. Сравни две передачи по 6 000 кадров за минуту. Запиши прирост ошибок первой минуты. Между тестами замени только патч-корд камеры. В конце проверь с ПК датчик на ether4.</p>
   <div id="study-network"></div>${Study.confidence()}<button class="cta" onclick="Template.labAction('check')">Сдать лабораторную</button>`
 }
 return {init,valid,render,host,apply:(x,k)=>k==='check'?check(x):{}}
})()
