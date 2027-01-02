// Каталог «Одна тема — два взгляда». Ссылки, таймкоды и описания редактируются здесь, внешний вид — videos.css.
// Ключ — номер урока; пара содержит данные роликов, фрагменты и пояснения.
const lessonVideos = {
  0: {
    question:'Если RouterOS можно поставить на обычный компьютер, зачем провайдеру отдельная плата RouterBOARD?',
    pair:[
      {id:'9Wp-q-ap_2A',author:'Merion Academy',title:'Что такое Mikrotik?',duration:'10:21',at:115,topic:'Как всё устроено',note:'Проследи, как из программы и платы получился готовый маршрутизатор.',fragment:'RouterOS и RouterBOARD'},
      {id:'PFo_g6Wyigk',author:'Обучение системных администраторов',title:'MikroTik для начинающих: стоит ли изучать в 2026 году',duration:'11:30',at:234,topic:'Как выбирает админ',note:'Сравни возможности MikroTik с трудностями, которые ждут администратора при настройке и поддержке.',fragment:'Минусы MikroTik'}
    ]
  }
}
// Формирует карточки двух роликов, ссылки и переключатели.
function videoBlock(n){
  const item=lessonVideos[n]
  if(!item)return ''
  return `<section class="videoBlock" aria-label="Дополнительные видео">
    <div class="label">YOUTUBE　 /　 ПО ЖЕЛАНИЮ</div>
    <h2>Одна тема, два взгляда</h2>
    <p>Если плеер просит войти, открой ролик на YouTube по ссылке под ним. Просмотр на зачёт не влияет.</p>
    <div class="videoPair">${item.pair.map((v,i)=>{
      const stamp=Math.floor(v.at/60)+':'+String(v.at%60).padStart(2,'0')
      return `<article>
        <div class="videoScreen"><button class="videoPlay" aria-label="Загрузить видео · ${v.author}" onclick="startClip(this,${n},${i},${v.start??0})"><span>${v.topic}</span>
          <svg width="66" height="46" viewBox="0 0 66 46" aria-hidden="true"><rect width="66" height="46" rx="13" fill="#ee1742"/><path d="M27 13L44 23L27 33Z" fill="white"/></svg>
          <small>${v.duration||"Длительность не уточнена"}</small></button></div>
        <div class="ytDirect">
          <strong>На YouTube</strong>
          <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${v.id}" aria-label="${v.author} · на YouTube с начала">С начала ↗</a>
          ${v.at?`<a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${v.id}&amp;t=${v.at}s" aria-label="${v.author} · на YouTube с ${stamp}">С ${stamp} ↗</a>`:''}
        </div>
        <div class="vidInfo"><b>${v.author} · ${v.language||'Русский'}</b><h3>${v.title}</h3><p>${v.note}</p></div>
        ${v.at?`<div class="vidLinks"><button onclick="startClip(this,${n},${i},${v.at})">▶ В уроке с ${stamp} · ${v.fragment}</button>
        </div>`:''}
      </article>`
    }).join('')}</div>
    <p class="vidAsk"><b>Кира · Сравни объяснения</b>${item.question}</p>
  </section>`
}
// Встраивает выбранный ролик только после действия пользователя и передаёт нужную позицию.
function startClip(button,n,i,at){
  const clip=lessonVideos[n].pair[i],frame=document.createElement('iframe')
  frame.title=clip.title
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
  frame.allowFullscreen=true
  frame.referrerPolicy='strict-origin-when-cross-origin'
  frame.src='https://www.youtube-nocookie.com/embed/'+clip.id+'?hl=ru&playsinline=1&autoplay=1&start='+at+(clip.end!=null?'&end='+clip.end:'')+(clip.language==='Английский'?'&cc_load_policy=1&cc_lang_pref=ru':'')
  const screen=button.closest('article').querySelector('.videoScreen')
  screen.replaceChildren(frame)
  frame.focus({preventScroll:true})
  screen.scrollIntoView({block:'nearest'})
}
lessonVideos[1]={
 question:'Для размышления · Если выключить только маршрутизатор, останется ли у планшета с настроенным адресом доступ к камерам? Почему?',
 pair:[
 {id:'w1oJDooI9X8',author:'Беспроводные сети',title:'Чем роутер отличается от свитча',duration:'8:55',at:16,topic:'Роутер и свитч',note:'Сопоставь названия на коробках с задачами коммутатора и маршрутизатора.',fragment:'Две пары названий'},
 {id:'jrIed_8T4zc',author:'TIC EduPro',title:'11. Устройства компьютерных сетей',duration:'7:06',at:288,topic:'Точка доступа',note:'Посмотри, где в проводной сети появляется Wi-Fi. Вспомни планшет агронома.',fragment:'Точка доступа'}
 ]}

lessonVideos[24]={
  question:"По каким признакам ты найдёшь в списке именно проводную карту, если у компьютера есть ещё Wi-Fi и виртуальный адаптер?",
  pair:[
    {"id": "WcdwSJrTFA0", "author": "Andrey Sozykin", "title": "MAC адреса | Курс \"Компьютерные сети\"", "duration": "7:42", "at": 0, "topic": "Из чего состоит MAC", "note": "Разбери адрес на шесть пар. Какая часть может подсказать производителя?", "language": "Русский", "fragment": ""},
    {"id": "C3Ma_QH_-_o", "author": "Merion Academy", "title": "Что такое MAC - адрес и как его узнать?", "duration": "2:58", "at": 0, "topic": "Где посмотреть адрес", "note": "Сравни физический адрес сетевого адаптера с наклейкой. Чем различаются записи через дефис и двоеточие?", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[25]={
  question:"Какое поле кадра коммутатор использует для обучения, а какое для выбора выхода?",
  pair:[
    {"id": "YTTIMp5lKiA", "author": "Академия Cisco STR", "title": "CCNA ITN 7.1 Кадр Ethernet", "duration": "7:48", "at": 0, "topic": "Путь от заголовка к данным", "note": "Найди адрес получателя, адрес отправителя и полезную нагрузку. Что поменяется местами в ответном кадре?", "language": "Русский", "fragment": ""},
    {"id": "_2OS_yB6uBI", "author": "Academic Hackerspace - Академический Хакерспейс", "title": "Форматы кадра Ethernet", "duration": "9:34", "at": 0, "topic": "Разные форматы кадра", "note": "Сравни назначение поля длины или типа с назначением контрольной суммы FCS. Что помогает обнаружить повреждение?", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[26]={
  question:"По одному порту пришёл кадр, а вышло пять копий. Достаточно ли этого, чтобы назвать его широковещательным?",
  pair:[
    {"id": "Gmm6sWm2oWc", "author": "Академия Cisco STR", "title": "CCNA ITN 7.2 Mac-адрес Ethernet", "duration": "12:57", "at": 0, "topic": "Кому адресован кадр", "note": "Посмотри на MAC назначения. Как выглядит адрес рассылки всем устройствам локальной сети?", "language": "Русский", "fragment": ""},
    {"id": "J3W2BAoI3vI", "author": "Professor Messer", "title": "Unicast, Multicast, and Broadcast - CompTIA Network+ N10-006 - 1.8", "duration": "3:39", "at": 0, "topic": "Один, группа или все", "note": "Сопоставь unicast, multicast и broadcast с тремя режимами тренажёра. Где получателем выступает группа?", "language": "Английский", "fragment": ""}
  ]
}
lessonVideos[27]={
  question:"Таблица пуста. Какие записи появятся после запроса и после ответа? Назови входной порт для каждой.",
  pair:[
    {"id": "27OtScqT9eI", "author": "Академия Cisco STR", "title": "CCNA ITN 7.3 Таблица MAC-адресов", "duration": "13:01", "at": 0, "topic": "Как заполняется таблица", "note": "Проследи за первым кадром. Какая запись появится до того, как получатель ответит?", "language": "Русский", "fragment": ""},
    {"id": "RyOTj2cnbgA", "author": "Mikrotik Training", "title": "Таблица коммутации и MAC адреса в Bridge", "duration": "3:42", "at": 0, "topic": "Где это видно в MikroTik", "note": "Открой в ЛАНВ Bridge → Hosts. Сопоставь адрес отправителя с портом, на котором его увидел мост.", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[28]={
  question:"Почему после паузы первый кадр может снова разойтись по нескольким портам, хотя адрес получателя остался прежним?",
  pair:[
    {"id": "ncuslky11xk", "author": "NEO Fundamentals", "title": "ET-04 How a Switch Learns and Forwards: MAC Table, Flooding and Aging", "duration": "6:14", "at": 114, "topic": "Первый кадр и таймер", "note": "Сначала предскажи выходные порты. На 3:53 вернись к вопросу о том, почему запись исчезает.", "language": "Английский", "fragment": "Первые кадры"},
    {"id": "PuRQQB0d8tg", "author": "Charles Muriuki", "title": "Cisco Packet Tracer Lab-Unknown Unicast Flooding and Mac Learning", "duration": "7:14", "at": 0, "topic": "Опыт в Packet Tracer", "note": "Сравни первую отправку с ответом. Проверь, меняется ли MAC назначения при копировании кадра.", "language": "Английский", "fragment": ""}
  ]
}
lessonVideos[29]={
  question:"Принтер перенесли один раз. Что ты увидишь в таблице после его ответа и чем это отличается от постоянных скачков между портами?",
  pair:[
    {"id": "BGytRGZKzQA", "author": "IT Solutions Network", "title": "How to find a MAC address in Cisco switching environment", "duration": "9:21", "at": 23, "topic": "Поиск устройства по MAC", "note": "Проследи поиск через несколько коммутаторов. Почему запись на порту связи с другим коммутатором ещё не указывает на розетку принтера?", "language": "Английский", "fragment": "Поиск в таблице"},
    {"id": "gUUxDENito8", "author": "Building networks for everyone", "title": "Отслеживание миграции MAC-адресов (MAC flapping) на коммутаторе D-Link DGS-1250-28X/RU", "duration": "8:08", "at": 0, "topic": "Адрес меняет порт", "note": "Сравни однократное обновление записи с MAC flapping. Какие наблюдения заставят заподозрить петлю?", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[30]={
  question:"Два цеха подключены к одному коммутатору. При каком условии широковещательный кадр из первого цеха не попадёт во второй?",
  pair:[
    {"id": "PGMDg3DYVnE", "author": "курсы-по-ит.рф", "title": "✅ Глава 1. 11 Домен коллизий и широковещательный домен", "duration": "6:02", "at": 0, "topic": "Где заканчивается рассылка", "note": "Отдели границу домена коллизий от границы широковещательного домена. Что произойдёт при добавлении маршрутизатора?", "language": "Русский", "fragment": ""},
    {"id": "tbg1JiTRBSQ", "author": "Merion Academy", "title": "Учим основы - что такое VLAN?", "duration": "3:37", "at": 0, "topic": "Две сети на одном устройстве", "note": "Посмотри, как VLAN разделяет порты. Сопоставь группы портов с двумя залами склада.", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[31]={
  question:"На схеме два пути между мостами. Чем отличается резервная линия от двух одновременно пересылающих путей в петле?",
  pair:[
    {"id": "bhG4EOW7nLY", "author": "Ruijie Russia", "title": "Как избежать петель коммутации", "duration": "1:58", "at": 0, "topic": "Откуда берётся петля", "note": "Найди момент, когда копия может вернуться к исходному коммутатору. Какая линия лишняя на стенде склада?", "language": "Русский", "fragment": ""},
    {"id": "xISMJ3j18s4", "author": "Mikrotik Training", "title": "Spanning Tree Protocol в Mikrotik", "duration": "12:15", "at": 0, "topic": "Как помогает STP", "note": "Посмотри, как мосты исключают замкнутый путь. Конфигурацию повторять пока не нужно.", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[32]={
  question:"Переведи 77 в восемь бит и раздели их на две четвёрки. Как проверить полученную пару 4D обратным расчётом?",
  pair:[
    {"id": "7KYxTj4UrhY", "author": "Простые решения", "title": "Перевод из десятичной в двоичную систему счисления", "duration": "4:58", "at": 119, "topic": "Два способа собрать октет", "note": "Сравни деление на два и подбор весов. Какой способ удобнее для восьми ламп на пульте?", "language": "Русский", "fragment": "Метод подбора"},
    {"id": "Bgo_RbnCwJg", "author": "Видеоуроки по информатике", "title": "Перевод чисел из двоичной системы счисления в шестнадцатеричную.  Из шестнадцатеричной в двоичную.", "duration": "1:19", "at": 0, "topic": "От битов к паре MAC", "note": "Проверь, как из четырёх бит получается один шестнадцатеричный знак. Почему для 0000 1011 нужно сохранить ноль слева?", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[33]={
  question:"У адреса 192.168.10.77 изменили длину префикса с /24 на /26. Какие две позиции теперь относятся к сети?",
  pair:[
    {"id": "dgzMVnvGSDc", "author": "ВНИКНИ", "title": "Что такое IP адрес? Eго типы, перевод в двоичную форму, маска подсети", "duration": "8:35", "at": 0, "topic": "Адрес в двоичной форме", "note": "Найди четыре октета. Попробуй записать последний октет адреса контроллера восемью битами.", "language": "Русский", "fragment": ""},
    {"id": "pXBKeNxSYD0", "author": "Информатик БУ", "title": "Что такое IP-адрес, маска, хост, адрес сети. Основы", "duration": "4:31", "at": 0, "topic": "Сетевая и узловая части", "note": "Отметь границу префикса. Сколько бит остаётся узлу, если сеть занимает 26 позиций?", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[34]={
  question:"Почему для /26 нужна маска 255.255.255.192, а адрес сети у узла 192.168.10.77 заканчивается на 64?",
  pair:[
    {"id": "4L5-bIHiUr8", "author": "Merion Academy", "title": "Что такое маска подсети и как она работает?", "duration": "5:58", "at": 0, "topic": "Зачем нужна маска", "note": "Разбери, что сохраняют единицы маски. Проверь, почему при /24 последний октет сети всегда нулевой.", "language": "Русский", "fragment": ""},
    {"id": "n3zR3YuaIes", "author": "E-Publish Курсы", "title": "Маска IP сети", "duration": "2:53", "at": 0, "topic": "Бесклассовая адресация", "note": "Переведи длину префикса в маску. Наложи её на адрес и сравни результат с калькулятором ЛАНВ.", "language": "Русский", "fragment": ""}
  ]
}
lessonVideos[35]={
  question:"В каком блоке /27 находится адрес .77? Назови обе границы и объясни, какие адреса останутся приборам после назначения шлюза.",
  pair:[
    {"id": "eFrghEi1IOQ", "author": "Network is reachable", "title": "Простой расчет IP подсетей. Примеры задач.", "duration": "6:15", "at": 0, "topic": "Расчёт на примерах", "note": "Перед ответом автора останови видео и найди начало следующего блока. Как из него получить адрес рассылки?", "language": "Русский", "fragment": ""},
    {"id": "eKUQ0RPFO5M", "author": "ВНИКНИ", "title": "Деление IP сети на подсети при помощи маски легко и быстро. Наглядный способ!", "duration": "4:59", "at": 0, "topic": "Разбиение большой сети", "note": "Сравни границы блока с первым и последним адресами узлов. Исключения для /31 и /32 проверь по карточке урока.", "language": "Русский", "fragment": ""}
  ]
}

lessonVideos[36]={"question": "Для A и B с разными масками кто будет следующим узлом в каждом направлении?", "pair": [{"id": "IWBYDRHvkAo", "author": "Кирилл Антонов", "title": "Маска подсети/сети и ее назначение в протоколе IP: как узнать IP-адрес шлюза.", "duration": "18:59", "at": 0, "topic": "Маска и решение о доставке", "note": "Сравни сети отправителя и получателя.", "language": "Русский", "fragment": ""}, {"id": "_lUCpW0fPT8", "author": "ITMS автоматизация бизнеса", "title": "1. Настройка IP адреса, (понятие адрес, маска, шлюз, днс сервер)", "duration": "19:54", "at": 0, "topic": "Настройка клиента", "note": "Найди три параметра: адрес, маску и шлюз.", "language": "Русский", "fragment": ""}]}

lessonVideos[37]={"question": "Что ещё нужно узнать у оператора, если WAN находится в 100.64/10?", "pair": [{"id": "Xi0YCYXWOIo", "author": "Кирилл Антонов", "title": "Частные (приватные, локальные, внутренние, серые) IP-адреса и белые/глобальные IP-адреса", "duration": "7:00", "at": 0, "topic": "Частные диапазоны", "note": "Назови три диапазона RFC1918.", "language": "Русский", "fragment": ""}, {"id": "xUqgkpnmQJ4", "author": "Просто ИНФОРМАТИКА", "title": "Технология NAT, локальные и реальные IP-адреса", "duration": "19:25", "at": 0, "topic": "Трансляция адресов", "note": "Сравни адрес WAN и адрес, который видит интернет.", "language": "Русский", "fragment": ""}]}

lessonVideos[38]={"question": "Как разместить 100, 50, 20 узлов в /24 без перекрытий?", "pair": [{"id": "bdayXNwGKIs", "author": "N_G", "title": "Бесклассовая адресация и маска подсети в IP сетях (CIDR и VLSM)", "duration": "14:01", "at": 0, "topic": "Зачем разные маски", "note": "Сравни размеры блоков и число адресов узлов.", "language": "Русский", "fragment": ""}, {"id": "RLCd5u0sjoU", "author": "Sunny Classroom", "title": "VLSM Subnetting - subnetting a subnet", "duration": "14:32", "at": 0, "topic": "Практическое разбиение", "note": "Проследи размещение от крупной подсети к мелкой.", "language": "Английский", "fragment": ""}]}

// Урок 039: фрагменты расчёта и точной суммаризации. Полные ролики открываются по внешней ссылке.
lessonVideos[39]={question:'Почему сводный префикс нельзя выбирать только по близости адресов? Как проверить чужой план?',pair:[
 {id:'bBqRGvZMrjc',author:'Сингулярный Эхо',title:'Сетевые маски: полный разбор Cisco CCNA + RFC 950 | IPv4, IPv6, VLSM, практика',duration:'9:05',start:1362,end:1907,at:1362,topic:'Расчёт и проверка подсети',note:'Фрагмент 22:42–31:47: алгоритм расчёта, размеры блоков и диапазоны узлов. Сравни с ведомостью пяти отделов.',language:'Русский',fragment:'22:42–31:47'},
 {id:'Q4MArJTbUwk',author:'Practical Networking',title:'Supernetting, IP Aggregation, and IP Summarization — Subnetting Mastery',duration:'10:27',start:25,end:652,at:25,topic:'Точная агрегация префиксов',note:'Фрагмент 0:25–10:52: сравни точное объединение с более широким блоком. Где появляются лишние адреса?',language:'Английский',fragment:'0:25–10:52'}
]}

// Уроки 040–043: подтверждённые публичные ролики и фрагменты по главам.
// Два подхода на урок; локальные клипы не дублируются.
const packetVideo=(id,author,title,language,topic,note,start,end)=>({id,author,title,language,topic,note,at:start,duration:Math.floor((end-start)/60)+':'+String((end-start)%60).padStart(2,'0'),fragment:Math.floor(start/60)+':'+String(start%60).padStart(2,'0')+'–'+Math.floor(end/60)+':'+String(end%60).padStart(2,'0'),start,end})
lessonVideos[40]={question:'Как доказать, что фильтр скрыл строки, но не удалил их?',pair:[
 packetVideo('xxSM5Ucfrf0','Professor S','Wireshark Intro','Английский','Знакомство с инструментом','Сравни выбор интерфейса, список захвата и панель фильтра.',126,757),
 packetVideo('-HDpYR_QSFw','Chris Greer','How to Filter Traffic // Intro to Wireshark Tutorial // Lesson 5','Английский','Capture и display filters','Сравни синтаксис фильтров и изменение числа видимых записей.',29,608)]}
lessonVideos[41]={question:'Какие поля позволяют сопоставить вопрос и ответ ARP?',pair:[
 packetVideo('0T9WRzHDhlA','xBackend | Parviz Yuldashev','Как работает ARP и почему его так легко обмануть','Русский','ARP и таблица соседей','Сопоставь запрос, ответ и запись. Риск: адрес не является доказательством личности.',25,459),
 packetVideo('o2LoG-83rp8','danscourses','When do you need the ARP protocol? -Wireshark','Английский','Захват и таблица ARP','Проследи запросы и ответы, затем таблицу в Windows.',0,467)]}
lessonVideos[42]={question:'Как проверить, что отсутствие ARP связано с кэшем?',pair:[
 packetVideo('OWRkjpBqpwo','Network is reachable','Домашняя работа PacketTracer 1. Протокол ARP','Русский','Заполнение кэша','Сравни таблицы до и после отправки в учебной сети.',0,463),
 packetVideo('8v5XUXBT_Mo','The IT Office','What Is ARP (Address Resolution Protocol) and How Does It Work? + Lab with Wireshark','Английский','Очистка кэша и повторный ping','Следи за таблицей и кадрами. Успешный ARP не доказывает доступность сервиса.',78,570)]}
lessonVideos[43]={question:'Что изменится в Ethernet и IPv4 при отправке через маршрутизатор?',pair:[
 packetVideo('AWHuY7OcMuM','SimplyExplained','7.2 ARP таблица и ARP протокол','Русский','Как определяется следующий узел','Сравни роли таблицы маршрутизации и ARP. При изменении TTL пересчитывается контрольная сумма IPv4.',0,519),
 packetVideo('YJGGYKAV4pA','Practical Networking','How Data moves through the Internet - Networking Fundamentals','Английский','Отправка между сетями','Проследи адреса в кадре при переходе от локального к удалённому получателю.',863,1421)]}
lessonVideos[44]={question:'Что изменилось на новом Ethernet-участке, что сохранилось в IPv4 и зачем уменьшается TTL?',pair:[
 packetVideo('qJcpxJVsVBs','N_G','TTL или время жизни IP-пакета. Как работает защита от петель маршрутизации','Русский','TTL на стенде','Сравни нормальный путь и петлю. Почему пакет с исчерпанным TTL не пересылается?',15,667),
 packetVideo('xUWxfWYQuZM','NetworkBruh','1.3.c TTL (Time To Live) - CCNP Route Exam 300-101 v2.0','Английский','TTL на маршруте','Обрати внимание: считаем переходы через роутеры, а не количество устройств на схеме.',0,625)]}
lessonVideos[45]={question:'Как отличить отсутствие ответа от явно полученного служебного сообщения и не сделать лишний вывод о сервисе?',pair:[
 packetVideo('9iG6ECpF-ko','Andrey Sozykin','Протокол ICMP | Курс «Компьютерные сети»','Русский','Типы и коды ICMP','Сопоставь типы 0, 8, 3 и 11. Почему IP не обещает доставку?',0,442),
 packetVideo('zAEyHvhCYG4','Pedro Lino Cáceres','ICMP explicado: cómo ayuda a diagnosticar problemas de red','Испанский','ICMP и захват Wireshark','В практической части сравни Echo Request, Echo Reply и Destination Unreachable; при необходимости используй субтитры.',0,633)]}
lessonVideos[46]={question:'Как по TTL исходной пробы и типу ICMP понять, кто ответил и что означает пропуск между двумя ответами?',pair:[
 packetVideo('pBcerifwvek','VK Team','3. LINUX. Linux и сеть (основы) | Технострим','Русский','От маршрутизатора к трассировке','На 28:11 обрати внимание на поле TTL. Как ограничение жизни пакета помогает увидеть путь?',1469,1909),
 packetVideo('xhL5Usvklpo','David Bombal','Traceroute explained // Featuring Elon Musk // Demo with Windows, Linux, macOS','Английский','Windows tracert в Wireshark','С 4:10 сравни захват с выводом команды. Найди пробы с разным TTL и посмотри, откуда приходят ответы.',152,618)]}
lessonVideos[47]={question:'Какие два поля ответа нужно сравнить, а что дополнительно проверить в ведомости оборудования?',pair:[
 packetVideo('bxw-9c0ApsA','be god in it','ARP | дублирующий IP-адрес | конфликт IP-адресов','Русский','Конфликт в локальной сети','Сопоставь один адрес с двумя устройствами и проследи за кэшем.',0,509),
 packetVideo('W4AVtMpA17o','Spydur Technologies','Duplicate IP Addresses','Английский','Диагностика дубля','Отдели симптомы на компьютере от доказательств совпадения настроек.',0,623)]}
lessonVideos[48]={question:'Почему одного номера порта сервера недостаточно для разделения двух разговоров?',pair:[
 packetVideo('y_B2AckD7Q8','spa it','TCP/IP порты · простое пояснение','Русский','Назначение порта','Сравни физическое подключение и адрес службы.',0,293),
 packetVideo('Hbov_1k1hH4','Antisyphon Training','Network Ports Explained','Английский','Порты на практике','С 5:20 найди локальный порт, с 10:54 обрати внимание на динамический диапазон.',185,722)]}
lessonVideos[49]={question:'Какой из трёх шагов пропадёт из вида, если оставить только пакеты с флагом SYN?',pair:[
 packetVideo('xdQ9sgpkrX8','Chris Greer','TCP Fundamentals Part 1','Английский','Механика рукопожатия','Запиши порядок флагов и направление подтверждений.',1078,1708),
 packetVideo('kiw1g6GrGJ0','IT-Connect - Florian','Réseau : les protocoles TCP et UDP','Французский','Запись в Wireshark','С 10:34 сопоставь флаги с направлением пакетов. Повтори на учебном файле.',353,982)]}
lessonVideos[50]={question:'Что изменится в номере подтверждения после повторного получения уже принятого диапазона?',pair:[
 packetVideo('KWiHAMDbrng','Chris Greer','How TCP Works - Duplicate Acknowledgments','Английский','Повторные подтверждения','Следи за направлением Ack и его значением. Отдели повтор ACK от повторной передачи данных.',0,660),
 packetVideo('_Hvxej-l1ME','Techno','Ce qui se cache VRAIMENT dans TCP','Французский','Как TCP исправляет ошибки','С 19:29 проследи за диапазонами байтов в анализаторе. Можно включить перевод субтитров.',1169,1611)]}
lessonVideos[51]={question:'Где искать номер пропущенного показания, если в заголовке UDP нет нумерации сообщений?',pair:[
 packetVideo('C4Y8BdTN9jA','Андрей Созыкин','Протокол UDP в Wireshark','Русский','Поля датаграммы','Сравни порты, длину и данные в захвате с учебной записью.',0,376),
 packetVideo('kVSCFBuh9xs','David Bombal','Is this the future of the Internet? UDP Deep Dive.','Английский','UDP в сравнении с TCP','С 7:50 найди начало демонстрации. Отметь, каких полей TCP нет у UDP.',426,1006)]}
// 052–056. Сопоставляем изложение принципа с примером или контрольным опытом.
lessonVideos[52]={question:'Что нужно сохранить до очистки кэша, чтобы объяснить старый адрес?',pair:[
 packetVideo('yAlm-jTneeY','Андрей Созыкин','Протокол DNS','Русский','Как найти адрес','Проследи путь запроса от клиента до источника записи.',0,607),
 packetVideo('ZKhorleA5aA','PowerCert Animated Videos','IPCONFIG Explained - Flush DNS Cache','Английский','Кэш клиента Windows','Сравни просмотр записей и их удаление. Какое действие уничтожает улику?',0,535)]}
lessonVideos[53]={question:'Почему адрес в предложении ещё не подтверждает настройки компьютера?',pair:[
 packetVideo('uZJ8WVdw-Ck','Андрей Созыкин','Протокол DHCP','Русский','Аренда и настройки','Проследи, откуда клиент узнаёт шлюз и когда продлевает аренду.',0,749),
 packetVideo('4pkDL1pgCgQ','TechTerms','DHCP Explained · DHCP DORA process','Английский','Первое подключение','Выпиши, кто отправляет каждое из четырёх сообщений. Сверь с опытом.',0,600)]}
lessonVideos[54]={question:'Почему успешный TCP не снимает предупреждение о чужом имени?',pair:[
 packetVideo('hExRDVZHhig','PowerCert Animated Videos','SSL, TLS, HTTP, HTTPS Explained','Английский','Защита HTTP','Отдели передачу данных от проверки личности сервера.',0,391),
 packetVideo('UIcCwuYzxcE','LearnThatStack','How HTTPS Works','Английский','Доверие к сертификату','С 11:25 рассмотри поля сертификата. Какая проверка нужна для двух сайтов на одном IP?',541,981)]}
lessonVideos[55]={question:'Какие данные из двух инструментов нужно сопоставить для одной попытки входа?',pair:[
 packetVideo('amZu6p0u1nQ','OnlineComputerTips','Test-NetConnection in PowerShell','Английский','Проверка порта','Сравни узел и порт с данными публикации. Что означает True?',0,217),
 packetVideo('fxm_M9aAypc','1С Азбука-софт','Как пользоваться журналом регистрации в 1С','Русский','События приложения','Найди способ сузить список событий до нужного времени и пользователя.',0,298)]}
lessonVideos[56]={question:'Какие привязки проверишь у импортированной машины до её первого запуска?',pair:[
 packetVideo('oHXkaHkSVVo','MikroTik','CHR: installing on VirtualBox','Английский','Образ и виртуальная машина','Отметь шаг подключения диска. Сетевой режим выбирай по условиям нашей лаборатории.',0,299),
 packetVideo('jdk6xCNmydU','Troy Berg','Managing and Configuring Hyper-V Virtual Switches','Английский','Private в Hyper-V','Сравни частный и внутренний коммутаторы. При каком подключении хост становится участником?',103,874)]}
