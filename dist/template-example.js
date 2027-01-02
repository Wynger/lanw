// Образец конфигурации нового урока и адаптера сети. Это пример для разработчика; сверяй поля с Template.register.
// Адаптер измерений использует общую модель Ethernet, но хранит отдельную сеть урока.
;(()=>{
 // Демонстрационные исходные данные для учебной сети.
 const sample=(port,start,end,traffic)=>[
  port+' · За минуту счётчик FCS изменился с '+start+' до '+end+'. Принято '+traffic+' кадров. Что подтверждено?',
  ['Новых ошибок FCS при нагрузке нет','Появились новые ошибки FCS','Нужен новый замер при нагрузке'],
  !traffic||end<start?2:end===start?0:1,
  !traffic?'Без потока кадров проверка ничего не говорит о качестве линии. Запусти передачу.':end<start?'Счётчик уменьшился. Возьми новую исходную точку и повтори опыт.':end===start?'Трафик есть, прирост равен нулю. Вывод относится только к этой минуте.':'Счётчик вырос на '+(end-start)+'. Сопоставь прирост с нагрузкой и повтори измерение после одного изменения.'
 ]
 // Старые попытки содержат только результаты замеров. Восстанавливаем сеть один раз.
 function network(x){
  if(x.model)return new LanCore.Network(x.model)
  const net=LanScenarios.build(LanScenarios.cameraTest)
  net.port('n2p2').p.fcs=x.fcs
  if(!x.patch)net.setCable(net.cable('n2p2').id,'noise')
  return net
 }
 const init=()=>({model:null,fcs:1000,phase:0,patch:false,traffic:true,neighbor:false,baseline:null,start:null,end:null})
 const button=(label,k)=>`<button onclick="Template.labAction('${k}')">${label}</button>`
 // Образец контракта лабораторной: инициализация, проверка, операции и вывод.
 const lab={
  init,
  valid:x=>x&&(!x.model||network(x).info("n2p2").l)&&Number.isInteger(x.phase)&&x.phase>=0&&x.phase<=3&&Number.isInteger(x.fcs)&&['patch','traffic','neighbor'].every(k=>typeof x[k]==='boolean')&&
   (x.baseline===null||Array.isArray(x.baseline)&&x.baseline.length===2&&x.baseline.every(Number.isInteger))&&[x.start,x.end].every(v=>v===null||Number.isInteger(v)),
  apply(x,k){
   if(k==='reset'){Object.assign(x,init());return {}}
   const net=network(x),port=net.port('n2p2').p
   x.model=net.state
   if(k==='load'){x.traffic=!x.traffic;x.phase=Math.min(x.phase,1);x.neighbor=false;x.end=null}
   if(k==='zero'){net.resetCounters('n2p2');x.fcs=0;x.start=null;x.end=null;x.phase=x.patch?2:0;x.neighbor=false;if(!x.patch)x.baseline=null;return {message:'Счётчик сброшен. Сними исходный замер на текущем кабеле заново.'}}
   if(k==='sample'){
    x.start=port.fcs
    const test=x.traffic?net.send('ethernet',{from:'n4',to:'n3'}):null
    x.end=x.fcs=port.fcs
    if(test&&!test.delivered){x.phase=0;return {message:'Передачи нет. Проверь состояние линии.'}}
    if(!x.traffic)return {message:'Кадры не пришли. Включи поток и повтори проверку.'}
    if(!x.patch)x.baseline=[x.start,x.end]
    x.phase=x.patch?3:1
   }
   if(k==='replace'){
    if(x.phase<1)return {message:'Сначала измерь прирост под нагрузкой на исходной линии.'}
    net.setCable(net.cable('n2p2').id,'ok')
    x.patch=true;x.phase=2;x.start=x.fcs;x.end=null;x.neighbor=false
   }
   if(k==='neighbor')x.neighbor=net.send('ethernet',{from:'n5',to:'n3',frames:1,seconds:1}).delivered===1
   if(k==='check'){
    if(!net.info('n2p2').up||!x.patch||x.phase!==3||!x.traffic||x.start!==x.end)return {pass:false,message:'Проверь старый кабель, замени его и повтори минутный замер при той же нагрузке.'}
    if(!x.neighbor)return {pass:false,message:'Камера работает. Убедись, что соседний датчик тоже отвечает.'}
    return {pass:true}
   }
   return {}
  },
  render(x,done){
   const net=network(x)
   const drawing=LanDiagram.paint(net,{view:LanDiagram.fit(net,800,540),selected:'n2',port:'n2p2'})
   return `<h2>Проверка линии камеры</h2><p>Сравни две минуты при одинаковой нагрузке. Между замерами замени только патч-корд. Подтверди связь с соседним датчиком.</p>
   <details><summary>Посмотреть схему стенда</summary><svg class="net-mini" viewBox="0 0 800 540" role="img" aria-label="Камера на ether3, соседний датчик на ether4">${drawing}</svg></details>
   <div class="study-bench"><div class="study-line"><b>ether3 · CAM-03</b><span>● Link up</span></div>
   <div class="study-metrics"><span>FCS сейчас<b>${x.fcs}</b></span><span>Кадров / мин<b>${x.traffic?'6 000':'0'}</b></span><span>Прирост FCS<b>${x.end===null?'?':'+'+(x.end-x.start)}</b></span></div>
   ${x.patch&&x.baseline?'<p>До замены · '+x.baseline.join(' → ')+' · +30 FCS</p>':''}
   <p>${x.patch?'Новый':'Исходный'} кабель · ${x.end===null?'ожидается замер':x.start+' → '+x.end}</p>
   <p>ether4 · Датчик · ${x.neighbor?'ответ получен':'нет проверки'}</p></div>
   ${done?'<p class="study-ok">✓ Поток идёт, прирост нулевой, датчик на связи.</p>':'<div class="row">'+button('Замерить 60 с','sample')+(!x.patch?button('Заменить кабель','replace'):'')+button('Проверить датчик','neighbor')+button(x.traffic?'Остановить поток':'Включить поток','load')+button('Сбросить счётчик','zero')+button('Сначала','reset')+'</div>'+Study.confidence()+button('Подтвердить результат','check')}`
  }
 }
 Template.register(22,{
  version:1,skill:'ethernet.fcs.delta',preview:true,place:'Рыбная ферма',videos:[],lab,
  goal:'Сравнить прирост ошибок при одинаковой нагрузке и подтвердить работу обеих линий',
  requires:'различать скорость линка и фактическую передачу кадров',
  recall:'Порт показывает 1 Гбит/с. Что это говорит о передаче видео?',
  context:'Картинка с камеры замирает. Порт активен, регистратор включён. Объясни, чего пока не хватает для вывода.',
  picture:'<img class="study-art" src="workshop-021.png" alt="Олег и Кира на рыбной ферме">',
  model:'Скорость линка показывает согласованный режим. Для оценки передачи нужны наблюдения за потоком и ошибками во времени.',
  alternatives:'Можно сравнить счётчики или запустить контрольный поток. Одного индикатора Link недостаточно.',
  issue:"У камеры CAM-03 замирает видео. На ether3 счётчик ошибок FCS за первую минуту вырос с 1 000 до 1 030. Подозреваем кабель. Счётчик при замене не сбрасывается.",
  theory:'<h3>Кира · Сравни два показания</h3><p>На принимающем порту счётчик ошибок FCS показывает, сколько кадров не прошли проверку контрольной суммы. Ошибки могли накопиться ещё до ремонта.</p><div class="study-bench"><b>До теста　1 000</b><p>↓　60 секунд под нагрузкой</p><b>После теста　1 030</b></div><p>Разность равна 30. Повтори опыт с той же нагрузкой после одного изменения. Если значение уменьшилось, проверь сброс счётчика и начни измерение заново. По одному росту FCS причину установить нельзя.</p>',
  cases:[sample('ether2',15,18,6000),sample('ether5',205,205,6000),sample('ether8',20,20,0)],
  cue:'Сравни начало и конец интервала. Был ли поток?',
 labGuide:"Воспроизведи первую минуту, запиши прирост FCS. Замени только кабель, повтори нагрузку и сравни конечный счётчик с прогнозом. Проверь датчик на ether4.",forecast:["Если причина только в кабеле, что покажет FCS после его замены и ещё одной минуты передачи 6 000 кадров?", ["Показание станет нулевым", "Останется 1 030 при потоке кадров", "Вырастет до 1 060"], 1, "Счётчик хранит накопленные ошибки. При исправной передаче старые ошибки останутся, а новых не добавится."],demo:"Было 1 030 → 6 000 кадров → стало 1 030. Прирост за минуту · 0.",

  hints:['Что меняется при передаче кадров?','Сравни счётчик FCS на ether3 в начале и конце минуты.','Включи поток, выполни замер, замени кабель, повтори замер и проверь датчик.'],
  tests:[sample('ether7',416,416,4200),sample('ether6',804,2,4200),sample('ether9',701,710,4200)],
  reviews:[sample('ether1',332,332,0),sample('ether2',98,104,500),sample('ether4',480,480,2500)],
  success:'Камера передаёт видео',
  risk:'При замене кабеля можно отключить соседний датчик. Сверь маркировку порта и проверь получение новых показаний после ремонта.'
 })
})()
