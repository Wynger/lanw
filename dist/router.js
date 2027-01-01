// Оболочка учебного интерфейса RouterOS/WinBox. Общий каталог разделов — net/menu.js, модель сети — net/core.js.
// Оболочка первых уроков использует общий каталог разделов LANW.
const RouterLab=(()=>{
const {menu,branches,icon,split}=LanMenu
let skin='Интерфейс',page='',branch='',picked=false,switching=false
// Сбрасывает состояние представления, не меняя зачёт урока.
function resetView(){
 if(!switching){page='';branch='';skin='Интерфейс';picked=false}
 switching=false
}
const pages=new Map()
// Регистрирует дополнительные учебные страницы интерфейса.
function register(path,render){pages.set(path,render)}
const rows=[['Uptime','1d 03:24:11'],['Free Memory','196.2 MiB'],['Total Memory','256.0 MiB'],['CPU','MIPS 1004Kc V2.15'],['CPU Count','4'],['CPU Frequency','880 MHz'],['CPU Load','3%'],['Free HDD Space','4.1 MiB'],['Total HDD Space','16.0 MiB'],['Write Sect. Since Reboot','1 246'],['Write Sect. Total','86 531'],['Bad Blocks','0%'],['Architecture Name','mmips'],['Board Name','hEX'],['Version','7.16.2 (stable)'],['Build Time','2024-11-26 13:15:20'],['Factory Software','6.48.6']]
const ports=[
 ['R','ether1','Ethernet','GW · Офис','2.1 Mbps','0.3 Mbps'],
 ['R','ether2','Ethernet','CAM-01','41 kbps','4.1 Mbps'],
 ['R','ether3','Ethernet','CAM-02','36 kbps','3.7 Mbps'],
 ['R','ether4','Ethernet','AP-01 · Ряд 7','0.3 Mbps','2.1 Mbps'],
 ['R','ether5','Ethernet','PC · Охрана','7.8 Mbps','77 kbps']
]
const portOK='Верно! Точка AP-01 подключена к ether4. На остальных портах тоже есть связь. Отличить линию помог проверенный комментарий.'
const cells=arr=>arr.map(x=>'<span>'+x+'</span>').join('')
const fishPorts=ports.map((r,i)=>[...r.slice(0,3),['GW','FEED-01','CAM-02','CAM-03','PC'][i],...r.slice(4)])
const board=[['RouterBOARD','yes'],['Model','RB750Gr3'],['Firmware Type','mt7621L'],['Factory Firmware','6.48.6'],['Current Firmware','7.14.3'],['Upgrade Firmware','7.16.2']]
register('System / RouterBOARD',()=>current===2?'<div class="rlrows">'+board.map(([k,v],i)=>'<button data-boot="'+i+'" class="'+(current===2&&picked&&i===4?'correct':'')+'"><span>'+k+'</span><b>'+v+'</b></button>').join('')+'</div>':'<p>Model　<b>RB750Gr3</b></p><p>Current Firmware　<b>7.16.2</b></p><p>Здесь показана прошивка загрузчика RouterBOOT. Установленную версию RouterOS ищи в Resources.</p>')
register('Interfaces',()=>current===2?'<p>Для проверки версий открой System → RouterBOARD или System → Resources.</p>':current?`<div class="ports1">
<div class="portHead">${cells(['','Name','Type','Comment','Tx','Rx'])}</div>
${(current===3?fishPorts:ports).map((r,i)=>'<button data-port="'+i+'" class="'+(picked&&i===3?'correct':'')+'">'+cells(r)+'</button>').join('')}
<small>5 items · R - Running · Tx - передача · Rx - приём</small>
${current===3?'<p>Карта · LAB-003 · порт 4 · CAM-03</p>':'<p>На стенде пять портов hEX объединены в мост. Здесь он работает как коммутатор. Отдельный маршрутизатор подключён к линии GW.</p>'}</div>`:'<p>Для этого задания открой System → Resources.</p>')
register('System / Resources',()=>'<div class="rlrows">'+rows.map(([k,v],i)=>'<button data-row="'+i+'" class="'+(!current&&k==='Version'&&picked?'correct':'')+'"><span>'+k+'</span><b>'+v+'</b></button>').join('')+'</div>')
register('System / Identity',()=>'<p>Identity　<b>LAB-'+pad(current)+'</b></p><p>Имя устройства в сети. Его выбирает администратор.</p>')
function rail(){return menu.map(n=>LanMenu.pending(n)&&!LanMenu.exercises[n]?menuButton(n):'<button data-nav="'+n+'" '+(branches[n]?'aria-expanded="'+(branch===n)+'"':'')+' class="'+(branch===n||page.split(' / ')[0]===n?'sel':'')+'">'+icon(n)+n+(branches[n]?'<span>'+(branch===n?'‹':'›')+'</span>':'')+'</button>').join('')}
// Формирует вид интерфейса, меню, порты и рабочую область.
function render(){

 return `<div class="rlintro"><h2>${current>1?extraLessons[current].title:current?'Куда подключена точка доступа?':'Где посмотреть версию RouterOS?'}</h2><div class="rlswitch">${['Интерфейс','WebFig'].map(n=>'<button data-mode="'+n+'" aria-pressed="'+(skin===n)+'">'+n+'</button>').join('')}</div></div>
 <p>${skin==='Интерфейс'?'Учебная панель LANW для настройки RouterOS.':'WebFig - веб-интерфейс RouterOS в браузере.'} ${current>1?extraLessons[current].guide:current?'Ты на коммутаторе теплицы. Открой <b>Interfaces</b> (интерфейсы) и выбери строку порта, к которому подключена точка <b>AP-01</b>. Монтажник сверил кабели и подписал их в <b>Comment</b>.':'Открой <b>System</b> (система), затем <b>Resources</b> (ресурсы). Нажми на строку с установленной версией системы.'}</p>
 <div id="rl" class="${skin==='WebFig'?'web':'box'} ${page?'showpage':''}">
 <div class="rltop"><strong>LANW · ${skin}</strong><span>LAB-${pad(current)}</span></div>
 <div class="rlbar"><button data-menu>☰ Меню</button><span>admin@192.0.2.1</span><span>Учебная среда</span></div>
 <div class="rlbody"><div class="rlrail"><label>${icon('Search')}<input type="search" placeholder="Search" aria-label="Поиск по меню"></label><div class="rlitems">${rail()}</div></div>
 <div class="rldesk"></div><div class="rlpopup" hidden></div></div>
 <div class="rlstatus">LAB-${pad(current)}　 ·　 ${skin} <span>CPU 3%　 ·　 196.2 MiB free</span></div></div>
 <aside id="feedback" role="status">${picked?current>1?extraLessons[current].ok:current?portOK:'Верно! Version - установленная версия RouterOS. Board Name - модель платы.':'Это отдельная учебная модель с примерными данными. Состав меню зависит от устройства, версии и пакетов. Подключения к роутеру нет.'}</aside>`
}
// В дополнительном стенде будущие пункты также доступны только для просмотра.
function menuButton(p,search=false){
 const future=LanMenu.pending(p),label=search?p:p.split(' / ').pop()
 if(future&&!LanMenu.exercises[p])return '<button disabled title="Урок '+future.lessons[0]+'">'+label+LanMenu.clock+'</button>'
 return '<button '+(branches[p]?'data-nav':'data-path')+'="'+p+'">'+label+'</button>'
}
function mount(){
 let host=$('rl'),desk=host.querySelector('.rldesk'),pop=host.querySelector('.rlpopup'),items=host.querySelector('.rlitems'),input=host.querySelector('input')
 const buttons=a=>a.map(p=>menuButton(p)).join('')
 const draw=()=>{desk.innerHTML=page?`<section class="rlwindow"><div class="rltitle">${icon(page.split(' / ')[0])} ${page}<button aria-label="Закрыть окно" data-close>×</button></div><div class="rlcontent">${bench456[current]?benchView(current,page,picked):pages.has(page)?pages.get(page)():'<p>Этот раздел пока доступен только в меню.</p><p>Для задания открой '+(current===2?'System → RouterBOARD':current?'Interfaces':'System → Resources')+'.</p>'}</div></section>`:'<div class="rlblank" aria-hidden="true"></div>'
  // Берём форму очков из шапки. Одноцветный контур задаётся только в тренажёре.
  if(!page){
   const mark=desk.querySelector('.rlblank')
   mark.innerHTML=$('brand').innerHTML
   mark.querySelector('defs')?.remove?.()
  }
  desk.scrollTop=0
 }
 function hide(){pop.hidden=true;branch='';items.innerHTML=rail();input.value=''}
 function menuOpen(){host.classList.remove('showpage');hide()}
 function show(n){
 branch=n;items.innerHTML=rail();pop.hidden=false;pop.innerHTML='<div class="rlpophead"><b>'+n+'</b><button data-back aria-label="Закрыть подменю">×</button></div><div class="rlgrid">'+buttons(split(branches[n]).map(x=>n+' / '+x))+'</div>'
 const b=items.querySelector('[data-nav="'+n+'"]')
 pop.style.top=Math.max(0,Math.min(b.getBoundingClientRect().top-host.querySelector('.rlbody').getBoundingClientRect().top,host.querySelector('.rlbody').clientHeight-pop.offsetHeight-3))+'px'
 pop.scrollTop=0
 if((!current||[2,4,5,7].includes(current))&&n==='System'||current===9&&n==='IP'){z.inspect=Math.max(1,z.inspect);keep()}
 }
 // Открывает выбранную страницу и обновляет состояние учебного окна.
 function open(p){hide();page=p;host.classList.add('showpage');if(current===6&&p==='Bridge'||current===9&&p==='IP / Firewall'){z.inspect=Math.max(1,z.inspect);keep()}if(bench456[current]?p===bench456[current].path:(!current&&p==='System / Resources')||(current===2?p==='System / RouterBOARD':current&&p==='Interfaces')){z.inspect=Math.max(2,z.inspect);keep()}draw()}
 input.oninput=()=>{let q=input.value.trim().toLowerCase();branch='';pop.hidden=true;items.innerHTML=q?menu.flatMap(n=>[n,...(branches[n]?split(branches[n]).map(p=>n+' / '+p):[])]).filter(x=>x.toLowerCase().includes(q)) .map(p=>menuButton(p,true)).join('')||'<small>Нет совпадений</small>':rail()}
 host.onclick=e=>{
 let b=e.target.closest('button')
 if(!b){if(!pop.contains(e.target)&&e.target!==input)hide();return}
 let d=b.dataset
 if('menu'in d||'back'in d)return menuOpen()
 if('close'in d){page='';menuOpen();draw();return}
 if(d.nav){input.value='';if(!branches[d.nav])return open(d.nav);if(branch===d.nav)return hide();show(d.nav);return}
 if(d.path)return open(d.path)
 if(d.inspect!==undefined&&bench456[current]){
  const t=bench456[current],ok=page===t.path&&+d.inspect===t.target
  if(ok){picked=true;z.inspect=3;keep();b.classList.add('correct')}
  say(ok?extraLessons[current].ok:t.miss)
  $('feedback').scrollIntoView({block:'nearest'});return
 }
 if(d.boot!==undefined){
 if(current!==2)return say('В этом окне показана плата и её загрузчик. Вернись к заданию выше.')
 if(+d.boot===4){picked=true;z.inspect=3;keep();b.classList.add('correct');say(extraLessons[2].ok)}
 else say(['Это признак наличия платы.','Это модель платы.','Это тип прошивки.','Это заводская версия.','','Это доступная версия. Она ещё не используется.'][+d.boot]+' Найди действующий загрузчик.')
 $('feedback').scrollIntoView({block:'nearest'});return
 }
 if(d.row!==undefined&&current===2)return say('Здесь Version показывает RouterOS. Чтобы проверить загрузчик, открой System → RouterBOARD.')
 if(d.port!==undefined&&current){
 const ok=+d.port===3
 if(ok){picked=true;z.inspect=3;keep();b.classList.add('correct')}
 say(current===3?(ok?extraLessons[3].ok:'Здесь '+fishPorts[+d.port][3]+'. Сверь имя и комментарий с картой.'):ok?portOK:'На этой линии '+ports[+d.port][3]+'. Флаг R показывает наличие соединения. Найди в комментарии имя точки AP-01.')
 $('feedback').scrollIntoView({block:'nearest'});return
 }
 if(d.row!==undefined){hide();if(current){say('Здесь параметры самого устройства. Список портов открой в Interfaces.');return}let k=rows[+d.row][0],good=k==='Version';if(good){picked=true;z.inspect=3;keep();b.classList.add('correct')}
 say(good?'Верно! На стенде установлена RouterOS 7.16.2. Board Name показывает модель hEX. Можно переходить к практике.':({'Board Name':'Это модель устройства. При обновлении RouterOS модель не меняется.','Factory Software':'Это заводская версия. После обновления она может отличаться от установленной.','Build Time':'Это время сборки программы.'}[k]||'Это другой параметр.')+' Найди строку Version.');$('feedback').scrollIntoView({block:'nearest'});return}
 }
 host.onkeydown=e=>{if(e.key==='Escape'){hide();input.focus()}}
 host.parentElement.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{switching=true;skin=b.dataset.mode
 if(host.closest('#extra-interface')){
  const area=host.parentElement
  resetView();area.innerHTML=render();mount()
 }else lesson(current,3)})
 draw();if(branch)show(branch)
}
return {resetView,render,mount,register,context:()=>skin+' · '+(branch||page||'Меню')}
})()
