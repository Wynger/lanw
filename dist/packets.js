// Уроки 040–043: учебный анализ кадров. Детерминированная запись, а не
// захват производственной сети. Один адаптер используется уроком и Practice.
// Поля кадров и кэш вычисляются из действий; эталон нельзя сдать без наблюдений.
;(()=>{
 const A='192.168.10.11',B='192.168.10.22',C='192.168.20.33',G='192.168.10.1',D='192.168.10.44'
 const ma='02:00:00:00:10:11',mb='02:00:00:00:10:22',mg='02:00:00:00:10:01',mc='02:00:00:00:20:33',md='02:00:00:00:10:44',bc='ff:ff:ff:ff:ff:ff'
 const arp=(op,ip,mac,target,tmac)=>({proto:'ARP',src:ip,dst:target,smac:mac,dmac:op===1?bc:tmac,op,info:op===1?'Who has '+target+'? Tell '+ip:ip+' is at '+mac})
 const ip=(src,dst,smac,dmac,proto='ICMP',info='Echo request')=>({proto,src,dst,smac,dmac,info})
 const exchange=(target,mac)=>[arp(1,A,ma,target),arp(2,target,mac,A,ma),ip(A,target,ma,mac),ip(target,A,mac,ma,'ICMP','Echo reply')]
 const capture=[ip(D,A,md,ma,'ICMP','Фоновый echo request'),...exchange(B,mb),ip(A,D,ma,md,'UDP','Данные датчика'),ip(D,A,md,ma,'UDP','Ответ датчика')].map((r,i)=>({...r,no:i+1}))
 const esc=Study.esc
 // Поддерживается ограниченный синтаксис реальных display filters; неизвестные
 // выражения явно отклоняются. Исходный захват при фильтрации неизменен.
 function filter(rows,f){
  f=f.trim()
  if(!f)return rows
  if(/^(arp|icmp|tcp|udp)$/i.test(f))return rows.filter(r=>r.proto.toLowerCase()===f.toLowerCase())
  const parts=f.split(/\s*&&\s*/)
  const vals=parts.map(p=>/^ip\.addr\s*==\s*(\d{1,3}(?:\.\d{1,3}){3})$/.exec(p))
  if(vals.every(x=>x&&x[1].split('.').every(n=>+n<=255)))return rows.filter(r=>r.proto!=='ARP'&&vals.every(x=>r.src===x[1]||r.dst===x[1]))
  return null
 }
 const btn=(op,t,disabled=false)=>'<button '+(disabled?'disabled ':'')+'onclick="Template.labAction(\''+op+'\')">'+t+'</button>'
 const table=(rows,selected=-1,clickable=false)=>'<div class="packet-scroll"><table class="packet-table"><thead><tr><th>№</th><th>Источник</th><th>Назначение</th><th>Протокол</th><th>Описание</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(i===selected?'packet-selected':'')+'"><td>'+(clickable?btn('row:'+i,r.no??i+1):r.no??i+1)+'</td><td>'+r.src+'</td><td>'+r.dst+'</td><td>'+r.proto+'</td><td>'+r.info+'</td></tr>').join('')+'</tbody></table></div>'
 const details=r=>r?'<div class="study-bench"><strong>Поля кадра</strong><p>Ethernet source: '+r.smac+'<br>Ethernet destination: '+r.dmac+'</p><p>'+(r.op?'ARP opcode: '+r.op+' · Sender IP: '+r.src+' · Target IP: '+r.dst:'IPv4 source: '+r.src+' · IPv4 destination: '+r.dst)+'</p></div>':'<p>Выбери строку для просмотра полей.</p>'
 const select=(label,op,items,value)=>'<label>'+label+'<select onchange="Template.labAction(\''+op+':\'+this.value)"><option value="-1">Выбери</option>'+items.map((v,i)=>'<option value="'+i+'" '+(i===value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
 const pcap=(n)=>'<p class="study-bench">Проверь отдельно в установленном Wireshark: '+(n===42?'<a href="lab042-cold.pcap" download>Холодный захват (PCAP)</a> · <a href="lab042-warm.pcap" download>Тёплый захват (PCAP)</a>':'<a href="lab0'+n+'.pcap" download>Скачать учебную запись (PCAP)</a>')+'. Открой через File → Open, файл не содержит производственных данных.</p>'
 const shell=(name,body,done,n)=>'<div class="packet-lab"><div class="label">LANW · модель сетевого анализа</div><h3>'+name+'</h3><p>Синтетические кадры из изолированной учебной сети. Захват реального трафика не производится.</p>'+body+pcap(n)+(done?'':'<p>'+btn('reset','Начать заново')+'</p>')+'</div>'
 const fail=message=>({pass:false,message}),ok=message=>({message})
 const bounded=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi
 // 040: выбор интерфейса, применение фильтра, возврат к полному захвату.
 const lab40={
  init:()=>({port:-1,started:false,f:'',selected:-1,matched:false,restored:false}),
  valid(x){return x&&bounded(x.port,-1,1)&&typeof x.started==='boolean'&&typeof x.f==='string'&&x.f.length<=150&&bounded(x.selected,-1,6)&&typeof x.matched==='boolean'&&typeof x.restored==='boolean'&&(!x.matched||x.started&&x.port===0)&&(!x.restored||x.matched&&x.f==='')},
  apply(x,op){
   if(op==='reset'){Object.assign(x,this.init());return {}}
   if(!this.valid(x))return fail('Состояние не распознано')
   if(op==='check')return x.matched&&x.restored?{pass:true,message:'Диалог отфильтрован, исходная запись восстановлена.'}:fail('Сначала выдели оба направления диалога, затем очисти фильтр.')
   if(/^port:[01]$/.test(op)&&!x.started)x.port=+op.slice(-1)
   if(op==='capture'&&x.port>=0){x.started=true;x.f='';x.selected=-1;return ok(x.port===0?'Запись открыта: 7 кадров.':'На служебном интерфейсе нужного диалога нет. Сбрось выбор.')}
   if(x.started&&op.startsWith('filter:')){
    const f=op.slice(7).trim();if(f.length>150||filter(capture,f)===null)return ok('Выражение не поддерживается моделью. Используй ip.addr == адрес и &&, либо arp/icmp/tcp/udp.')
    x.f=f;x.selected=-1;x.restored=false
    const rows=filter(capture,f)
    if(x.port===0&&rows.length===2&&rows.every(r=>new Set([r.src,r.dst]).size===2&&[r.src,r.dst].includes(A)&&[r.src,r.dst].includes(B)))x.matched=true
    if(!f&&x.matched)x.restored=true
    return ok('Фильтр отображения применён.')
   }
   if(/^row:[0-6]$/.test(op)&&x.started)x.selected=+op.slice(4)
   return {}
  },
  render(x,done){
   const rows=x.port===0?filter(capture,x.f)||[]:[],r=rows[x.selected]
   return shell('Захват и фильтр отображения','<p>Оставь IPv4-диалог '+A+' ↔ '+B+' в обоих направлениях, затем верни полный список.</p>'+(!x.started?select('Интерфейс','port',['Ethernet · стенд','Служебный'],x.port)+btn('capture','Открыть учебный захват',x.port<0):'<label>Display filter <input id="packet-filter" value="'+esc(x.f)+'" placeholder="ip.addr == …"></label><button onclick="Template.labAction(\'filter:\'+document.getElementById(\'packet-filter\').value)">Применить</button> '+btn('filter:','Очистить')+'<p>Показано '+rows.length+' / '+(x.port===0?capture.length:0)+'</p>'+table(rows,x.selected,true)+details(r)+'<p>'+btn('check','Сдать лабораторную',done)+'</p>'),done,40)
  }
 }
 // 041: просмотр именно вопроса и парного ответа, затем запись соответствия.
 const lab41={
  init:()=>({row:-1,seen:[],mac:-1}),
  valid:x=>x&&bounded(x.row,-1,5)&&Array.isArray(x.seen)&&x.seen.length<=6&&new Set(x.seen).size===x.seen.length&&x.seen.every(n=>bounded(n,0,5))&&bounded(x.mac,-1,3),
  apply(x,op){
   if(op==='reset'){Object.assign(x,this.init());return {}}
   if(!this.valid(x))return fail('Состояние не распознано')
   if(/^row:[0-5]$/.test(op)){x.row=+op.slice(4);if(!x.seen.includes(x.row))x.seen.push(x.row)}
   if(/^mac:[0-3]$/.test(op))x.mac=+op.slice(4)
   if(op==='check')return x.seen.includes(1)&&x.seen.includes(3)&&x.mac===1?{pass:true,message:'Запрос и ответ сопоставлены по IP. MAC подтверждён.'}:fail('Открой запрос и соответствующий ответ для '+B+', сравни поля отправителя и цели.')
   return {}
  },
  render(x,done){
   const rows=[arp(1,D,md,G),arp(1,A,ma,B),arp(2,G,mg,D,md),arp(2,B,mb,A,ma),ip(A,B,ma,mb),ip(B,A,mb,ma,'ICMP','Echo reply')]
   return shell('Декодирование ARP','<p>Нужно найти соответствие '+B+' для машины '+A+'. Открой строки вопроса и ответа.</p>'+table(rows,x.row,true)+details(rows[x.row])+select('MAC для '+B,'mac',[mg,mb,ma,md],x.mac)+btn('check','Сдать лабораторную',done),done,41)
  }
 }
 // 042: динамический кэш сохраняется после отправки. Сравнение холодного и
 // тёплого прогона и повтор после удаления записи, без влияния на другие узлы.
 const lab42={
  init:()=>({cache:false,runs:[],cleared:false,proof:-1}),
  valid:x=>x&&typeof x.cache==='boolean'&&Array.isArray(x.runs)&&x.runs.length<=6&&x.runs.every(v=>v===0||v===2)&&typeof x.cleared==='boolean'&&bounded(x.proof,-1,2),
  apply(x,op){
   if(op==='reset'){Object.assign(x,this.init());return {}}
   if(!this.valid(x))return fail('Состояние не распознано')
   if(op==='send'&&x.runs.length<6){x.runs.push(x.cache?0:2);x.cache=true;return ok('ICMP: ответ получен.')}
   if(op==='clear'&&x.runs.length>=2){x.cache=false;x.cleared=true;return ok('Удалена только динамическая запись '+B)}
   if(/^proof:[0-2]$/.test(op))x.proof=+op.slice(6)
   if(op==='check')return x.cleared&&x.runs.some((v,i)=>v===2&&x.runs[i+1]===0&&x.runs.slice(i+2).includes(2))&&x.proof===1?{pass:true,message:'Три наблюдения подтверждают влияние кэша.'}:fail('Нужны холодный, тёплый и повторный холодный захват, затем обоснование.')
   return {}
  },
  render(x,done){
   const n=x.runs.at(-1),rows=n===2?exchange(B,mb):n===0?exchange(B,mb).slice(2):[]
   return shell('Кэш соседей','<p>Выполни два запроса подряд, сравни захват, удали только учебную динамическую запись и повтори.</p><div class="study-bench">Таблица соседей: '+(x.cache?B+' → '+mb+' (динамическая)':'запись отсутствует')+'</div><p>'+btn('send','Отправить ping',done||x.runs.length>=6)+' '+btn('clear','Удалить запись',done||x.runs.length<2)+'</p><p>История ARP-кадров по прогонам: '+(x.runs.join(' → ')||'ещё нет')+'</p>'+table(rows)+select('Причина исчезновения ARP','proof',['Кадры не передаются','Адрес уже известен из кэша','IP сменился'],x.proof)+btn('check','Сдать лабораторную',done),done,42)
  }
 }
 // 043: четыре адреса первого кадра. Эталон рассчитывается для заданной
 // топологии; проверка захвата обязательна, а не только заполнение списка.
 const lab43={
  init:()=>({fields:[-1,-1,-1,-1],captured:false,inspected:false}),
  valid:x=>x&&Array.isArray(x.fields)&&x.fields.length===4&&x.fields.every(v=>bounded(v,-1,3))&&typeof x.captured==='boolean'&&typeof x.inspected==='boolean'&&(!x.inspected||x.captured),
  apply(x,op){
   if(op==='reset'){Object.assign(x,this.init());return {}}
   if(!this.valid(x))return fail('Состояние не распознано')
   if(op==='capture'){x.captured=true;return ok('Запись первого участка открыта.')}
   if(op==='row:2'&&x.captured){x.inspected=true;return ok('Открыты Ethernet и IPv4 поля запроса.')}
   const m=/^field([0-3]):([0-3])$/.exec(op)
   if(m)x.fields[+m[1]]=+m[2]
   if(op==='check')return x.inspected&&x.fields.join(',')==='0,2,0,3'?{pass:true,message:'Четыре поля совпали с первым кадром.'}:fail('Сверь Ethernet и IPv4 в третьей строке. Следующий узел и конечный сервер различаются.')
   return {}
  },
  render(x,done){
   const rows=[arp(1,A,ma,G),arp(2,G,mg,A,ma),ip(A,C,ma,mg)]
   return shell('Первый кадр с IPv4-пакетом до шлюза','<div class="study-bench"><b>ПК A</b> '+A+'/24 → <b>Шлюз</b> '+G+' → <b>Сервер C</b> '+C+'/24<p>MAC ПК: '+ma+' · MAC шлюза: '+mg+' · MAC сервера: '+mc+'</p></div><p>Открой захват на ПК, затем строку IP-пакета. Заполни четыре поля первого кадра с IPv4-пакетом.</p>'+btn('capture','Открыть захват',x.captured||done)+(x.captured?table(rows,-1,true)+(x.inspected?details(rows[2]):''):'')+['Ethernet source','Ethernet destination','IPv4 source','IPv4 destination'].map((l,i)=>select(l,'field'+i,i<2?[ma,mb,mg,mc]:[A,B,G,C],x.fields[i])).join('')+btn('check','Сдать лабораторную',done),done,43)
  }
 }
 const data=[
 {title:'Пакеты под микроскопом',skill:'packets.filter',goal:'Выделить двусторонний IPv4-диалог двух машин, не удалив остальные кадры',lab:lab40,labels:['Первая запись','Интерфейс','Два фильтра','Проверка'],motion:{1:'ПК A|Коммутатор|ПК B',2:'Захват|Фильтр|Отображение',3:'Запись|Диалог|Полный список'},speech:[
 'Олег, сегодня у нас первый захват трафика. На стенде две учебные машины и ещё несколько фоновых обменов.',
 'Вайршарк покажет записи пакетов. Выбери нужный интерфейс и посмотри, что попало в захват.',
 'Не путай фильтр отображения и фильтр захвата. Первый скрывает строки, не удаляя исходную запись.',
 'Наша задача: оставить видимым только диалог двух учебных машин и доказать, что остальные пакеты сохранились.'],
 recall:'Какие адреса есть у кадра и пакета?',context:'У ПК есть IP и MAC. Какой относится к Ethernet, а какой к сетевому уровню?',model:'MAC — канальный уровень; IPv4 — сетевой. Кадр переносит пакет на участке сети.',diagram:'ПК → Кадр → IP-пакет',
 theory:'<h3>Как увидеть пакет</h3><p>Wireshark читает захваты сетевого трафика. Выбирай интерфейс, через который проходит нужный обмен (Ethernet, Wi-Fi или виртуальный адаптер). На коммутаторе обычный порт не видит весь чужой unicast; для иных потоков нужна согласованная точка зеркалирования.</p><div class="study-bench"><b>Capture → Stop → Packet list → Packet details</b><p>В списке найди нужную строку, раскрой Ethernet и IPv4. Сначала изучай заголовки, а не содержимое приложения.</p></div><h3>Два разных фильтра</h3><p>Capture filter определяет, что записать (например, <code>host 192.168.10.11</code>). Display filter выбирает, что показать из уже записанного (<code>ip.addr == 192.168.10.11</code>). Два выражения через && оставят только пакеты, содержащие оба адреса. ARP не является IPv4-пакетом и от такого фильтра исчезнет.</p><h3>Практика</h3><p>Открой учебную запись, введи два условия, сравни счётчики видимых и записанных пакетов, очисти display filter. В RouterOS аналог захвата — Tools → Packet Sniffer; он не заменяет анализ файла в Wireshark. При аппаратном ускорении моста часть трафика может не попадать в захват. <a href="https://help.mikrotik.com/docs/spaces/ROS/pages/8323088/Packet+Sniffer" target="_blank" rel="noopener">Документация MikroTik</a>.</p><p><a href="https://www.wireshark.org/docs/wsug_html/" target="_blank" rel="noopener">Wireshark User’s Guide</a></p>',
 cases:[['Почему при выборе Wi-Fi не виден обмен проводного стенда?',[],0,'Захват выбран не на том интерфейсе.'],['Какой фильтр не удаляет уже записанные кадры?',['Capture filter','Display filter'],1,'Фильтр отображения работает с уже имеющейся записью.'],['Нужны A↔B, но A общается и с C. Что использовать?',['ip.addr == A','ip.addr == A && ip.addr == B','arp'],1,'Оба условия должны выполняться у одного IPv4-пакета.']],
 forecast:['Из 7 записей две относятся к IPv4-диалогу A↔B. Что останется в записи после display filter?',['Две записи','Все семь','Ноль'],1,'Две видимы, остальные пять не удалены.'],demo:'Исходные 7 → display filter → 2 видимых → очистка → 7.',
 hints:['Сначала выбери интерфейс учебного стенда.','У каждого пакета диалога два нужных IP-адреса.','Введи ip.addr == '+A+' && ip.addr == '+B+', затем очисти фильтр.'],
 tests:[['Нужно временно показать только TCP из файла. Что сделать?',['Display filter tcp','Перезаписать захват','Удалить остальные строки'],0,'tcp — фильтр отображения.'],['Фильтр ip.addr скрывает ARP. Доказывает ли это отсутствие ARP в файле?',['Да','Нет'],1,'ARP не имеет IPv4-заголовка, очисти фильтр.']],
 risk:'Захват может содержать персональные данные и незашифрованные секреты. Ограничивай интерфейс, время, доступ и хранение; используй учебные записи без реальных данных.',success:'Выделил нужный диалог, сохранил весь захват'},
 {title:'Кто знает этот адрес?',skill:'packets.arp-pair',goal:'Сопоставить ARP-запрос и адресный ответ по полям отправителя и цели',lab:lab41,labels:['Первый кадр','Вопрос','Ответ','Сверка'],motion:{1:'ПК|Broadcast|Локальная сеть',2:'Сосед|ARP reply|ПК',3:'IPv4|MAC|Запись'},speech:[
 'Олег, компьютер знает ай-пи соседа, но ещё не знает его мак-адрес. Как отправить первый кадр?',
 'Протокол арп помогает найти аппаратный адрес в локальном сегменте. Запрос обычно широковещательный.',
 'В ответе сосед сообщает соответствие своего ай-пи и мак-адреса. Сопоставь оба кадра по их полям.',
 'Отдельно проверь, что ответ относится к нужному адресу. Не доверяй запись только потому, что она появилась.'],
 recall:'Чем фильтр отображения отличается от захвата?',context:'После ввода arp видны только ARP. Куда делись остальные записи?',model:'Они остаются в исходном захвате; фильтр отображения лишь скрывает остальные строки.',diagram:'Запись → Фильтр → Список',
 theory:'<h3>IP известен, MAC неизвестен</h3><p>ARP (Address Resolution Protocol) на Ethernet связывает IPv4-адрес следующего узла с его MAC-адресом в локальном сегменте. При пустом кэше ПК отправляет обычный ARP Request с Ethernet destination ff:ff:ff:ff:ff:ff; цель запроса задаётся IPv4-адресом.</p><div class="study-bench"><b>10.11 спрашивает: кто имеет 10.22?</b><p>ARP opcode 1 — запрос. Ответ opcode 2 сообщает sender IPv4 и sender MAC, обычно адресно отправителю. Смотри оба адреса Ethernet отдельно от полей ARP.</p></div><h3>Читаем поля, а не только текст</h3><p>В Wireshark введи <code>arp</code>. Раскрой Address Resolution Protocol. Сопоставь Target IP запроса с Sender IP ответа; Target IP ответа должен соответствовать запрашивающему. ARP-запросы не маршрутизируются как IPv4-пакеты.</p><h3>WinBox</h3><p>IP → ARP показывает таблицу соседей RouterOS; она относится к самому роутеру, не ко всем ПК. Сопоставь интерфейс и пару IPv4/MAC. <a href="https://help.mikrotik.com/docs/spaces/ROS/pages/100892687/ARP" target="_blank" rel="noopener">Документация MikroTik</a>. <a href="https://www.rfc-editor.org/rfc/rfc826" target="_blank" rel="noopener">RFC 826</a>.</p>',
 cases:[['Почему запрос отправлен на ff:ff:ff:ff:ff:ff?',[],0,'MAC владельца IP ещё неизвестен; обычный запрос виден всему локальному сегменту.'],['Какой opcode означает ответ?',['1','2','6'],1,'ARP Reply имеет opcode 2.'],['Запрос спрашивает IP B, ответ сообщает sender IP C. Это пара?',['Да','Нет'],1,'Нужен sender IP B в ответе.']],
 forecast:['В обычном ARP Reply от B к A Ethernet destination?',['MAC A','Broadcast обязательно','IP B'],0,'Обычно ответ адресуется MAC запрашивающего.'],demo:'A → broadcast (who has B?) → B → A (B is at MAC B).',
 hints:['Ищи opcode 1 и target IP '+B+'.','Сопоставь opcode 2, sender IP и target IP.','Открой строки 2 и 4, выбери MAC '+mb+'.'],
 tests:[['Что содержит sender hardware address в ответе?',['MAC отвечающего','IP отвечающего','MAC широковещания'],0,'Sender hardware address — MAC отправителя.'],['Для IPv4 B получен ответ с sender IP C. Достаточен ли он?',['Нет','Да'],0,'Сопоставь поля, а не только время.']],
 risk:'ARP не аутентифицирует соответствия. Не считай таблицу доказательством личности устройства; сравни MAC с инвентарём и точкой подключения.',success:'Сопоставил вопрос ARP и правильный ответ'},
 {title:'Память соседей',skill:'packets.neighbor-cache',goal:'Объяснить отсутствие повторного ARP по состоянию динамического кэша',lab:lab42,labels:['Два прогона','Кэш','Тёплый старт','Повтор'],motion:{1:'IP|MAC|Кэш',2:'Кэш|ICMP|Ответ',3:'Удаление|ARP|Новый кадр'},speech:[
 'Олег, мы дважды отправили пакет соседу, а арп виден только в первом захвате. Неужели второй обмен пропал?',
 'Компьютер может сохранить соответствие ай-пи и мак-адреса в кэше соседей.',
 'При повторной отправке действующая запись экономит отдельный запрос. После её удаления обмен обычно начинается снова.',
 'Сравним холодный и тёплый старт на учебном стенде. Проверим таблицу соседей и оба захвата.'],
 recall:'Чей MAC ищет ARP?',context:'Две машины в одном /24; ПК знает IP соседа. Что он ищет перед кадром?',model:'MAC этого соседа на локальном сегменте; ARP позволяет узнать соответствие.',diagram:'IP соседа → ARP → MAC',
 theory:'<h3>Зачем хранить соответствие</h3><p>После успешного ARP система может сохранить запись IP → MAC в динамической таблице соседей. Пока запись пригодна, отдельный широковещательный запрос на каждую отправку не требуется.</p><div class="study-bench"><b>Холодный старт</b> · ARP request → reply → ICMP request → reply<p><b>Тёплый старт</b> · ICMP request → reply, если запись ещё пригодна.</p></div><h3>Не обещай точное время жизни</h3><p>Таймеры и состояния зависят от ОС, настроек и активности. В Linux <code>ip neigh</code> показывает состояния соседей; Windows <code>arp -a</code> показывает таблицу IPv4. RouterOS: IP → ARP. Не путай кэш ARP узла и таблицу MAC коммутатора.</p><h3>Контролируемый эксперимент</h3><p>Запиши два последовательных ping, фиксируя ARP до и после. На учебной машине удали одну динамическую запись, повтори. На рабочей сети массово очищать таблицу нельзя без согласования.</p><p><a href="https://wiki.wireshark.org/AddressResolutionProtocol" target="_blank" rel="noopener">Wireshark: ARP</a></p>',
 cases:[['Почему первый ping вызвал ARP?',[],0,'Не было пригодной записи следующего узла.'],['При втором успешном ping ARP не видно. Как проверить гипотезу?',['Перегрузить коммутатор','Посмотреть кэш соседей','Поменять IP сервера'],1,'Проверь соответствие IP/MAC в кэше отправителя.'],['Время жизни ARP одинаково у всех ОС?',['Да','Нет'],1,'Зависит от реализации и состояний.']],
 forecast:['После удаления только динамической записи B и повтора отправки что ожидаем?',['Новый ARP-обмен','IP изменится','Коммутатор выключится'],0,'Узел снова ищет MAC, если другого пригодного соответствия нет.'],demo:'Пустой кэш → 2 ARP; действующая запись → 0 ARP; удаление → 2 ARP.',
 hints:['Сними наблюдение до изменения.','Сравни первый и второй ping с таблицей.','Выполни ping дважды, удали запись, ping снова, выбери объяснение про кэш.'],
 tests:[['Первый захват содержит ARP, второй нет, оба ping успешны. Вероятная причина?',['Действующая запись ARP','Разрыв кабеля','Смена IP'],0,'Проверь таблицу, чтобы подтвердить гипотезу.'],['Можно ли назначить универсальный срок жизни записи?',['Да','Нет'],1,'Реализации различаются.']],
 risk:'Удаление всех соседей может создать всплеск запросов и краткие перебои. Удаляй одну запись только в учебной среде и не трогай статические записи.',success:'Доказал роль кэша тремя последовательными захватами'},
 {title:'Пакет уходит за границу',skill:'packets.gateway-frame',goal:'Определить четыре адреса первого кадра при отправке пакета через шлюз',lab:lab43,labels:['Другая подсеть','Следующий узел','Два уровня','Сверка'],motion:{1:'ПК A|Шлюз|Сервер C',2:'MAC A|MAC шлюза|IP C',3:'ARP шлюза|Кадр|IP-пакет'},speech:[
 'Олег, сервер теперь в другой подсети. Мы знаем его ай-пи, но чей мак-адрес должен стоять в первом кадре?',
 'Маска и таблица маршрутов помогают системе определить следующий узел. В нашем стенде это шлюз.',
 'Ай-пи назначения остаётся адресом сервера. Адрес назначения кадра на первом участке принадлежит шлюзу.',
 'Заполни четыре адреса кадра, сравни их с захватом и объясни, почему арп не ищет далёкий сервер.'],
 recall:'Что остаётся в кэше после ARP?',context:'ПК знает MAC соседнего шлюза. Нужно ли снова запрашивать его при каждом кадре?',model:'Нет, если соответствие ещё пригодно. IP следующего узла определяется маршрутом.',diagram:'Маршрут → Следующий узел → MAC',
 theory:'<h3>Следующий узел ≠ конечный получатель</h3><p>ПК A 192.168.10.11/24 хочет отправить пакет серверу 192.168.20.33. По маске сеть назначения другая; в простой таблице маршрутов трафик идёт через шлюз 192.168.10.1. При необходимости ARP разрешает MAC шлюза, не удалённого сервера.</p><div class="study-bench"><b>Первый участок</b><p>Ethernet: MAC A → MAC G<br>IPv4: IP A → IP C</p></div><h3>Два уровня в Wireshark</h3><p>Открой один кадр IPv4. В Ethernet II ищи Source/Destination, в IPv4 — Source/Destination. В нашем сценарии нет NAT, туннелей и proxy ARP. IP назначения пакета не подменяется IP шлюза, даже если MAC назначения принадлежит шлюзу.</p><h3>WinBox и проверка</h3><p>IP → Routes: сверь префикс и следующий узел. IP → ARP: проверь MAC соседа на нужном интерфейсе. На самом клиенте проверь его маршрут, а захват снимай на первом участке. <a href="https://www.wireshark.org/docs/wsug_html/" target="_blank" rel="noopener">Wireshark User’s Guide</a>.</p>',
 cases:[['ПК отправляет пакет в другую сеть. Чей MAC ему нужен?',[],0,'MAC следующего узла на первом участке — здесь шлюза.'],['Какой IP назначения в пакете к серверу C?',['IP шлюза','IP C'],1,'На первом участке IP назначения остаётся C.'],['Почему нет ARP Request с Target IP C?',['ARP не нужен вообще','C вне локального сегмента, нужен MAC шлюза'],1,'ARP разрешает локального следующего соседа.']],
 forecast:['Первый кадр идёт через шлюз G к C. Какой Ethernet destination?',['MAC C','MAC G','IP G'],1,'Кадр доставляется следующему узлу G.'],demo:'Ethernet A→G, IPv4 A→C. На этом участке это один кадр.',
 hints:['По маске найди, локален ли адрес назначения.','Сверь Ethernet и IPv4 в третьей строке.','MAC источник A, назначение G; IP источник A, назначение C.'],
 tests:[['ПК 10.0.1.10/24 идёт к 10.0.2.20 через 10.0.1.1. Какой IP назначения?',['10.0.2.20','10.0.1.1'],0,'Конечный IP не заменяется адресом шлюза.'],['Какой MAC назначения первого кадра в этой схеме?',['MAC удалённого сервера','MAC 10.0.1.1'],1,'MAC следующего локального узла.']],
 risk:'Не меняй маску для обхода политики маршрутизации. Проверь назначенный шлюз и правила доступа; доступность первого узла не означает разрешённый доступ к серверу.',success:'Определил все четыре адреса первого кадра'}
 ]
 // Регистрация четырёх самостоятельных занятий в общем шаблоне.
 for(const [i,d] of data.entries()){
  const n=40+i,id='0'+n,place='Заводская лаборатория'
  const egg=['left:80%;top:9%;width:14%;height:13%','left:75%;top:2%;width:13%;height:11%','left:81%;top:3%;width:12%;height:10%','left:79%;top:3%;width:13%;height:12%'][i]
  extraLessons[n]={place,scene:d.title,post:d.success+'! '+d.goal+'.',win:d.success}
  Template.register(n,{...d,place,version:3,credit:Template.entry(22).credit,videos:lessonVideos[n].pair.map(v=>({...v,youtube:true})),
   scene:{title:d.title,src:'scene'+id+'.mp3',slides:d.speech.map((line,j)=>[j*10,d.labels[j],line]),motion:d.motion},
   picture:()=>'<div class="pilot-art"><img src="workshop-'+id+'.png" alt="Олег и Кира: '+d.title+'"><button id="visitor" style="'+egg+'" class="pilot-egg'+(states[n].found?' caught':'')+'" aria-label="Найти пришельца" aria-pressed="'+!!states[n].found+'" onclick="Template.findGuest()"></button></div>',
   theory:'<div class="story000">'+d.theory+'</div>',recallDiagram:ok=>Template.recallMap(ok?d.diagram:d.diagram.replace(/→ [^→]+$/,'→ ?')),placeholder:'Объясни своими словами',alternatives:'<p>Сопоставь наблюдение и уровень сети.</p>',
   issue:d.goal,cue:'Сначала наблюдение, затем проверка гипотезы.',controlIntro:'Новая ситуация — объясни вывод по данным.',reviews:[...d.tests,d.cases[2]],
   result:a=>'<div class="study-intro"><div>'+d.lab.render(a.network,true)+awardRow(n)+'<button onclick="sharePost('+n+')">Пост для соцсетей</button></div><img class="pilot-win" src="victory-'+id+'.png" alt="'+d.success+'"></div>'
  })
 }
})()
