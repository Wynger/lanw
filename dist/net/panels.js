// Панели редактора: интерфейсы, диагностика, MAC, IP, настройки, CLI и журнал. Операции выполняет net/operations.js.
// Вкладки содержат только представление и локальные настройки.
// Команды меняют тот же экземпляр сети, который рисует редактор.
const LanPanels=(()=>{
 const {esc}=LanDiagram
 const tabs={map:'Топология',manage:'Интерфейс',cli:'Терминал',logs:'Журналы'}
 const kinds={config:'Настройки',link:'Линии',frames:'Трафик',error:'Ошибки FCS',test:'Проверки'}
 const btn=(act,text,on=false)=>`<button type="button" data-act="${esc(act)}" class="${on?'current':''}">${esc(text)}</button>`
 const options=(pairs,v)=>pairs.map(([id,text])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(text)}</option>`).join('')
 const pages=LanMenu.titles
 // Начальное состояние вкладок и выбранной страницы.
 function create(){
  return {tab:'map',page:'ports',kind:'',filter:'',sessions:new Map()}
 }
 function session(v,n){
  if(!v.sessions.has(n.id))v.sessions.set(n.id,{lines:[],history:[],cursor:0,draft:''})
  return v.sessions.get(n.id)
 }
 function nav(v){
  return Object.entries(tabs).map(([id,t])=>btn('tab:'+id,t,id===v.tab)).join('')+
   `<select id="net-more" aria-label="Ещё разделы"><option value="">Ещё</option>${options(Object.entries(tabs).filter(([id])=>id!==v.tab),'')}</select>`
 }
 // Таблица портов и действия с состоянием интерфейса.
 function ports(net,n,s){
  const rows=n.ports.map(({id})=>{
   const i=net.info(id)
   return `<tr class="${id===s.port?'picked':''}"><td>${btn('port:'+id,i.name,s.port===id)}</td>
    <td class="${i.up?'good':''}">${i.up?'●':'○'} ${i.status}</td><td>${i.rate||'–'}</td>
    <td>${i.p.rx}</td><td>${i.p.tx}</td><td class="${i.p.fcs?'bad':''}">${i.p.fcs}</td>
    <td>${i.remote?esc(i.remote.node.name)+' / '+esc(i.remote.name):'–'}</td></tr>`
  }).join('')
  const i=s.port&&net.info(s.port)
  const actions=i?`<b>${esc(i.name)} · ${i.status} · FCS ${i.p.fcs}</b> `+
   (LanOps.managed(n)?btn(i.p.on?'disable':'enable',i.p.on?'Отключить':'Включить')+btn('reset-counters','Сбросить счётчики'):'Только просмотр'):'Выбери порт в первом столбце.'
  const tabs=LanOps.managed(n)?`<details class="lan-interface-tabs"><summary>Вкладки Interfaces</summary><div class="net-tools">${LanMenu.interfaceTabs.map(t=>t==='Ethernet'?btn('page:ethernet',t):'<button type="button" disabled>'+esc(t)+' · урок '+LanMenu.pending('Interfaces / '+t).lessons[0]+LanMenu.clock+'</button>').join('')}</div></details>`:''
  return `${tabs}<div class="net-tools port-actions">${actions}</div><div class="lan-scroll" tabindex="0"><table><thead><tr><th>Порт</th><th>Состояние</th><th>Мбит/с</th><th>RX</th><th>TX</th><th>FCS</th><th>Сосед</th></tr></thead><tbody>${rows}</tbody></table></div>`
 }
 // Диагностические окна читают состояние того же стенда, что и схема.
 function table(head,rows,empty='Нет записей'){
  return '<div class="lan-scroll" tabindex="0"><table><thead><tr>'+head.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+esc(String(t))+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<p>'+empty+'</p>')+'</div>'
 }
 // Поля диагностических команд и вывод измерений.
 function diagnostics(net,n,s,v,targets){
  const page=v.page,sw=n.type==='switch',time=net.state.time
  const lines=n.ports.map(p=>net.info(p.id)),live=lines.filter(i=>i.up)
  const model=sw?'LANW SW-8S':'LANW R-5S'
  const mine=id=>id?.split('p')[0]===n.id
  const recent=net.state.events.filter(e=>e.kind==='frames'&&(mine(e.in)||mine(e.out)))
  const stats=(rows)=>table(['Параметр','Значение'],rows)
  const note='<p>Учебный профиль '+model+' · значения версий и ресурсов заданы для упражнения.</p>'
  if(page==='resources'||page==='board'){
   const board=page==='board'
   return note+'<div class="net-tools">'+btn('page:resources','Resources',!board)+btn('page:board','RouterBOARD',board)+'</div>'+stats(board?
    [['RouterBOARD','yes'],['Model',model],['Serial Number','LAB-'+n.id],['Firmware Type','LANW'],['Factory Firmware','7.12'],['Current Firmware','7.14.3'],['Upgrade Firmware','7.16.2']]:
    [['Uptime стенда',LanOps.stamp(time)],['Version','7.16.2 (stable)'],['Board Name',model],['Architecture Name','arm'],['CPU Count',sw?2:4],['CPU Load (пример)','3%'],['Total Memory','256 MiB'],['Free Memory (пример)','196 MiB'],['Порты с линком',live.length+' / '+lines.length]])+
    '<p>Какая версия уже работает, а какая только доступна для обновления?</p><details><summary>Проверить себя</summary>RouterOS 7.16.2 уже запущена. Загрузчик RouterBOOT работает на 7.14.3. Upgrade Firmware показывает доступную версию.</details>'
  }
  if(page==='ethernet'){
   const i=lines.find(z=>z.p.id===s.port)||lines[0]
   return '<div class="net-tools">'+lines.map(z=>btn('port:'+z.p.id,z.name,z===i)).join('')+'</div>'+stats([['Interface',i.name],['MAC Address',mac(n.id,lines.indexOf(i))],['Status',i.status],['Разъём',i.medium],['Предел порта',i.speed+' Мбит/с'],['Предел соседа',i.remote?i.remote.speed+' Мбит/с':'Нет подключения'],['Скорость линии',i.up?i.rate+' Мбит/с':'Нет линка'],['RX / TX',i.p.rx+' / '+i.p.tx],['FCS',i.p.fcs]])+btn('page:ports','Все интерфейсы')
  }
  if(['bridge','members','hosts'].includes(page)){
   const tabs='<div class="net-tools">'+btn('page:bridge','Bridge',page==='bridge')+btn('page:members','Ports',page==='members')+btn('page:hosts','Hosts',page==='hosts')+'</div>'
   if(!sw)return tabs+'<p>На этом маршрутизаторе мост не создан. Выбери коммутатор в списке устройств.</p>'
   if(page==='bridge')return tabs+stats([['Name','bridge1'],['Ports',lines.length],['Running',live.length],['IP',LanOps.address(n)]])
   if(page==='members')return tabs+table(['Bridge','Порт','Состояние','Сосед'],lines.map(i=>['bridge1',i.name,i.status,i.remote?.node.name||'Нет']))
   const hosts=new Map()
   for(const e of recent){
    if(!mine(e.in)||!e.source||e.count<=e.bad||time-e.time>=300)continue
    const i=lines.find(z=>z.p.id===e.in)
    const source=net.state.nodes.find(z=>z.id===e.source)
    if(i?.up&&source&&i.l.id===e.id)hosts.set(source.id,[mac(source.id),source.name,i.name,(time-e.time)+' с'])
   }
   return tabs+'<p>Источники принятых кадров за последние 300 секунд стенда в пределах журнала. Отправь Ping или поток кадров, чтобы заполнить таблицу.</p>'+table(['MAC','Узел','Порт','Возраст'],[...hosts.values()])
  }
  if(page==='sniff'||page==='connections'){
   const controls=targets.length?'<div class="net-tools"><select id="net-peer" aria-label="Узел обмена">'+options(targets.map(t=>[t.id,LanOps.identity(t)]),v.target)+'</select>'+btn('exchange:https','HTTPS · TCP 443')+btn('exchange:dns','DNS · UDP 53')+'</div>':'<p>Добавь второй узел.</p>'
   const ip=id=>LanOps.address({id})||id
   if(page==='connections'){
    const sessions=new Map()
    for(const e of recent){
     if(!e.flow||!e.source||!e.dest||!([e.source,e.dest].includes(n.id)))continue
     const age=time-e.time
     if(age>=(e.proto==='TCP'?60:10))continue
     sessions.set(e.flow,[e.proto,ip(e.client)+':'+e.sport,ip(e.server)+':'+e.dport,e.phase,age+' с'])
    }
    return controls+'<p>Учебные сеансы выбранного узла. Первый столбец адресов показывает инициатора. Время истечения в модели · TCP 60 с, UDP 10 с.</p>'+table(['Протокол','Источник','Назначение','Состояние','Возраст'],[...sessions.values()].reverse(),'Создай обмен с доступным узлом. Транзит моста здесь не учитывается.')
   }
   const capture=v.capture
   const records=(capture?.paused?capture.frames:recent.filter(e=>!capture?.ignore.has(e))).filter(e=>!s.port||e.in===s.port||e.out===s.port)
   return controls+'<div class="net-tools">'+btn('capture:toggle',capture?.paused?'Продолжить':'Пауза')+btn('capture:clear','Очистить захват')+btn('capture:all','Все порты',!s.port)+lines.map(i=>btn('port:'+i.p.id,i.name,s.port===i.p.id)).join('')+'</div><p>Захват учебных кадров · '+(capture?.paused?'пауза':'активен')+' · '+records.length+' записей. Одна строка может объединять серию кадров.</p>'+table(['Время','Порт','Тип','Источник','Назначение','Кадры','FCS'],records.slice().reverse().map(e=>{
    const rx=mine(e.in)
    return [LanOps.stamp(e.time),(rx?'RX ':'TX ')+net.port(rx?e.in:e.out).name,e.proto||'Ethernet',e.source?(e.proto?ip(e.source)+(e.srcPort?':'+e.srcPort:''):mac(e.source)):'-',e.dest?(e.proto?ip(e.dest)+(e.dstPort?':'+e.dstPort:''):mac(e.dest)):'-',e.count,e.bad]
   }),'Нет кадров на выбранном порту. Проверь линк или отправь тестовый запрос.')
  }
 }
 // Адрес узла совпадает с первым портом. Для остальных портов различается второй октет.
 function mac(id,port=0){
  return '02:'+port.toString(16).padStart(2,'0').toUpperCase()+':'+Number(id.slice(1)).toString(16).padStart(8,'0').match(/../g).join(':').toUpperCase()
 }
 // Отображение и ввод адресных параметров.
 function addresses(n){
  const ip=LanOps.address(n)
  if(!ip)return esc(n.name)+' · без адреса'
  const calc=LanIPv4.subnet(ip,24)
  return '<p>'+esc(n.name)+' · Только чтение</p>'+
   table(['Address','Network','Interface'],[[ip+'/24',calc.network,n.type==='switch'?'bridge':'ether1']])+
   '<details><summary>Как получилась сеть /24</summary>'+LanIPv4.explain(calc)+'</details>'
 }
 // Разметка учебной панели управления выбранным устройством.
 function manage(net,n,s,v){
  // У конечных устройств сохраняем просмотр и диагностику без меню маршрутизатора.
  const menu=LanOps.managed(n)?LanMenu.render(v.page):'<div class="lan-endpoint">'+btn('page:ports','Interfaces')+btn('page:ip','IP')+btn('page:identity','Имя')+(n.type==='camera'?'':btn('tab:cli','Terminal'))+btn('journal','Log')+'</div>'
  const targets=net.state.nodes.filter(t=>t!==n&&LanOps.address(t))
  const ping=targets.length?`<div class="net-tools"><select id="net-ping" aria-label="Получатель Ping">${options(targets.map(t=>[t.id,LanOps.identity(t)]),v.target)}</select>${btn('ping','Запустить Ping')}</div><pre id="net-echo" role="log" class="lan-echo">${esc(v.reply||'Выбери узел учебной сети.')}</pre>`:'Добавь второй узел в топологию.'
  const trace=targets.length?'<p>Trace To · ICMP · Max Hops 1 · Count 3</p><div class="net-tools"><select id="net-ping" aria-label="Адрес трассировки">'+options(targets.map(t=>[t.id,LanOps.identity(t)+' · '+LanOps.address(t)]),v.target)+'</select>'+btn('trace','Запустить трассировку')+'</div><pre id="net-echo" role="log" class="lan-echo">'+esc(v.reply||'Выбери адрес учебной сети.')+'</pre><small>Одна подсеть /24. Коммутаторы не уменьшают TTL. Звёздочка означает отсутствие ответа на пробу. Для маршрута через два роутера открой тренировку 046.</small>':'Добавь второй узел в топологию.'
  const brand=($('brand')?.innerHTML||'LANW').replace(/<defs>[\s\S]*?<\/defs>/,'')
  const content=LanOps.managed(n)&&diagnostics(net,n,s,v,targets)|| (v.page==='trace'?trace:v.page==='ping'?ping:v.page==='ports'?ports(net,n,s):v.page==='ip'?
    addresses(n):
    esc(n.name)+' · '+esc(LanCore.types.get(n.type).label))
  return `<div class="lan-caption">LANW · Интерфейс <small>Учебная среда</small></div>
   <div class="lan-desktop">${menu}<div class="lan-window">
   ${v.page?`<div class="net-tools"><strong>${pages[v.page]}</strong>${btn('page:','Закрыть')}</div>${content}`:
   `<div class="rlblank" aria-hidden="true">${brand}</div>`}</div></div>
   <small>Независимый учебный тренажёр LANW. Проект не связан с MikroTik и не одобрен компанией.</small>`
 }
 function cli(net,n,v){
  if(n.type==='camera')return 'Камера доступна как цель проверки. Для ввода команд выбери ПК, коммутатор или маршрутизатор.'
  const t=session(v,n),target=net.state.nodes.find(x=>x.type==='camera')||net.state.nodes.find(x=>x!==n)
  const samples=['help',n.type==='pc'?'ipconfig':'/interface print stats',...(target?['ping '+target.name,'test '+target.name]:[])]
  return `<div class="net-tools">Подставить ${samples.map(c=>btn('sample:'+c,c)).join('')}</div>
  <div class="lan-shell"><pre id="net-output" role="log" tabindex="0">${esc(t.lines.join('\n\n')||'Терминал LANW · help покажет доступные команды.\n↑ и ↓ листают историю этого устройства.')}</pre>
  <form id="net-form"><label for="net-input">${esc(n.name)} ›</label><input id="net-input" maxlength="160" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Команда" value="${esc(t.draft)}"><button type="submit">Выполнить</button></form></div>
  <small>ping проверяет ответы в учебной сети /24. test передаёт 6 000 кадров Ethernet. Внешние адреса недоступны.</small>
  <details><summary>Адреса стенда</summary>${net.state.nodes.map(x=>esc(LanOps.identity(x))).join('<br>')}</details>`
 }
 function logs(net,v){
  const all=LanOps.events(net)
  if(!net.state.nodes.some(x=>x.id===v.filter))v.filter=''
  const rows=all.filter(e=>(!v.kind||v.kind===e.k)&&(!v.filter||e.ids.includes(v.filter))).reverse()
  return `<div class="net-tools"><b>События модели · ${rows.length}</b>
   <select aria-label="Фильтр по узлу" id="net-filter">${options([['','Все устройства'],...net.state.nodes.map(x=>[x.id,x.name])],v.filter)}</select>
   <select aria-label="Тип события" id="net-kind">${options([['','Все типы'],...Object.entries(kinds)],v.kind)}</select>
   ${btn('all','Сбросить фильтры')}</div>
   <small>Время стенда · сначала новые · хранятся последние 200 событий</small>
   <div class="lan-scroll" tabindex="0">${rows.map(e=>`<div class="lan-event"><time>${esc(LanOps.stamp(e.time))}</time><b class="${e.k==='error'?'bad':''}">${kinds[e.k]}</b><span>${esc(e.text)}</span></div>`).join('')||'По этим фильтрам событий нет.'}</div>`
 }
 // Выбор содержимого панели по вкладке и состоянию редактора.
 function render(net,n,s,v){
  if(v.tab==='logs')return logs(net,v)
  if(!n)return 'Добавь устройство на вкладке «Топология».'
  return `<div class="net-tools"><select aria-label="Рабочее устройство" id="net-device">${options(net.state.nodes.map(x=>[x.id,LanOps.identity(x)]),n.id)}</select>${esc(LanCore.types.get(n.type).label)}${s.port?' · '+esc(net.port(s.port).name):''}</div>`+
   (v.tab==='cli'?cli(net,n,v):manage(net,n,s,v))
 }
 return {create,session,nav,render,tabs}
})()
