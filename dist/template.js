// Общий сценарий восьми этапов урока. Содержимое передаётся при регистрации; состояние и результаты хранятся через Study и профиль.
// Каркас урока. Содержимое и операции стенда регистрируются в файле сценария.
// В режиме предпросмотра используется отдельная попытка без зачёта в основном курсе.
const Template=(()=>{
 const entries=new Map()
 const names=['Сцена','Вспомнить','Теория','Три кейса','Прогноз','Лабораторная','Проверка','Разбор']
 const times=[45,90,180,270,90,450,270,225]
 const {esc,clock}=Study
 const requiredSteps=['case0','case1','case2','forecast','lab','control']
 let n,c,a,started=0,playing=false,visible=false
 // Контракт данных урока: сцена, теория, кейсы, прогноз, лабораторная, контроль и медиа. Для новых уроков сверяйся с template-example.js.
 function register(id,data){
  if(entries.has(id)||data.cases.length!==3||data.tests.length<2||data.hints.length!==3||data.reviews.length<2)throw Error('Проверь сценарий '+id)
  entries.set(id,data)
 }
 // Начальные данные попытки; изменения схемы должны быть совместимы с validate.
 function fresh(c){return {version:c.version,skill:c.skill,page:0,answers:{},first:{},errors:[],variant:0,hints:0,network:c.lab.init(),elapsed:times.map(()=>0),retries:times.map(()=>0),video:0,positions:{},selection:{},best:null,attempt:1}}
 // Восстанавливаем только допустимые поля попытки, включая сеть, время и ответы.
 function validate(attempts){
  for(const [id,x] of Object.entries(attempts)){
   const cfg=entries.get(+id)
   // Пробный стенд не давал зачёта. Его результат сохраняем отдельно,
   // в пилоте заново проверяем практику и ответы по новой версии задания.
   if(cfg&&x.version===1&&cfg.version>=2&&x.skill===cfg.skill){
    const next=fresh(cfg)
    next.previewAttempt=x
    attempts[id]=next
    continue
   }
   // До появления сцены этапы начинались с «Вспомнить». Сдвигаем также историю повторов.
   if(cfg?.version===3&&x.version===2&&x.skill===cfg.skill){
    if(!Number.isInteger(x.page)||x.page<0||x.page>=names.length-1)throw Error()
    x.page++
    if(Number.isInteger(x.retryPage))x.retryPage++
    for(const run of [x,x.previous].filter(Boolean)){
     run.elapsed.unshift(0)
     run.retries.unshift(0)
    }
    x.version=3
   }
   if(!cfg||x.version!==cfg.version||x.skill!==cfg.skill||!Number.isInteger(x.page)||!names[x.page]||typeof x.first!=='object'||!x.first||typeof x.answers!=='object'||!x.answers||!Array.isArray(x.errors)||!cfg.tests[x.variant]||!Number.isInteger(x.variant)||!Number.isInteger(x.hints)||x.hints<0||x.hints>3||!x.positions||!x.selection||!cfg.lab.valid(x.network))throw Error()
   for(const arr of [x.elapsed,x.retries])if(!Array.isArray(arr)||arr.length!==names.length||arr.some(t=>!Number.isFinite(t)||t<0))throw Error()
   if(typeof x.text!=='undefined'&&typeof x.text!=='string')throw Error()
   if(!Number.isInteger(x.attempt)||x.attempt<1||requiredSteps.some(k=>[x.answers[k],x.first[k]].some(v=>v!=null&&typeof v!=='boolean')))throw Error()
   if([x.best,x.score,x.attempt,x.video].some(v=>v!=null&&!Number.isFinite(v)))throw Error()
  }
 }
 // Время скрытой вкладки и явной паузы исключаем. Секунды видео не дублируем в теории.
 // Учёт времени этапа и повторных попыток; пауза и уход со страницы не должны накручивать время.
 function tick(){
  const now=Date.now()
  if(started&&visible&&!a.paused){
   const delta=Math.max(0,now-started)/1000
   if(playing)a.video+=delta
   else (a.retryPage===a.page||a.attempt>1?a.retries:a.elapsed)[a.page]+=delta
  }
  started=visible&&!a.paused&&!document.hidden?now:0
 }
 function leave(){
  if(!visible)return
  Topology.stop();tick();visible=false;playing=false;started=0;keep()
 }
 window.addEventListener('pagehide',leave)
 window.addEventListener('pageshow',e=>{if(e.persisted&&document.getElementById('study-lesson'))open(n)})
 window.addEventListener('visibilitychange',()=>{if(visible){tick();keep()}})
 // Вход и возврат к сохранённому этапу, включая предпросмотр без зачёта.
 function open(id,stage){
  leave();$('voice')?.pause()
  n=id;c=entries.get(id);selectLesson(id)
  a=Study.book().attempts[id]??=fresh(c)
  if(states[id].score)a.best=Math.max(a.best||0,states[id].score)
  if(stage!=null)a.page=stage
  if(location.protocol!=='file:')history.replaceState(null,'',lessonPath(n)+location.search)
  document.title=pad(n)+' · '+lessons[n][0]
  renderMenu(2);visible=true;started=0;draw(true)
 }
 function nav(i){
  if(!names[i])return
  if(a.page===0&&i===1&&!a.paused)a.scene=true
  if(a.page===2&&i===3&&!a.paused)a.theory=true
  tick();playing=false;a.page=i;a.notice='';draw(true)
 }
 function setText(v){a.text=v.slice(0,600);keep()}
 const btn=(text,action,style='')=>`<button class="${style}" onclick="Template.${action}">${text}</button>`
 const checks=()=>requiredSteps.slice(1)
 const labels=['Кейс с опорой','Кейс без опоры','Прогноз','Лабораторная','Обоснование']
 function required(){return requiredSteps.filter(k=>!a.answers[k])}
 // Запоминаем первый ответ отдельно от исправленного; повторная проверка не стирает факт ошибки.
 function mark(k,ok,why){
  tick()
  a.first[k]??=ok
  if(ok){a.answers[k]=true;a.retryPage=null;a.notice=''}
  else{
   a.retryPage=a.page;a.notice=why;a.errors.push(why)
   const sure=$('certainty')?.value==='yes'
   Study.record(n,false,sure)
  }
  draw()
 }
 function respond(k,index){
  if(a.answers[k]||!requiredSteps.includes(k))return
  if(k==='control'&&!a.answers.lab)return
  const q=question(k)
  if(!q||!q[1][index])return
  const correct=index===q[2]
  // Индекс из старого вопроса нельзя показывать как ответ на новый. Зачёт хранится отдельно.
  if(k==='forecast'&&a.forecastText!==q[0]){
   a.predicted=index
   a.forecastText=q[0]
  }
  if(k==='control'&&!correct)a.variant=(a.variant+1)%c.tests.length
  mark(k,correct,q[4]?.[index]||q[3])
 }
 function question(k){
  if(k==='control')return c.tests[a.variant]
  if(k==='forecast')return c.forecast
  return c.cases[Number(k.slice(-1))]
 }
 // Отображение вариантов и обратной связи. Текст вопроса, варианты и индекс верного ответа поступают из конфигурации урока.
 function task(k){
  const [q,choices,correct,why]=question(k)
  const done=a.answers[k]
  const options=()=>Study.confidence()+choices.map((v,i)=>btn(v,"respond('"+k+"',"+i+")",'choice')).join('')
  if(k==='forecast'){
   const first=a.forecastText===q&&Number.isInteger(a.predicted)&&choices[a.predicted]&&a.predicted!==correct?`<p>Первый прогноз · ${choices[a.predicted]}</p>`:''
   return `<div class="forecast-question"><h2>${q}</h2>${done?
    `<div class="forecast-feedback" role="status">${first}<strong>✓ ${first?'После исправления':'Верно'} · ${choices[correct]}</strong><p>${why}</p>${c.demo&&c.demo!==why?'<p class="forecast-data">'+c.demo+'</p>':''}</div>`
    :options()}</div>`
  }
  return `<h2>${q}</h2>${done?`<p class="study-ok">✓ ${choices[correct]}</p><p>${why}</p>`:options()}`
 }
 function hint(){
  if(a.hints===3)return
  if(a.answers.lab)return
  a.hints++
  const s=Study.skill(n);s.hints++;s.status='С подсказкой'
  if(a.hints===3){a.variant=(a.variant+1)%c.tests.length;delete a.answers.control}
  draw()
 }
 function measure(value){
  if(visible&&a.page===5&&!a.answers.lab){a.network.delta=value.slice(0,6);keep()}
 }
 function findGuest(){
  states[n].found=true;keep()
  // Находка не должна прерывать рассказ Киры.
  const guest=$('visitor')
  if(guest?.setAttribute){
   guest.classList.add('caught');guest.setAttribute('aria-pressed','true')
   view.querySelector('.study-scene small').textContent='👽 Пасхалка найдена'
  }else draw()
 }
 // Передаём действие адаптеру стенда, сохраняем новое состояние и проверяем условие зачёта.
 function labAction(action){
  if(!visible||a.paused||a.page!==5||a.answers.lab||!a.answers.forecast)return
  const result=c.lab.apply(a.network,action)
  a.notice=result.message||''
  if(result.pass!=null)mark('lab',result.pass,result.message)
  else draw()
 }
 function reveal(skip){
  if(!skip&&!a.text?.trim()){a.notice='Напиши ответ или выбери «Не помню».';draw();return}
  a.recall=true;a.notice='';draw()
 }
 // Новая попытка обновляет стенд и вариант теста, но сохраняет лучший результат.
 function restart(){
  if(a.score==null)return
  tick()
  const next=fresh(c);next.best=a.best;next.attempt=a.attempt+1;next.variant=(a.variant+1)%c.tests.length
  next.previous={elapsed:a.elapsed,retries:a.retries,video:a.video,score:a.score}
  a=Study.book().attempts[n]=next;draw(true)
 }
 function pause(){tick();a.paused=!a.paused;playing=false;draw()}
 function media(el,key,event){
  if(!visible||!el.isConnected)return
  tick();a.positions[key]=el.currentTime
  if(event==='play')view.querySelectorAll('video').forEach(other=>{if(other!==el)other.pause()})
  playing=Array.from(view.querySelectorAll('video')).some(v=>!v.paused)
  if(event!=='timeupdate'||Math.floor(el.currentTime)%5===0)keep()
 }
 function choose(i){const v=c.videos[i];a.selection[v.group]=v.id;draw()}
 // Вывод одиночных роликов и групп альтернатив; длительность выбирается через Study.
 function films(){
  const groups=new Set()
  // Пару YouTube выводим один раз штатным плеером курса.
  const firstYouTube=c.videos.findIndex(v=>v.youtube)
  return c.videos.map((v,i)=>{
   if(v.youtube)return i===firstYouTube?videoBlock(n):''
   let menu=''
   if(v.group){
    if(groups.has(v.group))return ''
    groups.add(v.group)
    const group=c.videos.filter(t=>t.group===v.group)
    v=group.find(t=>t.id===a.selection[v.group])||group[0];i=c.videos.indexOf(v)
    menu=group.map(t=>btn(t.title,'choose('+c.videos.indexOf(t)+')',t===v?'active':'')).join('')
   }
   return menu+`<h3>${v.title}</h3><video controls preload="metadata" src="${v.src}#t=${Number(a.positions[i])||v.start||0}${v.end?','+v.end:''}" onplay="Template.media(this,${i},'play')" onpause="Template.media(this,${i},'pause')" ontimeupdate="Template.media(this,${i},'timeupdate')"></video>`
  }).join('')
 }
 // Разбор: проверка обязательных этапов, баллы, время, повторение и переход дальше.
 function summary(){
  const pending=required()
  if(pending.length)return '<h2>Осталось выполнить</h2>'+[...new Set(pending.map(k=>k.startsWith('case')?3:k==='forecast'?4:k==='lab'?5:6))].map(i=>btn(names[i]+' →','nav('+i+')')).join(' ')
  if(a.score==null){
   // Ошибка снижает балл первой попытки, но исправление открывает зачёт.
   a.score=Math.round(100*checks().filter(k=>a.first[k]===true).length/checks().length)
   a.best=Math.max(a.best||0,a.score)
   Study.record(n,true)
   if(!c.preview){c.credit(n,a.best);states[n].templateCredit=true}
  }
  const correct=checks().filter(k=>a.first[k]===true).length
  const rows=names.map((label,i)=>({label,elapsed:Math.floor(a.elapsed[i]),retry:Math.floor(a.retries[i])}))
  rows.push({label:'Видео',elapsed:Math.floor(a.video),retry:0,video:true})
  const total=rows.reduce((sum,r)=>sum+r.elapsed+r.retry,0)
  const longest=Math.max(1,...rows.map(r=>r.elapsed+r.retry))
  const due=Study.skill(n).due
  return `<div class="result-page" data-lesson="${pad(n)}">
  <div class="result-hero">
   <div class="result-ring" style="--score:${a.score}%"><div><strong>${a.score}%</strong><small>за попытку</small></div></div>
   <div class="result-heading"><div class="label">УРОК ${pad(n)} · ${c.preview?'ПРОБНЫЙ ЗАЧЁТ':'ЗАЧЁТ'}</div><h2>${c.preview?'Пробный урок пройден!':'Урок пройден!'}</h2><p class="result-score-text">${a.score}% за попытку · Лучший результат ${a.best}%</p><p>${correct} из ${checks().length} проверок с первого раза</p></div>
  </div>
  <div class="result-story">${c.result?c.result(a):''}</div>
  <div class="result-details">
   <section class="result-card"><h3>Результаты проверки</h3><div class="result-checks">${checks().map((k,i)=>`<div class="result-check"><span>${labels[i]}</span><b class="${a.first[k]?'result-correct':'result-fixed'}">${a.first[k]?'✓ Верно':'↻ Исправлено'}</b></div>`).join('')}</div>
    ${a.errors.length?'<div class="result-feedback"><b>Разбор Киры</b><p>'+esc(a.errors[0])+'</p></div>':''}
    <div class="result-risk"><div class="label">ВЗГЛЯД ИНФОБЕЗОПАСНИКА</div><p>${c.risk}</p></div>
   </section>
   <section class="result-card result-time"><details open><summary><span>Время по этапам</span><strong>${clock(total)}</strong></summary>
    <div class="result-time-legend"><span>Основное время</span><span>Повторы</span></div>
    ${rows.map((r,i)=>`<div class="time-row"><div class="time-meta"><span>${r.video?'▶':String(i+1).padStart(2,'0')} · ${r.label}</span><b>${clock(r.elapsed)}${r.video?'':` <small>+ ${clock(r.retry)}</small>`}</b></div><div class="time-track" aria-hidden="true"><i style="width:${100*r.elapsed/longest}%"></i><i style="width:${100*r.retry/longest}%"></i></div></div>`).join('')}
   </details></section>
  </div>
  <div class="result-bottom"><div><div class="label">ЗАКРЕПЛЕНИЕ НАВЫКА</div><b>${due?'Повторить · '+Study.label(due):'Цикл повторений завершён'}</b></div><div class="row">${btn('Пройти заново','restart()')}<button onclick="go(0)">В кабинет</button>${c.preview?'':Shifts.invite(n)}</div></div>${nextLessonLink(n)}</div>`

 }
 // Сцену ведёт одна звуковая дорожка. Номер кадра определяется временем,
 // поэтому перемотка и ручной выбор работают и без автозапуска звука.
 // Номер реплики -> последовательность подсветки на самой иллюстрации.
 const cues=[
  {1:'Посёлок|?|Город',2:'Посёлок|ПК с RouterOS|Город'},
  {2:'Камера|Коммутатор|Охрана',3:'Планшет|Точка Wi-Fi|Кабель',4:'Теплица|Роутер|Офис'},
  {3:'Питание|RouterBOOT|RouterOS'},
  {2:'Ноутбук|WinBox|Роутер',3:'Ноутбук|Браузер|WebFig'},
  {2:'Сервер|Вирт. машина|CHR'},
  {5:'Источник|PoE in|Устройство|PoE out'},
  {2:'Розетка|Панель|Порт'},
  {1:'Модель|Версия|Имя'},
  {1:'Камера|Коммутатор|Архив',3:'LAN|WAN ×|Интернет'},
  {2:'Клиент|Запрос|Сервер',3:'Камера|Отправка|Архив'},
  {1:'1 байт|8 бит',3:'Объём в битах|÷ бит/с|Секунды'},
  {2:'Запрос|Узел|Ответ'},
  {2:'Заголовок|Данные'},
  {1:'Сигнал|Кадр|Пакет'},
  {1:'Данные|TCP',2:'TCP|IP',3:'IP|Ethernet',5:'Ethernet|IP|TCP|Данные'},
  {2:'Узел|Шлюз|Сервер',3:'Имя|DNS|Адрес'},
  {2:'Биты|Кодер|Сигнал'},
  {1:'1 пара|2 пары|3 пары|4 пары'},
  {3:'TX|Волокно|RX'},
  {2:'Передача|− Потери|Приём'},
  {3:'Блок питания|Инжектор|Камера'},
  {2:'Режимы А|Общие|Режимы Б'},
  {1:'Прыжок|Брызги|Вода',2:'Link ✓|Видео Ⅱ|Link ✓',3:'Камера ?|Датчик ?'},
  {1:'Сумерки|ИК вкл.|Обрыв',2:'ether3|Down|Up'},
  {1:'02-0A-01|02:0A:01',2:'0|A|0A',3:'02|0A|01|00|0B|0F'},
  {1:'Кому|От кого',2:'Получатель|Источник|Тип',3:'Данные|FCS|Сверка'},
  {0:'Один|Все|Группа',1:'Группа|Участники|Порты',2:'Вход ×|Выходы ✓'},
  {1:'Источник|Вход|Запись MAC',2:'Ответ|Источник|Новая запись'},
  {1:'Вход|Поиск MAC|Копии',2:'Своя сеть ✓|Down ×|Чужая ×',3:'Ответ|Запись|Старение'},
  {1:'Участок А|Центр|Участок Б',2:'Порт 2|Переезд|Порт ?',3:'Источник|Новый порт'},
  {1:'Зал А|Мост|Зал Б',2:'Зал А|Роутер ⊣|Зал Б'},
  {1:'MAC|Порт А|Порт Б|Порт А',2:'Шкаф А|Шкаф Б|Шкаф А',3:'Замер|Принтер|Весы'},
  {1:'128|64|32|16|8|4|2|1',2:'0|1|0|0|1|1|0|1',3:'4D-02|4D:02'},
  {1:'Адрес|/n|n бит сети',2:'/24|/26',3:'Сеть|Узел'},
  {1:'1 И 1 = 1|1 И 0 = 0',2:'Адрес|И маска|Сеть',3:'/24|/25|/26'},
  {1:'Сеть|Узлы|Рассылка',2:'Точка-точка|/31',3:'/32|Один адрес'}
 ]
 // Анимация поверх сцены: маршрут или подсветка разрядов из описания текущего кадра.
 function sceneMotion(i){
  const line=(c.scene.motion||cues[n])?.[i]
  if(!line)return ''
  const parts=line.split('|')
  const digits=parts.length>4
  // Пакет движется по маршруту; в двоичных разрядах подсвечиваются сами ячейки.
  const moving=!digits&&(n===0&&i===2||n===1&&i>=2&&i<=4||/Запрос|Ответ|Клиент|Сервер|Шлюз|Маршрут|Приём|Передача|Вход|Выход|TX|RX|Коммутатор|Порт|Роутер|Ethernet/i.test(line))
  return '<div class="cue-path'+(digits?' digits':moving?' moving':'')+'">'+parts.map((word,k)=>
   (k&&!digits?'<i class="cue-wire" aria-hidden="true" style="--step:'+(k-1)+'"></i>':'')+'<b style="--step:'+k+'">'+esc(word)+'</b>').join('')+'</div>'

 }
 function slideAt(time){return Math.max(0,c.scene.slides.findLastIndex(row=>row[0]<=time))}
 function syncScene(el){
  if(!visible||a.page!==0||!el.isConnected)return
  const manual=el.paused&&el.dataset.seek&&(!el.seekable.length||!el.seekable.end(0))
  if(el.dataset&&!el.paused)delete el.dataset.seek
  a.positions.scene=manual?Number(el.dataset.seek):el.currentTime
  const i=slideAt(a.positions.scene)
  if($('scene-caption').dataset.slide!==String(i)){
   $('scene-caption').dataset.slide=i
   $('scene-caption').textContent=c.scene.slides[i][2]
   $('scene-overlay').textContent=c.scene.slides[i][1]
   $('scene-motion').innerHTML=sceneMotion(i)
   view.querySelectorAll('.scene-strip button').forEach((b,k)=>{b.classList.toggle('active',k===i);b.setAttribute('aria-pressed',String(k===i))})
   keep()
  }
 }
 function jumpScene(i){
  const el=$('scene-sound')
  if(el.dataset)el.dataset.seek=c.scene.slides[i][0]
  el.currentTime=c.scene.slides[i][0]
  syncScene(el);keep()
 }
 function scene(){
  const time=Number(a.positions.scene)||0,i=slideAt(time),slides=c.scene.slides
  return `<div class="duo study-scene"><div class="scene-shot">${c.picture()}<div class="cue-panel"><div id="scene-overlay">${slides[i][1]}</div><div id="scene-motion">${sceneMotion(i)}</div></div></div>
   <div><div class="label">КИРА · ОЗВУЧКА И СУБТИТРЫ</div><h2>${c.scene.title}</h2>
   <p id="scene-caption" data-slide="${i}">${slides[i][2]}</p>
   <audio id="scene-sound" controls preload="metadata" src="${c.scene.src}" onloadedmetadata="this.currentTime=Number(this.dataset.seek??${time})" ontimeupdate="Template.syncScene(this)" onpause="Template.syncScene(this)"></audio>
   <div class="scene-strip">${slides.map((row,k)=>`<button aria-label="Кадр ${k+1} · ${row[1]}" aria-pressed="${i===k}" class="${i===k?'active':''}" onclick="Template.jumpScene(${k})">${k+1}</button>`).join('')}</div>
   <div class="study-target"><b>Задача</b> · ${c.goal}.</div>
   <small>${states[n].found?'👽 Пасхалка найдена':'Кто ещё прячется на картинке?'}</small></div></div>`
 }
 function theoryContent(){
  const body=typeof c.theory==='function'?c.theory():c.theory
  // В старых сюжетах место и время уже стоят перед первым заголовком.
  // Объединяем эти подписи, оставляя остальной материал без изменений.
  const opening=/^(\s*(?:<div class="story000">\s*)?(?:<div class="opening">\s*)?)<div class="label">([^<]+)<\/div>/
  if(opening.test(body))return body.replace(opening,(_,prefix,label)=>prefix+'<div class="label theory-heading">ТЕОРИЯ · '+label+'</div>')
  return '<div class="label theory-heading">ТЕОРИЯ · '+esc(c.place)+'</div>'+body
 }
 // Схема для этапа «Вспомнить»: стрелки отделяют узлы; пропуски остаются до сверки.
 function recallMap(text,solved){
  const parts=text.split(/\s+([→↔⇄↘↗│])\s+/)
  const nodes=parts.map((word,i)=>i%2?`<span class="recall-arrow">${word}</span>`:
   `<span class="recall-node${word.includes('?')?' recall-gap':''}">${esc(word)}</span>`).join('')
  const caption=text.includes('?')?'Восстанови пропуск по памяти':solved?'Схема для сверки':'Данные для ответа'
  return `<figure class="recall-map"><figcaption>${caption}</figcaption><div class="recall-flow">${nodes}</div></figure>`
 }
 const stageGuides={
  3:['Три кейса','Примени теорию в трёх ситуациях. Первый пример разберёт Кира, второй ты решишь с подсказкой, третий - самостоятельно. Так ты проверишь, где можешь применить правило без помощи.'],
  4:['Прогноз','Прочитай заявку и выбери, что ожидаешь увидеть на стенде. Проверишь свой ответ в лабораторной.'],
  5:['Лабораторная','Сначала выбери ожидаемый результат на вкладке «Прогноз». После этого здесь появятся задание и стенд.']
 }
 function stageGuide(i){
  if(!stageGuides[i])return ''
  const [title,description]=stageGuides[i]
  // Одна инструкция ведёт от условия прогноза к наблюдению в лабораторной.
  if(i===5&&c.labGuide&&a.answers.forecast){
   const [q,choices,correct]=c.forecast
   const first=a.forecastText===q&&Number.isInteger(a.predicted)?choices[a.predicted]:null
   const comparison=first?'<p>'+esc(q)+'</p><p><b>Первый прогноз</b> · '+esc(first)+(a.predicted!==correct?'　<b>После исправления</b> · '+esc(choices[correct]):'')+'</p>':''
   return '<aside class="stage-guide"><h2>'+title+'</h2><p>'+esc(c.labGuide)+'</p>'+comparison+'</aside>'
  }
  return `<aside class="stage-guide"><h2>${title}</h2><p>${description}</p></aside>`
 }
 // Разметка восьми этапов выбирается по номеру страницы попытки.
 function content(){
  switch(a.page){
   case 0:return scene()
   case 1:return `<div class="study-intro recall-layout">${c.recallDiagram(a.recall)}<div><div class="label">По памяти · без оценки</div><h2>${c.recall}</h2><p>${c.context}</p>
    <textarea aria-label="Ответ по памяти" maxlength="600" oninput="Template.setText(this.value)" placeholder="${c.placeholder||'Какая скорость и почему?'}" ${a.recall?'readonly':''}>${esc(a.text)}</textarea>
    ${a.recall?'<p class="study-ok">Кира · '+c.model+'</p>'+c.alternatives:`<div class="row">${btn('Сверить ответ','reveal(false)','cta')}${btn('Не помню','reveal(true)')}</div>`}</div></div>`
   case 2:return `${theoryContent()}${c.audio?'<audio controls src="'+c.audio+'"></audio>':''}${films()}`
   case 3:{
    const i=[0,1,2].find(i=>!a.answers['case'+i])
    return c.cases.map((q,j)=>a.answers['case'+j]?'<p class="study-ok">✓ '+q[0]+' '+q[3]+'</p>':'').join('')+
     (i===undefined?'<h2>Все три случая разобраны</h2>':i===0?`<div class="label">01 · Вместе с Кирой</div><h2>${c.cases[0][0]}</h2><p>${c.cases[0][3]}</p>${btn('Понятно, к следующему','example()','cta')}`:
     '<div class="label">'+(i===1?'02 · С опорой':'03 · Самостоятельно')+'</div>'+(i===1?'<p>'+c.cue+'</p>':'')+task('case'+i))
   }
   case 4:return `<div class="forecast-page">${stageGuide(4)}<section class="forecast-brief" aria-label="Заявка урока"><div class="label">Заявка · ${c.place}</div><h3>${c.issue}</h3><p><b>Твоя задача</b> · ${esc(c.labGuide||c.goal)}</p></section>${task('forecast')}</div>`
   case 5:return !a.answers.forecast?btn('Сначала сделай прогноз →','nav(4)','cta'):c.lab.render(a.network,a.answers.lab)+
    (a.notice?'<aside role="status" class="study-error">'+esc(a.notice)+'</aside>':'')+
    c.hints.slice(0,a.hints).map((t,i)=>'<p class="study-tip">Кира · '+(i+1)+' / 3　'+t+'</p>').join('')+
    '<div class="row lab-actions" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px">'+
    (c.lab.host?btn('Попробовать в песочнице','fork()'):'')+
    (!a.answers.lab&&a.hints<3?btn('Подсказка Киры · '+(a.hints+1)+' / 3','hint()'):'')+'</div>'+
    (n<22?'<details id="extra-interface" open><summary>Тренажёр интерфейса LANW · без оценки</summary>'+(n===1?'<p>На схеме выше А и Б соединены кабелем. Найди на устройстве А порт, в который включён кабель от Б (AP-01).</p>':'')+'<div></div></details>':'')
   case 6:return a.answers.lab?`<p class="study-target">${c.controlIntro||'На другом порту выбери вывод, который подтверждают оба замера. Обрати внимание на число кадров.'}</p>`+task('control'):btn('Сначала выполни лабораторную →','nav(5)','cta')
   case 7:return summary()
  }
 }
 // Общая оболочка этапа: навигация, время, прогресс и подключение активного стенда.
 function draw(top=false){
  Topology.stop();tick();playing=false
  const i=a.page,body=a.paused?'<h2>Занятие на паузе</h2>':(i===4?'':stageGuide(i))+content()
  const t=Study.duration(c.videos,a.selection)
  const completed=[a.scene,a.recall,a.theory,a.answers.case2,a.answers.forecast,a.answers.lab,a.answers.control,a.score!=null]
  const ready=[true,a.recall,true,a.answers.case2,a.answers.forecast,a.answers.lab,a.answers.control,false][i]
  view.innerHTML=`<article id="study-lesson" class="study">
  <div class="study-head"><div class="label">${c.preview?'ПРЕДПРОСМОТР · ':''}УРОК ${pad(n)} · ${c.place} · ${Study.estimate(c.videos,a.selection)}</div>
  <div class="study-title"><h1>${lessons[n][0]}</h1>
  <div class="study-tools">${btn(a.paused?'Продолжить':'Пауза','pause()')}<button onclick="go(3)">Словарь</button></div></div></div>
  <nav aria-label="Этапы урока" class="row track study-nav">${names.map((v,k)=>btn((completed[k]?'✓ ':k+1+' · ')+v,'nav('+k+')',i===k?'active':'')).join('')}</nav>
  <section class="panel core study-body">${i?`<div class="label">ЭТАП ${i+1} ИЗ ${names.length}　 /　 ${clock(times[i]+(i===2?t||0:0))}${i===2&&t===null?' + видео':''}</div>`:''}
  ${body}${!a.paused&&i!==5&&a.notice?'<aside role="status" class="study-error">'+esc(a.notice)+'</aside>':''}
  ${a.paused?'':`<footer class="row">${i?btn('← Назад','nav('+(i-1)+')'):'<button onclick="askK()">Спросить Киру</button>'}${ready?btn(names[i+1]+' →','nav('+(i+1)+')','cta'):''}</footer>`}</section>
  ${c.preview?'<p><small>Пробная попытка сохраняется отдельно. Прогресс основного курса не меняется.</small></p>':''}</article>`
  // Подключаем редактор только к активной попытке. При уходе слушатели
  // и таймер подсветки закрываются, а состояние уже записано в профиль.
  if(i===5&&!a.paused&&a.answers.forecast&&!a.answers.lab&&c.lab.host&&body.includes('id="study-network"')){
   const el=view.querySelector?.('#study-network')
   if(el)Topology.embed(el,c.lab.host(a.network,()=>{tick();keep()},()=>{
    a.network=c.lab.init();a.notice='';draw()
   }))
  }
  if(i===5&&n<22&&!a.paused&&a.answers.forecast){
   const box=view.querySelector?.('#extra-interface')
   if(box?.open){
    if(top)RouterLab.resetView()
    box.querySelector('div').innerHTML=RouterLab.render()
    RouterLab.mount()
   }
  }
  keep()
  if(top)window.scrollTo(0,0)
  else if(a.notice)view.querySelector?.('.study-error')?.scrollIntoView({block:'nearest'})
 }
 return {recallMap,fork:()=>Topology.fork(n,a.network.s),register,open,syncScene,jumpScene,measure,findGuest,nav,setText,reveal,respond,example:()=>mark('case0',true),hint,labAction,leave,pause,restart,media,choose,validate,
  entry:id=>entries.get(id),reviews:id=>entries.get(id).reviews,active:()=>visible?n:null}
})()
