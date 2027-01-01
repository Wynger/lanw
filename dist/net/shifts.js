// Рабочие смены готовых блоков: список объектов, истории заявок, стенды, журнал и критерии ремонта. Рыбная ферма использует отдельный адаптер Practice.
// Отдельная смена на каждый готовый блок. Рыбная ферма сохраняет свой редактор и прежний ключ.
const Shifts=(()=>{
 const esc=Study.esc
 // Порядок объектов соответствует блокам курса; count содержит количество заявок.
 const targets=['Мастерская Киры','Цветочная ферма','Рыбная ферма','Склад']
 const topics=['Подключение мастерской и доступ к RouterOS','Связь с офисом, полив и передача видео','Видеонаблюдение и датчик бассейна','Печать этикеток, учёт и петля в сети']
 const count=[2,3,2,3]
 const key=id=>id===2?'lanw.shift':'lanw.shift.block.'+id
 const read=id=>JSON.parse(localStorage.getItem(key(id))||'null')
 // Исходные параметры неисправностей для новой смены.
 const initial=[
  {uplink:0,station:1,device:0,client:0},
  {line:0,local:1,server:0,transport:0,rate:24,copy:30},
  null,
  {port:2,scanner:0,extra:0,main:1}
 ]
 // Состояние стенда меняется только выбранным действием и событиями следующей заявки.
 // Каждый замер повторяем на копии, чтобы тест не обучал коммутатор вместо ученика.
 // Модель доступности оборудования мастерской и управления RouterOS.
 function workshop(s){
  const local=!!s.station,router=local&&s.uplink===1
  const access=router&&s.device===1&&s.client!==0
  return [
   [router,'PC-01 до R-01 · '+(router?'4 из 4 ответов':'0 из 4 ответов')+'. Сеть провайдера на ether1 · '+(s.uplink===2?'кабель провайдера снят':'подключена')+'.'],
   [access,'Окно управления · '+(access?'открыта RouterOS, Identity R-01':s.device===0?'SW-01 не поддерживает RouterOS':!router?'R-01 недоступен':'монитор трафика не открывает настройки')+'.'],
   [local,'PC-01 до принтера через SW-01 · '+(local?'тестовая страница напечатана':'нет связи')+'.']
  ]
 }
 // Модель доступности и нагрузки на цветочной ферме.
 function farm(s){
  const online=!!s.line&&!!s.local
  const report=online&&s.server===1&&s.transport===1
  const load=s.rate+s.copy
  return [
   [online,'Архив в офисе · '+(online?'доступен':'нет ответа')+'. Внешний канал R-01 · '+(s.line?'включён':'отключён')+'.'],
   [report,'Запрос данных полива · '+(report?'получен свежий отчёт от IRR-01':!online?'нет связи с офисом':!s.server?'отвечает служба архива, данных полива нет':'служба не отвечает по этому протоколу')+'.'],
   [online&&load<=40&&s.rate>=8&&s.copy>=10,'Канал в офис · '+load+' из 40 Мбит/с. '+(online?(load>40?'Очередь растёт на '+(load-40)+' Мбит за секунду.':'Очередь не растёт.'):'Нет связи.')+' Видео · '+s.rate+' Мбит/с, копирование · '+s.copy+' Мбит/с.'],
   [!!s.local,'Камера до местного поста · '+(s.local?'видео идёт':'нет изображения')+'.']
  ]
 }
 // Склад: проверка кадров, печати, сканера и петли через общую модель пересылки.
 function depot(s){
  const net=LanScenarios.build({devices:[['switch',0,0,'SW-01'],['pc',0,0,'PC'],['pc',0,0,'Печать'],['pc',0,0,'Сканер'],['switch',0,0,'SW-02'],['pc',0,0,'Весы']],
   links:[[0,0,1,0],[0,2,2,0],[0,3,3,0],[4,2,5,0]]})
  if(s.main)net.connect('n1p4','n5p0')
  if(s.extra)net.connect('n1p5','n5p1')
  // Старый порт ведёт к активной розеточной группе, поэтому запись не исчезла при переезде.
  const old=net.add('pc',0,0,'Старая группа')
  net.connect('n1p1',old+'p0')
  const frame=(source,dest)=>net.send('bridge-frame',{source,dest,limit:32})
  if(s.port===2)net.state.fdb={'n1/1/n3':{port:'n1p1',at:net.state.time,link:net.cable('n1p1').id}}
  if(s.port===3)frame('n3','n2')
  if(s.scanner===1)frame('n4','n2')
  if(s.scanner===2)frame('n2','n4')
  const path=dest=>frame('n2',dest).outputs.n1||[]
  const print=path('n3'),scan=path('n4')
  const broadcast=frame('n2','all')
  const scales=broadcast.arrivals.filter(v=>v==='n6').length
  const ports=a=>[...new Set(a)].join(', ')||'нет выходов'
  return [
   [print.length===1&&print[0]==='ether3','Кадр к принтеру · SW-01 выдаёт на '+ports(print)+'.'],
   [scan.length===1&&scan[0]==='ether4','Кадр к сканеру · SW-01 выдаёт на '+ports(scan)+'.'],
   [!broadcast.truncated&&scales===1,'Широковещательная проба · '+(broadcast.truncated?'кадры ходят по кругу, модель остановлена на 32 переходах':'обход завершён')+'. Копий на весах · '+scales+'.'],
   [scales>=1,'Весы за SW-02 · '+(scales?'связь есть':'недоступны')+'.']
  ]
 }
 const simulate=[workshop,farm,null,depot]
 // Значения полей совпадают с параметрами модели. Причина и доказательство проверяются отдельно.
 // Подписи и варианты настроек стендов.
 const controls={
  uplink:['Кабель от SW-01',['Свободный конец','R-01 · ether2 (LAN)','R-01 · ether1 (вместо провайдера)']],
  station:['PC-01 на SW-01',['Отключён','Подключён']],
  device:['Устройство',['SW-01','R-01']],client:['Инструмент',['Монитор трафика','WinBox','WebFig']],
  line:['Внешний канал R-01',['Отключён','Включён']],local:['Местная сеть',['Отключена','Включена']],
  server:['Служба в офисе',['ARCH-01 · архив','IRR-01 · полив']],transport:['Протокол запроса',['UDP','TCP']],
  rate:['Видео, Мбит/с',[0,4,8,16,24]],copy:['Копирование, Мбит/с',[0,10,20,30]],
  port:['Действие с таблицей MAC',['Удалить запись принтера',null,'Оставить старую запись','Отправить кадр от принтера']],
  scanner:['Обмен перед проверкой',['Без обмена','Сканер отправляет отчёт на ПК','ПК отправляет команду сканеру']],
  main:['SW-01 · ether5',['Отключён','Включён']],extra:['SW-01 · ether6',['Отключён','Включён']]
 }
 // Вводные истории, симптомы, условия и поля каждой заявки; добавляй ясную задачу и проверку сохранения рабочих служб.
 const tickets=[
 [
  {title:'После перестановки пропала связь со шлюзом',
   story:'«Столы перенесли к окну. С PC-01 по-прежнему печатаем на местном принтере, а до маршрутизатора больше не достучаться. За шкафом остался свободный конец кабеля от SW-01».',
   map:'PC-01 и принтер подключены к SW-01. На R-01 порт ether1 занят провайдером, ether2 предназначен для локальной сети.',
   goal:'Восстанови четыре ответа от R-01. Оставь провайдера на месте и проверь печать.',
   probe:'Проверить шлюз',fields:['uplink','station'],hint:'У компьютера и принтера уже есть общий коммутатор. Какой порт связывает его с локальной стороной маршрутизатора?',
   causes:['Нет связи SW-01 с LAN маршрутизатора','Отключён компьютер','Закончилась бумага'],proof:['Горит индикатор SW-01','Шлюз ответил 4 раза, печать работает']},
  {title:'Кира не может открыть настройки маршрутизатора',
   story:'«Сеть заработала. Теперь мне нужно сверить настройки перед сдачей мастерской. На рабочем столе остался ярлык старого монитора трафика. Я вижу график, но где сама RouterOS?»',
   map:'R-01 работает под RouterOS. SW-01 - неуправляемый коммутатор. На R-01 разрешены WinBox и WebFig, учётная запись уже подготовлена.',
   goal:'Открой управление именно R-01. Проверь имя устройства, связь со шлюзом и печать.',
   probe:'Открыть сеанс',fields:['device','client'],hint:'Проверь одновременно назначение программы и устройство, к которому она подключается.',
   causes:['Оборван кабель принтера','Выбраны неверные устройство и инструмент','Пропало питание R-01'],proof:['В RouterOS видно Identity R-01, проверки сети успешны','Открылось окно с графиком']}
 ],
 [
  {title:'Офис перестал видеть архив теплицы',
   story:'«После обслуживания шкафа агроном видит камеры на местном посту, а из офиса не открывается архив. До отгрузки нужно сверить запись ночного полива».',
   map:'Камера и пост находятся в одной локальной сети. Архив в офисе доступен через внешний канал маршрутизатора R-01.',
   goal:'Верни доступ к архиву и сохрани изображение на местном посту.',
   probe:'Проверить архив',fields:['line','local'],hint:'Сравни участки пути до местного поста и до офиса.',
   causes:['Сломалась камера','Не работает местная сеть','Отключён внешний канал'],proof:['Архив открылся, локальное видео идёт','Виден только местный монитор']},
  {title:'На планшете нет отчёта о поливе',
   story:'«Архив открылся, но после замены планшета сводка полива всё ещё пустая. В приложении восстановили профиль от соседней программы».',
   map:'Планшет запрашивает отчёт из офиса. В карточке службы указано IRR-01, TCP. ARCH-01 хранит только видео. Внешний канал общий.',
   goal:'Получи свежий отчёт полива, сохрани доступ к архиву и локальной камере.',
   probe:'Запросить отчёт',fields:['server','transport'],hint:'Доступность офиса ещё не означает, что запрос принимает нужная служба. Сверь оба поля с её карточкой.',
   causes:['Профиль обращается не к той службе и по другому протоколу','Пропало питание камеры','Нет связи с офисом'],proof:['Архив доступен','Получен свежий отчёт IRR-01, архив и камера работают']},
  {title:'К вечеру видео стало отставать',
   story:'«Во время выгрузки копии в офис на экране охраны ещё видна очередь машин, хотя они давно уехали. Запись нужна прямо сейчас, и останавливать копирование нельзя».',
   map:'В офис одновременно идут видео и копия. Полезная пропускная способность для них - 40 Мбит/с. В модели скорости постоянны, резерв служебного трафика уже вычтен.',
   goal:'Убери рост очереди. Оставь видео не ниже 8 Мбит/с и копирование не ниже 10 Мбит/с. Проверь остальные службы.',
   probe:'Измерить нагрузку',fields:['rate','copy'],hint:'Сложи скорости в одном направлении. Попробуй ограничить один поток, не опускаясь ниже его минимума.',
   causes:['Потоки вместе превышают ёмкость канала','Полив использует неверный сервер','Камера отключена'],proof:['Очередь не растёт и оба минимума соблюдены','Отключено копирование']}
 ],
 null,
 [
  {title:'Этикетки уходят к старому столу',
   story:'«Принтер перенесли к упаковке. На новом месте он включён, но задание с ПК туда не доходит. Старая группа розеток всё ещё подключена через маленький коммутатор».',
   map:'SW-01 · ПК на ether1, старая группа на ether2, принтер теперь на ether3, сканер на ether4. На SW-02 за ether5 работают весы. В таблице SW-01 принтер пока числится на ether2.',
   goal:'Добейся отправки кадра только на порт принтера. Разовая доставка на все порты не подходит. Сохрани связь с весами.',
   probe:'Проследить кадр печати',fields:['port'],hint:'Коммутатор учится по адресу источника. Как дать ему увидеть принтер на новом порту?',
   causes:['ПК отключён','Осталась старая привязка MAC принтера','Изменился формат этикетки'],proof:['Кадр вышел через все порты','Единственный выход к принтеру - ether3']},
  {title:'Копии команд сканеру видны на соседних портах',
   story:'«Этикетки снова печатаются. После обеда в записи трафика с соседнего порта заметили копии команды для сканера. Сам сканер с утра молчал. Почему коммутатор рассылает её всем?»',
   map:'Запись сканера на SW-01 успела устареть. Сканер подключён к ether4. ПК на ether1 посылает ему индивидуальный кадр. Модель показывает выходы SW-01 до фильтрации на конечных устройствах.',
   goal:'Подготовь обмен так, чтобы следующая команда вышла только на ether4. Проверь печать и весы.',
   probe:'Отправить команду',fields:['scanner'],hint:'Посмотри, чей адрес является источником. Команда от ПК и отчёт самого сканера обучают разным адресам.',
   causes:['Все команды широковещательные','Коммутатор запомнил сканер на ether1','Нет записи MAC сканера'],proof:['SW-01 отправил команду только на ether4','Сканер получил хотя бы одну копию']},
  {title:'После подключения резерва сеть захлебнулась',
   story:'«Монтажник подключил запасную линию до весовой. Сразу замигали все индикаторы, на весы посыпались одинаковые запросы. Отгрузку задерживать нельзя».',
   map:'SW-01 соединён с SW-02 двумя отдельными линиями через ether5 и ether6. Обе в одной сети, агрегации и STP на стенде нет. За SW-02 стоят весы.',
   goal:'Останови повторную пересылку. Весы должны получить ровно одну копию запроса. Проверь также принтер и сканер.',
   probe:'Отправить широковещательный кадр',fields:['main','extra'],hint:'Если убрать все пути, повторы исчезнут вместе со связью. Сколько действующих путей нужно между двумя коммутаторами?',
   causes:['Образовалась петля между коммутаторами','Сканер сменил адрес','Заполнен архив'],proof:['Индикаторы перестали мигать','Обход завершён, на весах одна копия']}
 ]]
 // Индексы правильных выводов соответствуют порядку заявок в блоке.
 // Индексы верных причин/доказательств; должны соответствовать вариантам в заявках.
 const answers=[[[0,1],[1,0]],[[2,0],[0,1],[0,0]],null,[[1,1],[2,0],[0,1]]]
 let id,s
 // Замеры действуют только пока открыт стенд. В журнал попадают при закрытии заявки.
 const save=()=>localStorage.setItem(key(id),JSON.stringify({...s,result:null,side:null}))
 // Карточки смен и количество закрытых заявок.
 function list(){
  const cards=targets.map((name,i)=>{
   const stage=read(i)?.stage||0
   return `<button class="duty-card" onclick="Shifts.open(${i})">
    <span class="label">Уроки ${pad(i*8)}-${pad(i*8+7)}</span><strong>${name}</strong>
    <span>${topics[i]}</span><progress max="${count[i]}" value="${stage}" aria-label="Закрыто заявок"></progress>
    <span>${stage===count[i]?'Итоги смены':stage?'Продолжить':'Начать смену'} · ${stage} из ${count[i]}</span></button>`
  }).join('')
  Practice.enter('Рабочая смена',`<p>Выбери объект. Внутри смены заявки связаны. Исправления сохраняются, а баллы уроков не меняются.</p><div class="duty-list">${cards}</div>`)
 }
 function invite(n){
  const i=n>>3
  return targets[i]&&complete(i)?`<button onclick="Shifts.open(${i})">Рабочая смена · ${targets[i]}</button>`:''
 }
 function begin(){
  // Новое событие происходит после сдачи предыдущего задания.
  if(id===3&&s.stage===2)s.net.extra=1
  s.baseline={...s.net}
  Object.assign(s,{hyp:'',hint:false,before:'',result:null,side:null,cause:'',proof:'',changes:0})
 }
 // Вход в смену: сохраняем выполненный ремонт, но измерения запускаются заново.
 function open(i,fresh=false){
  if(i===2)return Practice.fish(fresh)
  id=i;s=!fresh&&read(i)
  if(!s){s={version:1,stage:0,log:[],net:{...initial[i]}};begin();save()}
  // У старых сохранений могли остаться зелёные результаты от предыдущего входа.
  s.result=s.side=null
  save()
  Practice.enter(targets[id],'<button onclick="Practice.shift()">Все смены</button><div id="duty"></div>')
  render()
 }
 const btn=(label,action,style='')=>`<button class="${style}" onclick="Shifts.act('${action}')">${label}</button>`
 function field(label,name,items,value,disabled=false){
  return `<label>${label}<select ${disabled?'disabled':''} onchange="Shifts.edit('${name}',this.value)">
   ${items.map(([v,text])=>`<option value="${v}" ${String(v)===String(value)?'selected':''}>${text}</option>`).join('')}</select></label>`
 }
 // Общий вид выбора причины и доказательства для обоих типов стендов.
 function options(label,k,pairs,value,handler){
  return `<fieldset><legend>${label}</legend>${pairs.map(([v,text])=>`<label class="duty-choice"><input type="radio" name="duty-${k}" value="${v}" ${String(v)===value?'checked':''} onchange="${handler}('${k}',this.value)">${text}</label>`).join('')}</fieldset>`
 }
 function choice(label,k,items){
  return options(label,k,items.map((text,i)=>[i,text]),s[k],'Shifts.edit')
 }
 function log(){
  return s.log.map((a,i)=>`<article><h3>${i+1}. ${tickets[id][i].title}</h3>
   <p>Гипотеза · ${esc(a.hyp)}</p><p><b>${esc(String(a.reason))}.</b> ${esc(String(a.before))}</p><p>После исправления · ${esc(String(a.after))}</p>
   <p>${esc(String(a.side))}</p><small>${a.hint?'С подсказкой Киры. Повтори проверку самостоятельно.':'Самостоятельно'} · изменений: ${esc(String(a.changes))}</small></article>`).join('')
 }
 // Панель настройки, заявка, измерения, подсказка и журнал; зелёный статус отражает только новую проверку.
 function render(message=''){
  const t=tickets[id][s.stage]
  if(!t){
   $('duty').innerHTML=`<h2>Смена завершена · ${s.stage} из ${count[id]}</h2><p>Кира · Все заявки закрыты. Контрольные проверки пройдены. Без подсказок · ${s.log.filter(a=>!a.hint).length} из ${count[id]}.</p>
   <div class="duty-grid">${log()}</div><button onclick="Shifts.open(${id},true)">Новая смена</button>`
   return
  }
  const settings=t.fields.map(k=>{
   const [label,opts]=controls[k]
   return field(label,k,opts.flatMap((v,i)=>v===null?[]:[[typeof v==='number'?v:i,v]]),s.net[k],!s.before)
  }).join('')
  const result=(label,r)=>r?`<p class="duty-measure ${r[0]?'good':''}"><strong>${label}</strong> ${esc(String(r[1]))}</p>`:''
  $('duty').innerHTML=`<div class="duty-head"><span class="label">Заявка ${s.stage+1} из ${count[id]}</span><h2>${t.title}</h2></div>
   <div class="duty-grid">
    <article><h3>Сообщение с объекта</h3><p>${t.story}</p><p><strong>Задача.</strong> ${t.goal}</p>
     <label>Моя гипотеза<input maxlength="180" value="${esc(s.hyp)}" oninput="Shifts.edit('hyp',this.value)" placeholder="Что могло произойти?"></label>
     ${s.hint?'<p class="study-target">Кира · '+t.hint+'</p>':btn('Подсказка Киры','hint')}
    </article>
    <article><h3>Проверка на стенде</h3><p>${t.map}</p>
     <p>${s.before?'Исходный замер · '+esc(s.before):'Сначала выполни исходный замер. Затем измени настройки и повтори обе проверки.'}</p>
     ${s.before&&!s.result&&!s.side?'<small class="duty-note">Для закрытия заявки выполни обе проверки с текущими настройками.</small>':''}
     <div class="duty-fields">${settings}</div>
     <div class="duty-buttons">${btn(t.probe,'test','cta')}${btn('Проверить соседние службы','side')}</div>
     ${result('Основная проверка',s.result)}${result('Соседние службы',s.side)}
    </article>
   </div>
   <div class="duty-fields">${choice('Причина','cause',t.causes)}${choice('Доказательство','proof',t.proof)}</div>
   <div class="duty-buttons">${btn('Закрыть заявку','close','cta')}${btn('Откатить текущую заявку','reset')}</div>
   <p role="status" id="duty-status">${message}</p>
   ${s.log.length?'<details><summary>Закрытые заявки · '+s.log.length+'</summary>'+log()+'</details>':''}`
 }
 // Изменение настройки и сброс результатов измерения, которые могли устареть.
 function edit(k,v){
  const t=tickets[id][s.stage]
  if(!t)return
  if(k==='hyp')s.hyp=v.slice(0,180)
  else if(k==='cause'||k==='proof')s[k]=v
  else if(t.fields.includes(k)&&s.before){
   s.net[k]=Number(v);s.result=s.side=null;s.changes++
   // Сохраняем фокус на выбранном поле и убираем устаревшие показания.
   $('duty').querySelectorAll('.duty-measure').forEach(el=>el.remove())
   $('duty-status').textContent='Настройки изменены. Повтори обе проверки.'
  }
  save()
 }
 // Свежие измерения текущей и защищаемых служб.
 function checks(){
  const rows=simulate[id](s.net)
  const rest=rows.filter((r,i)=>i<s.stage||i===rows.length-1)
  return [rows[s.stage],[rest.every(r=>r[0]),rest.map(r=>r[1]).join(' ')]]
 }
 // Действия ученика: диагностика, подсказка, откат и закрытие только проверенной заявки.
 function act(action){
  const t=tickets[id][s.stage]
  if(!t)return
  let msg=''
  if(action==='hint')s.hint=true
  if(action==='reset'){
   if(!confirm('Вернуть настройки к началу текущей заявки? Закрытые заявки сохранятся.'))return
   s.net={...s.baseline};s.before='';s.result=s.side=null;s.cause=s.proof=''
   msg='Стенд восстановлен. Выполни исходный замер.'
  }
  if(action==='test'){
   const [r]=checks()
   if(!s.before&&!r[0]){s.before=r[1];msg='Сбой зафиксирован. Теперь можно менять настройки.'}
   else s.result=r
  }
  if(action==='side'){
   if(s.before)s.side=checks()[1]
   else msg='Сначала выполни исходный замер кнопкой «'+t.probe+'».'
  }
  if(action==='close'){
   const [a,b]=answers[id][s.stage]
   if(!s.hyp.trim())msg='Запиши гипотезу.'
   else if(!s.before)msg='Выполни исходный замер.'
   else if(!s.result?.[0])msg='Повтори основную проверку и сравни результат с задачей.'
   else if(!s.side?.[0])msg='Проверь соседние службы. Они должны работать.'
   else if(s.cause!==String(a)||s.proof!==String(b))msg='Сопоставь причину и доказательство с замерами до и после.'
   else if(checks().every(r=>r[0])){
    s.log.push({hyp:s.hyp,reason:t.causes[a],before:s.before,after:s.result[1],side:s.side[1],hint:s.hint,changes:s.changes})
    s.stage++
    if(s.stage<count[id])begin()
    window.scrollTo(0,0)
   }
  }
  save();render(msg)
 }
 return {open,list,invite,edit,act,options}
})()
