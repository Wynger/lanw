// Общая карта курса. У старых упражнений и нового стенда разные обработчики,
// но одни и те же названия разделов и иконки.
const LanMenu=(()=>{
const split=s=>s.split('|')
const menu=split('WiFi|Interfaces|WireGuard|PPP|Bridge|Switch|Mesh|IP|IPv6|MPLS|Routing|System|Queues|Dot1X|Files|Log|RADIUS|Tools|Partition|Make Supout.rif')
// План разработки. При подготовке урока сначала проверяем его зависимости.
// Названия окон на стенде и в каталоге получаются из одного списка.
const planned=[
 {name:'Сервер RADIUS',lessons:[176,177,180,182,183,216,223],group:'RADIUS',label:'Server'},
 {name:'Windows Server NPS',lessons:[178,179,183,217,219,223],group:'RADIUS',label:'Windows NPS'},
 {name:'Active Directory · пользователи и группы',lessons:[179,181,221,223],group:'RADIUS',label:'Active Directory'},
 {name:'Настройки RADIUS в LANW',lessons:[180,181,183,194,205,219,228],group:'RADIUS',label:'Client'},
 {name:'Обмен запросами RADIUS',lessons:[177,180,183,216,217],group:'RADIUS',label:'Request Flow'},
 {name:'Журнал входов и отказов',lessons:[180,181,183,222,223,308],group:'RADIUS',label:'Access Log'},
 {name:'Dot1X · контроль порта',lessons:[216,220,222,223,300],group:'Dot1X',label:'Authenticator'},
 {name:'Клиент 802.1X и EAP',lessons:[216,217,219,220],group:'Dot1X',label:'Supplicant'},
 {name:'Выдача и проверка сертификатов',lessons:[218,219,223],group:'Dot1X',label:'Certificates'},
 {name:'Динамическое назначение VLAN',lessons:[221,222,223],group:'Dot1X',label:'Dynamic VLAN'}
]
const pending=path=>path==='System / Users / AAA'?{name:'Доступ через RADIUS',lessons:[181]}:planned.find(t=>t.group+' / '+t.label===path)
const branches={
...Object.fromEntries(['RADIUS','Dot1X'].map(g=>[g,planned.filter(t=>t.group===g).map(t=>t.label).join('|')])),
Switch:'Switch|Port|VLAN|Rule|Host',
IP:'ARP|Accounting|Addresses|Cloud|DHCP Client|DHCP Relay|DHCP Server|DNS|Firewall|Hotspot|IPsec|Kid Control|Neighbors|Packing|Pool|Routes|SMB|SNMP|Services|Settings|Socks|TFTP|Traffic Flow|UPnP|Web Proxy',
IPv6:'Addresses|DHCP Client|DHCP Relay|DHCP Server|Firewall|ND|Neighbors|Pool|Routes|Settings',
MPLS:'MPLS|LDP|Traffic Eng',
Routing:'BFD|BGP|Filters|IGMP Proxy|IS-IS|OSPF|PIM SM|RIP|ROA|Routes|Rules|Settings|Tables|VRF',
System:'Certificates|Clock|Console|Disks|Health|History|Identity|LEDs|License|Logging|NTP Client|NTP Server|Note|Packages|Password|Ports|Reboot|Reset Configuration|Resources|RouterBOARD|Scheduler|Scripts|Shutdown|Special Login|Users|Watchdog',
Tools:'Bandwidth Server|Bandwidth Test|E-mail|Flood Ping|Graphing|IP Scan|MAC Server|Netwatch|Packet Sniffer|Ping|Ping Speed|Profile|RoMON|SMS|Speed Test|Telnet|Torch|Traceroute|Traffic Monitor|Wake on LAN'}
const paths={Terminal:'M3 5h18v14H3zM6 9l3 3-3 3m6 0h5',Search:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6',WiFi:'M2 8Q12 -1 22 8M5 11Q12 5 19 11M8 14Q12 10 16 14M12 16v5M6 21h12',Interfaces:'M2 5h20v13H2zM6 9h6v5H6zM16 9h2M16 13h2M5 18v3M19 18v3',WireGuard:'M12 2l9 4v6q0 6-9 10Q3 18 3 12V6zM8 8h8v6h-3v3h-2v-3H8z',PPP:'M2 3h15v12H2zM7 16v5h15V9h-4M6 7h7M6 11h3',Bridge:'M3 19V5M21 19V5M3 7q9 12 18 0M3 16h18M8 12v4M16 12v4',Switch:'M2 4h20v6H2zM5 13v7M10 13v7M15 13v7M20 13v7',Mesh:'M4 4L20 9L11 21ZM4 4l1 12 6 5M5 16l15-7',MPLS:'M3 12L13 2h8v8L11 20zM16 6h1M6 18l-3 3',Routing:'M3 5h4l10 14h4M3 19h4L17 5h4M18 2l3 3-3 3M18 16l3 3-3 3',System:'M10 2h4l1 3 3 1 3-1 2 4-3 2v3l2 2-2 3-3-1-3 2v2h-4l-1-3-3-1-2 1-3-4 3-2v-3L1 8l2-3 3 1 3-1zM12 8a4 4 0 1 1 0 8 4 4 0 1 1 0-8',Queues:'M2 18a10 10 0 1 1 20 0zM12 16l5-8M6 14l-2-1M8 9L7 7M12 8V5',Files:'M2 5h8l2 3h9v3M2 5v15h18l3-9H5L2 20',Log:'M4 3h16v18H4zM8 8h8M8 12h8M8 16h5',Tools:'M19 3q-8-2-8 7L3 18l3 3 8-8q8 0 7-8l-5 5-3-3z',Partition:'M12 2a10 10 0 1 0 10 10H12ZM15 2v7h7Q21 3 15 2Z',RADIUS:'M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M2 21q0-8 8-8M20 13a4 4 0 1 0-5 6L20 14M15 19l-3 3'}
function icon(n){return n==='IP'||n==='IPv6'?'<b class="ipr">'+(n==='IP'?'v4':'v6')+'</b>':'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[n]||paths.WireGuard)+'"/></svg>'}

 // Вкладки окон, которые разбираются позднее, доступны для изучения пути.
 // Чтобы подключить новый экран, добавь действие по полному пути в actions.
 const sections={
  ...branches,
  WiFi:'WiFi|Registration|Configuration|Security|Channel|Datapath|Steering|Provisioning|Remote CAP|CAPsMAN|CAP',
  Wireless:'WiFi Interfaces|Security Profiles|Registration|Channels|Access List',
  CAPsMAN:'CAP Interface|Configuration|Security Cfg.|Channels|Datapaths|Provisioning|Remote CAP|Registration Table|Manager',
  WireGuard:'WireGuard|Peers',
  Bridge:'Bridge|Ports|VLANs|Hosts|MDB|Filters|NAT|Settings',
  Queues:'Simple Queues|Queue Tree|Queue Types|Interface Queues',
  PPP:'Interface|Profiles|Secrets|Active Connections',
  'IP / Firewall':'Filter Rules|NAT|Mangle|Raw|Service Ports|Connections|Address Lists|Layer7 Protocols',
  'IPv6 / Firewall':'Filter Rules|Mangle|Raw|Connections|Address Lists',
  'IP / IPsec':'Peers|Identities|Profiles|Proposals|Policies|Installed SAs|Active Peers',
  'IP / DHCP Server':'DHCP|Networks|Leases|Options',
  'Routing / OSPF':'Instances|Areas|Interface Templates|Interfaces|Neighbors',
  'Routing / BGP':'Connections|Templates|Sessions',
  'System / Users':'Users|Groups|AAA|Active Users|SSH Keys',
  'Tools / MAC Server':'MAC Telnet|MAC WinBox|MAC Ping'
 }
 const roots=[...menu,'Terminal']
 roots.splice(1,0,'Wireless','CAPsMAN')
 const actions={
  Interfaces:'page:ports','IP / Addresses':'page:ip','System / Identity':'page:identity',
  Log:'journal',Terminal:'tab:cli','Tools / Ping':'page:ping'
 }
 const titles=Object.fromEntries(Object.entries(actions).filter(([,v])=>v.startsWith('page:')).map(([path,v])=>[v.slice(5),path.replaceAll(' / ',' → ')]))
 const children=path=>path?split(sections[path]).map(t=>path+' / '+t):roots
 const walk=path=>children(path).flatMap(p=>sections[p]?[p,...walk(p)]:[p])
 // Вкладки Interfaces показываются внутри окна портов.
 const interfaceTabs=split('Ethernet|VLAN|Bonding|VRRP|EoIP Tunnel|GRE Tunnel|Interface List')
 const all=[...walk(''),...interfaceTabs.map(name=>'Interfaces / '+name)]
 const compact=s=>s.toLowerCase().replace(/[^a-zа-яё0-9]/g,'')
 function search(q){
  const words=q.toLowerCase().replace('радиус','radius').split(/[\s/→]+/).map(compact).filter(Boolean)
  if(!words.length)return []
  return all.filter(path=>words.every(w=>compact(path+' '+(pending(path)?.name||'')).includes(w))).sort((a,b)=>Number(!!actions[b])-Number(!!actions[a]))
 }
 // Иконка следует цвету подписи. Текст доступен при наведении и для экранного диктора.
 const clock='<svg class="lan-clock" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" role="img" aria-label="В разработке"><title>В разработке</title><circle cx="10" cy="10" r="8"/><path d="M10 5.5V10l3 2"/></svg>'
 function roadmap(){
  return `<details class="future-labs"><summary>${clock} В разработке · RADIUS и 802.1X</summary>
   <div>${planned.map(t=>`<button type="button" disabled><span>${t.name}<small>С урока ${t.lessons[0]}</small></span>${clock}</button>`).join('')}</div></details>`
 }
 function item(path,page,full=false){
  const branch=Object.hasOwn(sections,path),active=titles[page]?.replaceAll(' → ',' / ')
  const selected=path===active||active?.startsWith(path+' / ')
  const name=path.split(' / ').at(-1)
  const attr=branch?'data-branch="'+path+'" aria-expanded="false" aria-controls="lan-fly"':actions[path]?'data-act="'+actions[path]+'"':'disabled'
  const future=pending(path)
  const text=full?path.replaceAll(' / ',' → '):name
  return `<button type="button" ${attr} class="${selected?'current':''}" ${path===active?'aria-current="page"':''}>
   ${!full&&!path.includes('/')?icon(name):''}<span>${text}${future?'<small>Урок '+future.lessons[0]+'</small>':''}</span>${branch?'<b aria-hidden="true">›</b>':!actions[path]?clock:''}</button>`
 }
 function render(page){
  return `<div role="group" class="lan-menu" aria-label="Разделы LANW">
   <button type="button" class="lan-toggle" aria-controls="lan-list" aria-expanded="false">☰ Меню</button>
   <div id="lan-list"><input type="search" aria-label="Поиск по меню LANW" placeholder="Поиск по меню" autocomplete="off">
   <div class="lan-items">${roots.map(p=>item(p,page)).join('')}</div></div>
   <div id="lan-fly" hidden></div></div>`
 }
 // Переключение подменю не перерисовывает сеть и не меняет попытку.
 function mount(pane,page){
  const rail=pane.querySelector('.lan-menu')
  if(!rail?.querySelector)return
  const list=rail.querySelector('.lan-items'),input=rail.querySelector('input'),fly=rail.querySelector('#lan-fly'),toggle=rail.querySelector('.lan-toggle')
  const rows=list.innerHTML
  let anchor=null,path=''
  function close(focus=false){
   fly.hidden=true;path='';list.inert=false
   anchor?.setAttribute('aria-expanded','false')
   if(focus)anchor?.focus()
   anchor=null
  }
  function mobile(open){
   rail.classList.toggle('expanded',open);toggle.setAttribute('aria-expanded',String(open))
   if(open)input.focus()
   else close()
  }
  function show(p,trigger){
   if(trigger){close();anchor=trigger;anchor.setAttribute('aria-expanded','true')}
   path=p
   fly.innerHTML=`<div class="lan-fly-head"><button type="button" data-back aria-label="Назад">‹</button><strong>${path.replaceAll(' / ',' → ')}</strong><button type="button" data-close aria-label="Закрыть подменю">×</button></div>
    <div class="lan-options">${children(path).map(k=>item(k,page)).join('')}</div>`
   fly.hidden=false
   list.inert=toggle.getClientRects().length>0
   const y=anchor.getBoundingClientRect().top-rail.getBoundingClientRect().top
   fly.style.top=Math.max(0,Math.min(y,rail.clientHeight-fly.offsetHeight))+'px'
   const first=fly.querySelector('.lan-options button:not(:disabled)')||fly.querySelector('[data-back]')
   first.focus({preventScroll:true})
   if(first.parentElement.classList.contains('lan-options'))first.parentElement.scrollTop=Math.max(0,first.offsetTop-first.parentElement.offsetTop-8)
  }
  function back(){
   const parent=path.split(' / ').slice(0,-1).join(' / ')
   if(parent&&list.contains(anchor)&&anchor.dataset.branch!==path)show(parent)
   else close(true)
  }
  rail.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b===toggle)return mobile(!rail.classList.contains('expanded'))
   if('back' in b.dataset)return back()
   if('close' in b.dataset)return close(true)
   if(b.dataset.branch){
    if(b===anchor)return close(true)
    show(b.dataset.branch,list.contains(b)?b:null)
   }
  }
  input.oninput=()=>{
   close()
   list.innerHTML=input.value.trim()?search(input.value).map(k=>item(k,page,true)).join('')||'<small>Ничего не найдено</small>':rows
   list.scrollTop=0
  }
  rail.onkeydown=e=>{
   const b=e.target.closest('button')
   if(e.key==='Escape'){
    if(path)close(true)
    else if(input.value){input.value='';input.oninput();input.focus()}
    else if(rail.classList.contains('expanded')){mobile(false);toggle.focus()}
    else return
   }else if(e.key==='ArrowLeft'&&path)back()
   else if(e.key==='ArrowRight'&&b?.dataset.branch)b.click()
   else if(['ArrowUp','ArrowDown'].includes(e.key)){
    const choices=[...(path?fly:list).querySelectorAll('button:not(:disabled)')]
    const i=choices.indexOf(b)
    if(choices.length){
     const next=e.key==='ArrowDown'?i+1:i<0?choices.length-1:i-1
     choices[(next+choices.length)%choices.length].focus()
    }
   }else return
   e.preventDefault();e.stopPropagation()
  }
  const outside=e=>{if(!rail.contains(e.target))mobile(false)}
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside)}
 }
 return {planned,pending,roadmap,clock,menu,branches,split,icon,titles,interfaceTabs,render,mount,search,children,actions}
})()
