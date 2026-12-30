// Общая карта курса. У старых упражнений и нового стенда разные обработчики,
// но одни и те же названия разделов и иконки.
const LanMenu=(()=>{
const split=s=>s.split('|')
const menu=split('WiFi|Interfaces|WireGuard|PPP|Bridge|Switch|Mesh|IP|IPv6|MPLS|Routing|System|Queues|Dot1X|Files|Log|RADIUS|Tools|Partition|Make Supout.rif')
// План разработки. При подготовке урока сначала проверяем его зависимости.
// Названия окон на стенде и в каталоге получаются из одного списка.
const planned=[
 {name:'Сервер RADIUS',lessons:[240, 241, 244, 246, 247, 288, 295],group:'RADIUS',label:'Server'},
 {name:'Windows Server NPS',lessons:[242, 243, 247, 289, 290, 295],group:'RADIUS',label:'Windows NPS'},
 {name:'Active Directory · пользователи и группы',lessons:[243, 245, 292, 295],group:'RADIUS',label:'Active Directory'},
 {name:'Настройки RADIUS в LANW',lessons:[244, 245, 247, 266, 277, 290, 305],group:'RADIUS',label:'Client'},
 {name:'Обмен запросами RADIUS',lessons:[241, 244, 247, 288, 289],group:'RADIUS',label:'Request Flow'},
 {name:'Журнал входов и отказов',lessons:[244, 245, 247, 293, 295, 396],group:'RADIUS',label:'Access Log'},
 {name:'Dot1X · контроль порта',lessons:[288, 291, 293, 295, 380],group:'Dot1X',label:'Authenticator'},
 {name:'Клиент 802.1X и EAP',lessons:[288, 289, 290, 291],group:'Dot1X',label:'Supplicant'},
 {name:'Выдача и проверка сертификатов',lessons:[233, 290, 295],group:'Dot1X',label:'Certificates'},
 {name:'Динамическое назначение VLAN',lessons:[292, 293, 295],group:'Dot1X',label:'Dynamic VLAN'}
]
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
  'System / Resources':'page:resources','System / RouterBOARD':'page:board',
  'Bridge / Bridge':'page:bridge','Bridge / Hosts':'page:hosts','Bridge / Ports':'page:members',
  'IP / Firewall / Connections':'page:connections','Tools / Packet Sniffer':'page:sniff',
  'Interfaces / Ethernet':'page:ethernet',
  Log:'journal',Terminal:'tab:cli','Tools / Ping':'page:ping'
 }
 const titles=Object.fromEntries(Object.entries(actions).filter(([,v])=>v.startsWith('page:')).map(([path,v])=>[v.slice(5),path.replaceAll(' / ',' → ')]))
 const children=path=>path?(path==='Interfaces'?interfaceTabs:sections[path]?split(sections[path]):[]).map(t=>path+' / '+t):roots
 const walk=path=>children(path).flatMap(p=>sections[p]?[p,...walk(p)]:[p])
 // Вкладки Interfaces показываются внутри окна портов.
 const interfaceTabs=split('Ethernet|VLAN|Bonding|VRRP|EoIP Tunnel|GRE Tunnel|Interface List')
 const all=[...walk(''),...interfaceTabs.map(name=>'Interfaces / '+name)]
const lessonMap={
 '': 'WiFi=264 Interfaces=1 WireGuard=297 PPP=84 Bridge=73 Switch=164 Mesh=268 IP=74 IPv6=216 MPLS=331 Routing=312 System=58 Queues=208 Dot1X=288 Files=61 Log=68 RADIUS=240 Tools=45 Partition=65 Make_Supout.rif=70 Terminal=58 Wireless=264 CAPsMAN=272',
 Interfaces:'Ethernet=59 VLAN=157 Bonding=163 VRRP=320 EoIP_Tunnel=301 GRE_Tunnel=301 Interface_List=114',
 Switch:'Switch=169 Port=170 VLAN=169 Rule=170 Host=170',
 IP:'ARP=41 Accounting=255 Addresses=74 Cloud=250 DHCP_Client=84 DHCP_Relay=77 DHCP_Server=75 DNS=78 Firewall=105 Hotspot=249 IPsec=305 Kid_Control=254 Neighbors=371 Packing=255 Pool=75 Routes=82 SMB=253 SNMP=337 Services=99 Settings=96 Socks=252 TFTP=253 Traffic_Flow=340 UPnP=251 Web_Proxy=252',
 IPv6:'Addresses=216 DHCP_Client=220 DHCP_Relay=227 DHCP_Server=227 Firewall=222 ND=219 Neighbors=218 Pool=220 Routes=221 Settings=217',
 MPLS:'MPLS=331 LDP=332 Traffic_Eng=334',
 Routing:'BFD=318 BGP=325 Filters=327 IGMP_Proxy=181 IS-IS=330 OSPF=313 PIM_SM=182 RIP=329 ROA=328 Routes=312 Rules=195 Settings=312 Tables=195 VRF=322',
 System:'Certificates=233 Clock=68 Console=67 Disks=65 Health=64 History=69 Identity=7 LEDs=64 License=65 Logging=68 NTP_Client=68 NTP_Server=68 Note=343 Packages=62 Password=57 Ports=67 Reboot=70 Reset_Configuration=63 Resources=0 RouterBOARD=2 Scheduler=348 Scripts=346 Shutdown=70 Special_Login=67 Users=101 Watchdog=70',
 Tools:'Bandwidth_Server=338 Bandwidth_Test=338 E-mail=343 Flood_Ping=339 Graphing=337 IP_Scan=339 MAC_Server=100 Netwatch=341 Packet_Sniffer=151 Ping=45 Ping_Speed=339 Profile=338 RoMON=67 SMS=343 Speed_Test=338 Telnet=339 Torch=151 Traceroute=46 Traffic_Monitor=340 Wake_on_LAN=350',
 WiFi:'WiFi=265 Registration=270 Configuration=277 Security=266 Channel=261 Datapath=281 Steering=285 Provisioning=278 Remote_CAP=275 CAPsMAN=274 CAP=272',
 Wireless:'WiFi_Interfaces=264 Security_Profiles=266 Registration=270 Channels=261 Access_List=269',
 CAPsMAN:'CAP_Interface=272 Configuration=277 Security_Cfg.=277 Channels=277 Datapaths=281 Provisioning=278 Remote_CAP=275 Registration_Table=284 Manager=274',
 WireGuard:'WireGuard=297 Peers=299',
 Bridge:'Bridge=73 Ports=154 VLANs=155 Hosts=27 MDB=180 Filters=173 NAT=173 Settings=160',
 Queues:'Simple_Queues=210 Queue_Tree=212 Queue_Types=211 Interface_Queues=208',
 PPP:'Interface=84 Profiles=248 Secrets=248 Active_Connections=248',
 'IP / Firewall':'Filter_Rules=112 NAT=128 Mangle=204 Raw=146 Service_Ports=120 Connections=120 Address_Lists=148 Layer7_Protocols=254',
 'IPv6 / Firewall':'Filter_Rules=222 Mangle=229 Raw=229 Connections=229 Address_Lists=229',
 'IP / IPsec':'Peers=305 Identities=305 Profiles=305 Proposals=305 Policies=305 Installed_SAs=305 Active_Peers=305',
 'IP / DHCP Server':'DHCP=75 Networks=75 Leases=76 Options=75',
 'Routing / OSPF':'Instances=313 Areas=316 Interface_Templates=313 Interfaces=315 Neighbors=315',
 'Routing / BGP':'Connections=325 Templates=325 Sessions=326',
 'System / Users':'Users=344 Groups=101 AAA=245 Active_Users=69 SSH_Keys=344',
 'Tools / MAC Server':'MAC_Telnet=100 MAC_WinBox=100 MAC_Ping=100'
}
const bindings=new Map()
for(const [group,entries] of Object.entries(lessonMap))for(const pair of entries.split(' ')){
 const [key,id]=pair.split('='),label=key.replaceAll('_',' '),name=group?group+' / '+label:label
 bindings.set(name,{group,label,name,lessons:[Number(id)]})
}
for(const t of planned) bindings.set(t.group+' / '+t.label,t)
const exercises={'Кадры и таблица MAC':[24,25,26,27],'System / Resources':[0,4],'System / RouterBOARD':[2,5],'Interfaces / Ethernet':[16,17,18,19,20,21,22,23],'Bridge / Bridge':[6],Interfaces:[24,1,3,8,10,16,17,18,19,20,21,22,23],'System / Identity':[7],'Bridge / Hosts':[6,27],'Bridge / Ports':[6],Bridge:[6],'IP / Firewall / Connections':[9,12],'Tools / Ping':[11,15,22,23],'IP / Addresses':[13],'Tools / Packet Sniffer':[14,25,26]}
const studyMap={"requires": [[], [0], [1], [2], [2], [1, 2], [1, 3], [5, 6], [7], [8], [8], [10], [9], [12], [12, 13], [8, 11, 14], [15], [16], [16], [18], [17], [16, 17], [21], [19, 20, 22], [14, 21], [24], [25], [26], [27], [27, 28], [29], [27, 30], [10, 24], [32], [33], [33, 34], [35], [36], [35], [38], [27, 36], [40], [41], [36, 41], [43], [44], [45], [42, 45], [40, 45], [48], [49], [48], [9, 51], [26, 51], [49, 52], [45, 48, 54], [4, 55], [56], [57], [58], [57, 59], [60], [61], [61, 62], [61, 62], [64], [65], [57, 60], [52, 57], [68], [68, 69], [70], [58, 53], [27, 72], [73], [53, 74], [75], [53, 75], [52, 74], [76, 78], [74, 76], [80], [81], [82], [53, 83], [84], [9, 82], [82, 83, 86], [52, 78, 83], [88], [89], [90], [91, 48], [78, 91], [93], [92, 93, 94], [60, 83], [96], [97], [98], [57, 72], [57], [78, 96], [98, 99, 101], [86, 96], [104], [105], [106], [105, 106, 107], [108], [49, 109], [109, 69], [109], [112], [113], [48, 112], [115], [116], [117], [118], [110, 119], [120], [121], [45, 120], [123], [101, 117, 121], [125], [120, 126], [126, 94], [128], [129], [115, 128], [131], [126, 131], [133], [120, 131], [131, 135], [136], [137], [126, 138], [139], [134, 140], [141], [142], [143, 73], [144], [120, 145], [118, 144], [147], [148], [73, 144], [40, 149], [73, 126], [152], [153], [154], [155], [126, 156], [157], [157, 158], [31, 159], [160], [161], [72, 161], [163], [164], [75, 162], [166], [164, 167], [168], [168, 169], [170], [171], [73, 128], [173], [174], [26, 157, 172], [176], [177], [178], [179], [180], [83, 181], [177, 180, 182], [56, 158, 163], [184], [185], [153, 185], [187], [163, 188], [189], [188, 190], [83, 145], [192], [193], [83, 194], [145, 195], [196], [131, 196], [198], [151, 196, 174], [200], [201], [202], [203, 196], [204], [174, 150], [204, 205, 206], [149, 196], [208], [209], [210], [210, 211], [212], [213], [149, 212], [85, 126], [216], [217], [218], [219], [89, 220], [221], [85, 218], [220, 223], [224], [225], [226, 77], [227], [146, 222], [159, 229], [230], [54, 68, 91], [232], [233], [68, 234], [92, 234], [236], [237], [238], [101, 92, 239], [240], [241, 91], [92, 242], [243], [101, 244], [245], [243, 244, 245], [84, 244], [247, 248], [142, 94], [131, 139], [251], [92, 99], [13, 112], [254], [19, 208], [256], [257], [258], [259], [260], [261], [262], [263, 247, 159], [264], [247, 265], [157, 266], [160, 265], [262, 265], [269], [270], [264, 265], [272], [273], [274], [83, 126, 275], [266, 276], [277], [278], [279], [280], [281], [155, 282], [283], [269, 284], [285], [286], [241, 287], [239, 288], [277, 289], [288, 289], [155, 243, 291], [292], [245, 290, 293], [290, 292, 294], [199, 289], [296], [297], [298], [299], [300], [301], [302], [239, 296], [304], [289, 305], [306], [307], [126, 300, 307], [309], [310], [193, 231], [83, 312], [313], [85, 313], [315], [316], [317], [161, 318], [319, 195], [192, 320], [321], [322], [312], [324], [325], [326], [327], [312], [316, 329], [319, 327], [331], [332], [332, 333], [334], [151, 208, 68], [336], [336, 208], [338], [339], [55, 337], [341], [341, 342], [247, 341], [344], [345], [346], [347], [348], [349], [61, 348], [351, 287, 311], [95, 141], [127, 139], [198, 143], [215, 338], [287, 55], [69, 127], [358], [359], [360], [361], [362], [363], [364], [365], [366], [351, 367], [245, 368], [369], [370], [371], [239, 372], [373], [374], [375, 295], [376], [157, 377], [378], [295, 379], [380], [310, 377], [382], [383, 191, 359], [39, 384], [385], [386], [139, 382, 387], [388], [247, 389], [390], [391, 69, 247], [392], [393], [394], [247, 69, 395], [396], [397], [398], [127, 396, 399]], "tools": ["Схема и роли устройств", "Схема и роли устройств", "Схема и роли устройств", "Схема и роли устройств", "Схема и роли устройств", "Схема и роли устройств", "Схема и роли устройств", "Схема и роли устройств", "Обмен данными", "Обмен данными", "Обмен данными", "Обмен данными", "Обмен данными", "Обмен данными", "Обмен данными", "Обмен данными", "Линии и порты", "Линии и порты", "Линии и порты", "Линии и порты", "Линии и порты", "Линии и порты", "Кабельная диагностика", "Локализация обрыва", "Кадры и таблица MAC", "Кадры и таблица MAC", "Кадры и таблица MAC", "Кадры и таблица MAC", "Кадры и таблица MAC", "Кадры и таблица MAC", "Кадры и таблица MAC", "Кадры и таблица MAC", "Калькулятор подсетей", "Калькулятор подсетей", "Калькулятор подсетей", "Калькулятор подсетей", "Калькулятор подсетей", "Калькулятор подсетей", "Калькулятор подсетей", "Калькулятор подсетей", "Wireshark и кэш соседей", "Wireshark и кэш соседей", "Wireshark и кэш соседей", "Wireshark и кэш соседей", "Wireshark и кэш соседей", "Wireshark и кэш соседей", "Wireshark и кэш соседей", "Wireshark и кэш соседей", "Диалоги TCP/IP и службы", "Диалоги TCP/IP и службы", "Диалоги TCP/IP и службы", "Диалоги TCP/IP и службы", "Диалоги TCP/IP и службы", "Диалоги TCP/IP и службы", "Диалоги TCP/IP и службы", "Диалоги TCP/IP и службы", "CHR и управление в WinBox", "CHR и управление в WinBox", "CHR и управление в WinBox", "CHR и управление в WinBox", "CHR и управление в WinBox", "CHR и управление в WinBox", "CHR и управление в WinBox", "CHR и управление в WinBox", "Обслуживание платы и загрузка", "Обслуживание платы и загрузка", "Обслуживание платы и загрузка", "Резервное управление", "Время и системные журналы", "Время и системные журналы", "Обслуживание платы и загрузка", "Обслуживание платы и загрузка", "Мост, адреса и DHCP", "Мост, адреса и DHCP", "Мост, адреса и DHCP", "Мост, адреса и DHCP", "Мост, адреса и DHCP", "Мост, адреса и DHCP", "Мост, адреса и DHCP", "Мост, адреса и DHCP", "Таблица маршрутов и путь ответа", "Таблица маршрутов и путь ответа", "Таблица маршрутов и путь ответа", "Таблица маршрутов и путь ответа", "Таблица маршрутов и путь ответа", "Таблица маршрутов и путь ответа", "Таблица маршрутов и путь ответа", "Таблица маршрутов и путь ответа", "DNS и доменные службы", "DNS и доменные службы", "DNS и доменные службы", "DNS и доменные службы", "DNS и доменные службы", "DNS и доменные службы", "DNS и доменные службы", "DNS и доменные службы", "Доступ к маршрутизатору", "Доступ к маршрутизатору", "Доступ к маршрутизатору", "Доступ к маршрутизатору", "Доступ к маршрутизатору", "Доступ к маршрутизатору", "Доступ к маршрутизатору", "Доступ к маршрутизатору", "Цепочки и счётчики Filter", "Цепочки и счётчики Filter", "Цепочки и счётчики Filter", "Цепочки и счётчики Filter", "Цепочки и счётчики Filter", "Цепочки и счётчики Filter", "Цепочки и счётчики Filter", "Цепочки и счётчики Filter", "Редактор правил Filter", "Редактор правил Filter", "Редактор правил Filter", "Редактор правил Filter", "Редактор правил Filter", "Редактор правил Filter", "Редактор правил Filter", "Редактор правил Filter", "Состояния соединений", "Состояния соединений", "Состояния соединений", "Состояния соединений", "Состояния соединений", "Состояния соединений", "Состояния соединений", "Состояния соединений", "Путь пакета через NAT", "Путь пакета через NAT", "Путь пакета через NAT", "Путь пакета через NAT", "Путь пакета через NAT", "Путь пакета через NAT", "Путь пакета через NAT", "Путь пакета через NAT", "Публикация сервисов", "Публикация сервисов", "Публикация сервисов", "Публикация сервисов", "Публикация сервисов", "Публикация сервисов", "Публикация сервисов", "Публикация сервисов", "Этапы Packet Flow", "Этапы Packet Flow", "Этапы Packet Flow", "Этапы Packet Flow", "Этапы Packet Flow", "Этапы Packet Flow", "Этапы Packet Flow", "Этапы Packet Flow", "VLAN на MikroTik, Aruba и Eltex", "VLAN на MikroTik, Aruba и Eltex", "VLAN на MikroTik, Aruba и Eltex", "VLAN на MikroTik, Aruba и Eltex", "VLAN на MikroTik, Aruba и Eltex", "VLAN на MikroTik, Aruba и Eltex", "VLAN на MikroTik, Aruba и Eltex", "VLAN на MikroTik, Aruba и Eltex", "Резервирование линий", "Резервирование линий", "Резервирование линий", "Резервирование линий", "Резервирование линий", "Резервирование линий", "Резервирование линий", "Резервирование линий", "Чип, ACL и зеркалирование", "Чип, ACL и зеркалирование", "Чип, ACL и зеркалирование", "Чип, ACL и зеркалирование", "Чип, ACL и зеркалирование", "Чип, ACL и зеркалирование", "Чип, ACL и зеркалирование", "Чип, ACL и зеркалирование", "Видеопотоки и подписчики", "Видеопотоки и подписчики", "Видеопотоки и подписчики", "Видеопотоки и подписчики", "Видеопотоки и подписчики", "Видеопотоки и подписчики", "Видеопотоки и подписчики", "Видеопотоки и подписчики", "Виртуальный коммутатор и кластер", "Виртуальный коммутатор и кластер", "Виртуальный коммутатор и кластер", "Виртуальный коммутатор и кластер", "Виртуальный коммутатор и кластер", "Виртуальный коммутатор и кластер", "Виртуальный коммутатор и кластер", "Виртуальный коммутатор и кластер", "Два провайдера и выбор пути", "Два провайдера и выбор пути", "Два провайдера и выбор пути", "Два провайдера и выбор пути", "Два провайдера и выбор пути", "Два провайдера и выбор пути", "Два провайдера и выбор пути", "Два провайдера и выбор пути", "Сквозная трассировка пакета", "Сквозная трассировка пакета", "Сквозная трассировка пакета", "Сквозная трассировка пакета", "Сквозная трассировка пакета", "Сквозная трассировка пакета", "Сквозная трассировка пакета", "Сквозная трассировка пакета", "Очереди и нагрузка", "Очереди и нагрузка", "Очереди и нагрузка", "Очереди и нагрузка", "Очереди и нагрузка", "Очереди и нагрузка", "Очереди и нагрузка", "Очереди и нагрузка", "IPv6 и соседи", "IPv6 и соседи", "IPv6 и соседи", "IPv6 и соседи", "IPv6 и соседи", "IPv6 и соседи", "IPv6 и соседи", "IPv6 и соседи", "Филиал с двумя стеками", "Филиал с двумя стеками", "Филиал с двумя стеками", "Филиал с двумя стеками", "Филиал с двумя стеками", "Филиал с двумя стеками", "Филиал с двумя стеками", "Филиал с двумя стеками", "Учебный центр сертификации", "Учебный центр сертификации", "Учебный центр сертификации", "Учебный центр сертификации", "Учебный центр сертификации", "Учебный центр сертификации", "Учебный центр сертификации", "Учебный центр сертификации", "Политики доступа и журналы NPS", "Политики доступа и журналы NPS", "Политики доступа и журналы NPS", "Политики доступа и журналы NPS", "Политики доступа и журналы NPS", "Политики доступа и журналы NPS", "Политики доступа и журналы NPS", "Политики доступа и журналы NPS", "Сеансы PPPoE", "Гостевой портал Hotspot", "Доступ клиентов и сетевые службы", "Доступ клиентов и сетевые службы", "Доступ клиентов и сетевые службы", "Доступ клиентов и сетевые службы", "Доступ клиентов и сетевые службы", "Доступ клиентов и сетевые службы", "Радиоплан и замеры", "Радиоплан и замеры", "Радиоплан и замеры", "Радиоплан и замеры", "Радиоплан и замеры", "Радиоплан и замеры", "Радиоплан и замеры", "Радиоплан и замеры", "Точки доступа и клиенты", "Точки доступа и клиенты", "Точки доступа и клиенты", "Точки доступа и клиенты", "Радиомост и Mesh", "Точки доступа и клиенты", "Точки доступа и клиенты", "Точки доступа и клиенты", "Контроллер и профили CAPsMAN", "Контроллер и профили CAPsMAN", "Контроллер и профили CAPsMAN", "Контроллер и профили CAPsMAN", "Контроллер и профили CAPsMAN", "Контроллер и профили CAPsMAN", "Контроллер и профили CAPsMAN", "Контроллер и профили CAPsMAN", "CAPsMAN и передача данных", "CAPsMAN и передача данных", "CAPsMAN и передача данных", "CAPsMAN и передача данных", "CAPsMAN и передача данных", "CAPsMAN и передача данных", "CAPsMAN и передача данных", "CAPsMAN и передача данных", "Проводной и беспроводной 802.1X", "Проводной и беспроводной 802.1X", "Проводной и беспроводной 802.1X", "Проводной и беспроводной 802.1X", "Проводной и беспроводной 802.1X", "Проводной и беспроводной 802.1X", "Отказы RADIUS и CAPsMAN", "Проводной и беспроводной 802.1X", "VPN и маршруты филиала", "VPN и маршруты филиала", "VPN и маршруты филиала", "VPN и маршруты филиала", "VPN и маршруты филиала", "VPN и маршруты филиала", "VPN и маршруты филиала", "VPN и маршруты филиала", "IKEv2 и проверка VPN", "IKEv2 и проверка VPN", "IKEv2 и проверка VPN", "IKEv2 и проверка VPN", "IKEv2 и проверка VPN", "IKEv2 и проверка VPN", "IKEv2 и проверка VPN", "IKEv2 и проверка VPN", "Соседство и маршруты OSPF", "Соседство и маршруты OSPF", "Соседство и маршруты OSPF", "Соседство и маршруты OSPF", "Соседство и маршруты OSPF", "Соседство и маршруты OSPF", "Соседство и маршруты OSPF", "Соседство и маршруты OSPF", "Резервный шлюз VRRP", "Резервный шлюз VRRP", "Таблицы VRF и политика BGP", "Таблицы VRF и политика BGP", "Таблицы VRF и политика BGP", "Таблицы VRF и политика BGP", "Таблицы VRF и политика BGP", "Таблицы VRF и политика BGP", "Проверка объявлений BGP", "Сравнение RIP и IS-IS", "Сравнение RIP и IS-IS", "Метки и транзит оператора", "Метки и транзит оператора", "Метки и транзит оператора", "Метки и транзит оператора", "Метки и транзит оператора", "Измерения и оповещения", "Измерения и оповещения", "Измерения и оповещения", "Измерения и оповещения", "Измерения и оповещения", "Измерения и оповещения", "Измерения и оповещения", "Измерения и оповещения", "Сценарии и журнал автоматизации", "Сценарии и журнал автоматизации", "Сценарии и журнал автоматизации", "Сценарии и журнал автоматизации", "Сценарии и журнал автоматизации", "Сценарии и журнал автоматизации", "Сценарии и журнал автоматизации", "Сценарии и журнал автоматизации", "Аварийная смена", "Аварийная смена", "Аварийная смена", "Аварийная смена", "Аварийная смена", "Аварийная смена", "Аварийная смена", "Аварийная смена", "Анализ рисков", "Анализ рисков", "Анализ рисков", "Анализ рисков", "Анализ рисков", "Анализ рисков", "Анализ рисков", "Анализ рисков", "Проверка настроек RouterOS", "Проверка настроек RouterOS", "Проверка настроек RouterOS", "Проверка настроек RouterOS", "Проверка настроек RouterOS", "Проверка настроек RouterOS", "Проверка настроек RouterOS", "Проверка настроек RouterOS", "Матрица доступа предприятия", "Матрица доступа предприятия", "Матрица доступа предприятия", "Матрица доступа предприятия", "Матрица доступа предприятия", "Матрица доступа предприятия", "Матрица доступа предприятия", "Матрица доступа предприятия", "Проект сети завода", "Проект сети завода", "Проект сети завода", "Проект сети завода", "Проект сети завода", "Проект сети завода", "Проект сети завода", "Проект сети завода", "Журналы и хронология инцидента", "Журналы и хронология инцидента", "Журналы и хронология инцидента", "Журналы и хронология инцидента", "Журналы и хронология инцидента", "Журналы и хронология инцидента", "Журналы и хронология инцидента", "Журналы и хронология инцидента", "Итоговый стенд по ИБ"], "timing": ["3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "3-5 мин + 3-5 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "3 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "3 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "2 этапа по 5-7 мин", "4 этапа по 5-7 мин"]}
const secondary={"IP / DNS": [88, 89, 90, 91, 93, 94, 95, 102, 134, 141, 308, 353], "RADIUS / Active Directory": [91, 92, 289], "RADIUS / Client": [249, 306], "RADIUS / Windows NPS": [294, 306], "RADIUS / Access Log": [294, 369, 390], "Dot1X / Certificates": [234, 235, 236, 237, 238, 239, 289, 373], "System / Certificates": [232, 234, 235, 236, 237, 238, 239, 289, 304, 373], "Bridge / Ports": [73, 155, 162, 187], "Bridge / VLANs": [156, 158, 159, 187, 188, 191, 267, 283, 292, 378], "Interfaces / VLAN": [158, 187, 188, 283, 292], "Interfaces / Bonding": [189], "Switch / Port": [158, 172, 188], "Switch / Rule": [171, 175], "Bridge / Filters": [174, 206], "Bridge / MDB": [179, 183], "IP / Firewall / Filter Rules": [105, 106, 107, 109, 111, 113, 114, 115, 116, 117, 118, 119, 125, 126, 127, 132, 133, 139, 147, 148, 157, 159, 267, 299, 309, 372, 378, 382, 396, 400], "IP / Firewall / Connections": [110, 121, 122, 124, 127, 135, 136, 143, 200, 358, 395, 400], "IP / Firewall / NAT": [129, 130, 131, 132, 134, 135, 136, 137, 138, 139, 141, 143, 251, 355], "IP / Firewall / Mangle": [145, 196, 197, 198, 213], "IP / Firewall / Address Lists": [113, 127, 354], "IP / Firewall / Raw": [150, 200], "IP / Routes": [80, 81, 83, 87, 192, 193, 194, 198, 299, 307, 319], "IP / DHCP Server / Leases": [77, 79, 166, 284, 292], "IP / IPsec / Peers": [304, 306], "IP / IPsec / Profiles": [304], "IP / IPsec / Identities": [304, 306], "IP / IPsec / Active Peers": [304, 306], "WireGuard / Peers": [298, 300, 310], "System / History": [111, 358, 396], "System / Users / AAA": [369], "System / Users / Groups": [245, 369], "System / Logging": [69, 393, 394, 396], "System / Scripts": [345, 347, 349], "Tools / Netwatch": [349], "Tools / Packet Sniffer": [40, 41, 43, 44, 49, 53, 200, 205, 218], "IPv6 / Routes": [225, 227], "IPv6 / ND": [226, 227], "IPv6 / Firewall / Filter Rules": [229, 230, 231], "WiFi / Security": [290], "WiFi / CAPsMAN": [279, 280, 294], "Routing / BGP / Sessions": [325, 328], "MPLS / MPLS": [333, 335], "MPLS / LDP": [335]}
for(const [path,nums] of Object.entries(secondary)){
 const t=bindings.get(path)
 if(!t)throw Error('Неизвестный путь '+path)
 t.lessons=[...new Set([...t.lessons,...nums])].sort((a,b)=>a-b)
}
const scenarios=new Map()
studyMap.tools.forEach((name,n)=>{
 if(n<24||exercises[name]?.includes(n))return
 if(!scenarios.has(name))scenarios.set(name,{name,lessons:[]})
 scenarios.get(name).lessons.push(n)
})
const byLesson=new Map()
for(const path of all){
 const t=bindings.get(path)
 if(!t)throw Error('LANW: нет урока для '+path)
 t.path=path
 for(const n of new Set([...t.lessons,...(exercises[path]||[])])){
  if(!byLesson.has(n))byLesson.set(n,[])
  byLesson.get(n).push(t)
 }
 if(!actions[path]&&!sections[path]&&!planned.includes(t))planned.push(t)
}
const forLesson=n=>byLesson.get(n)||[]
const pending=path=>!actions[path]&&!sections[path]?bindings.get(path):undefined
 const compact=s=>s.toLowerCase().replace(/[^a-zа-яё0-9]/g,'')
 function search(q){
  const words=q.toLowerCase().replace('радиус','radius').split(/[\s/→]+/).map(compact).filter(Boolean)
  if(!words.length)return []
  return all.filter(path=>words.every(w=>compact(path+' '+(pending(path)?.name||'')).includes(w))).sort((a,b)=>Number(!!actions[b])-Number(!!actions[a]))
 }
 // Иконка следует цвету подписи. Текст доступен при наведении и для экранного диктора.
 const clock='<svg class="lan-clock" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" role="img" aria-label="В разработке"><title>В разработке</title><circle cx="10" cy="10" r="8"/><path d="M10 5.5V10l3 2"/></svg>'
 function roadmap(){
  const groups=new Map()
  const courseLabs='<details class="future-labs"><summary>'+clock+' Сценарии к будущим урокам · '+scenarios.size+'</summary><div>'+[...scenarios.values()].map(t=>'<button type="button" disabled><span>'+t.name+'<small>Уроки · '+t.lessons.map(n=>String(n).padStart(3,'0')).join(', ')+'</small></span>'+clock+'</button>').join('')+'</div></details>'
  for(const t of planned){
   const key=['RADIUS','Dot1X'].includes(t.group)?'RADIUS и 802.1X':t.group.split(' / ')[0]||'Другие разделы'
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(t)
  }
  return courseLabs+'<details class="future-labs"><summary>'+clock+' В разработке · '+planned.length+' пунктов LANW</summary><p>Номера указывают уроки в плане. В некоторых уроках уже есть отдельные упражнения.</p>'+
   [...groups].map(([key,items])=>'<details><summary>В разработке · '+key+' ('+items.length+')</summary><div>'+items.sort((a,b)=>a.lessons[0]-b.lessons[0]).map(t=>
    '<button type="button" disabled><span>'+t.name+'<small>План · '+t.lessons.map(n=>String(n).padStart(3,'0')).join(', ')+'</small>'+(exercises[t.path]?'<small>В упражнениях · '+exercises[t.path].join(', ')+'</small>':'')+'</span>'+clock+'</button>').join('')+'</div></details>').join('')+'</details>'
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
 return {studyMap,scenarios,all,bindings,exercises,forLesson,planned,pending,roadmap,clock,menu,branches,split,icon,titles,interfaceTabs,render,mount,search,children,actions}
})()
