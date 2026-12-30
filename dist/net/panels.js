// Вкладки содержат только представление и локальные настройки.
// Команды меняют тот же экземпляр сети, который рисует редактор.
const LanPanels=(()=>{
 const {esc}=LanDiagram
 const tabs={map:'Топология',manage:'Интерфейс',cli:'Терминал',logs:'Журналы'}
 const kinds={config:'Настройки',link:'Линии',frames:'Трафик',error:'Ошибки FCS',test:'Проверки'}
 const btn=(act,text,on=false)=>`<button type="button" data-act="${esc(act)}" class="${on?'current':''}">${esc(text)}</button>`
 const options=(pairs,v)=>pairs.map(([id,text])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(text)}</option>`).join('')
 const pages=LanMenu.titles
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
  const tabs=LanOps.managed(n)?`<details class="lan-interface-tabs"><summary>Вкладки Interfaces</summary><div class="net-tools">${LanMenu.interfaceTabs.map(t=>'<button type="button" disabled>'+esc(t)+' · урок '+LanMenu.pending('Interfaces / '+t).lessons[0]+LanMenu.clock+'</button>').join('')}</div></details>`:''
  return `${tabs}<div class="net-tools port-actions">${actions}</div><div class="lan-scroll" tabindex="0"><table><thead><tr><th>Порт</th><th>Состояние</th><th>Мбит/с</th><th>RX</th><th>TX</th><th>FCS</th><th>Сосед</th></tr></thead><tbody>${rows}</tbody></table></div>`
 }
 function manage(net,n,s,v){
  // У конечных устройств сохраняем просмотр и диагностику без меню маршрутизатора.
  const menu=LanOps.managed(n)?LanMenu.render(v.page):'<div class="lan-endpoint">'+btn('page:ports','Interfaces')+btn('page:ip','IP')+btn('page:identity','Имя')+(n.type==='camera'?'':btn('tab:cli','Terminal'))+btn('journal','Log')+'</div>'
  const targets=net.state.nodes.filter(t=>t!==n&&LanOps.address(t))
  const ping=targets.length?`<div class="net-tools"><select id="net-ping" aria-label="Получатель Ping">${options(targets.map(t=>[t.id,LanOps.identity(t)]),v.target)}</select>${btn('ping','Запустить Ping')}</div><pre id="net-echo" role="log" class="lan-echo">${esc(v.reply||'Выбери узел учебной сети.')}</pre>`:'Добавь второй узел в топологию.'
  const brand=($('brand')?.innerHTML||'LANW').replace(/<defs>[\s\S]*?<\/defs>/,'')
  const content=v.page==='ping'?ping:v.page==='ports'?ports(net,n,s):v.page==='ip'?
    esc(LanOps.identity(n))+' · '+(n.type==='switch'?'bridge':'ether1')+' · Только чтение':
    esc(n.name)+' · '+esc(LanCore.types.get(n.type).label)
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
 function render(net,n,s,v){
  if(v.tab==='logs')return logs(net,v)
  if(!n)return 'Добавь устройство на вкладке «Топология».'
  return `<div class="net-tools"><select aria-label="Рабочее устройство" id="net-device">${options(net.state.nodes.map(x=>[x.id,LanOps.identity(x)]),n.id)}</select>${esc(LanCore.types.get(n.type).label)}${s.port?' · '+esc(net.port(s.port).name):''}</div>`+
   (v.tab==='cli'?cli(net,n,v):manage(net,n,s,v))
 }
 return {create,session,nav,render,tabs}
})()
