// Учебное состояние хранится внутри профиля. Старые зачёты не означают,
// что ученик уже подтвердил навык через несколько дней.
const Study=(()=>{
 const intervals=[1,3,7,14,30]
 const date=(day=new Date())=>Date.UTC(day.getFullYear(),day.getMonth(),day.getDate())/86400000
 const label=d=>d?new Date(d*86400000).toLocaleDateString('ru-RU',{timeZone:'UTC'}):'пока нет'
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const book=()=>states[0].learning??={skills:{},attempts:{}}
 const skill=n=>book().skills[n]??={hints:0,round:0,days:[],status:'Знакомство'}
 const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
 // У альтернатив общий ключ группы. Неполные метаданные не превращаем в ноль минут.
 function duration(clips=[],selection={}){
  const used=new Set()
  let seconds=0
  for(const c of clips){
   if(c.group){
    if(used.has(c.group)||selection[c.group]&&selection[c.group]!==c.id)continue
    used.add(c.group)
   }
   if(c.end!=null&&c.end>(c.start??0))seconds+=c.end-(c.start??0)
   else if(/^\d+:[0-5]\d$/.test(c.duration))seconds+=c.duration.split(':').reduce((a,b)=>a*60+Number(b),0)
   else return null
  }
  return seconds
 }
 function estimate(clips,selection){
  const t=duration(clips,selection)
  return t===null?'27 минут + видео':t?'27 мин работы · видео '+clock(t)+' · всего '+clock(1620+t):'27 минут работы · без видео'
 }
 // При пропуске нескольких сроков выдаём одну задачу. Все сроки привязаны к первому успеху.
 function record(n,ok,confident=false,today=date(),review=false){
  const s=skill(n)
  s.last=today
  if(review&&ok&&s.due&&s.due<=today)s.reviewed=today
  if(!ok){
   s.status='Освежить';s.urgent=!!(s.urgent||confident);s.due=today;s.failed=true;s.days=[]
   return
  }
  if(!s.start||s.failed){
   s.start=today;s.days=[];s.round=0
  }else if(review&&s.due&&today>=s.due&&!s.days.includes(today)){
   s.days.push(today);s.round++
  }
  s.failed=false;s.urgent=false
  s.status=s.days.length>=2?'Закреплено':'Самостоятельно'
  s.due=intervals.map(k=>s.start+k).find(d=>d>today)||null
 }
 function queue(today=date()){
  const m=book().skills
  const sorted=Object.keys(m).map(Number).filter(n=>m[n].due&&m[n].due<=today)
   .sort((a,b)=>Number(!!m[b].urgent)-Number(!!m[a].urgent)||m[a].due-m[b].due||a-b)
  // Одно повторение рассчитано на три минуты. Разводим близкие темы, когда есть выбор.
  const result=[]
  const allocated=Object.values(m).filter(s=>s.reviewed===today).length
  while(sorted.length&&result.length<Math.max(0,5-allocated)){
   const i=sorted.findIndex(n=>(n>>3)!==(result.at(-1)>>3))
   result.push(sorted.splice(result.length&&i>=0?i:0,1)[0])
  }
  return result
 }
 const basics=[
 [['На чём RouterOS могла работать до RouterBOARD?',['На обычном ПК','Только на RouterBOARD'],0,'Плата появилась позже системы.'],['Что продолжает работать при закрытии WinBox?',['Только окно управления','RouterOS на устройстве'],1,'WinBox управляет уже работающей системой.']],
 [['Какое устройство пересылает кадры по MAC-адресам?',['Коммутатор','Медиаконвертер'],0,'Сопоставь адрес назначения с таблицей MAC.'],['Что выбирает путь между подсетями?',['Точка доступа в режиме моста','Маршрутизатор'],1,'Путь выбирается по таблице маршрутов.']]
 ]
 const quizzes=n=>Template.entry(n)?.reviews||basics[n]||extraLessons[n]?.quiz
 function dashboard(){
  const due=queue(),m=book().skills
  const list=[...new Set([...Object.keys(m).map(Number),...ids()])].sort((a,b)=>a-b)
  return `<div class="study-hub"><section class="panel"><div class="label">Память · до 15 минут</div><h2>Повторить сегодня</h2>
  ${due.length?due.map(n=>`<button class="item" onclick="Study.review(${n})">${pad(n)} · ${lessons[n][0]} →</button>`).join(''):'<p>На сегодня всё. Следующие задания появятся по расписанию.</p>'}
  </section><details class="panel"><summary>Мои навыки · ${list.length}</summary>
  ${list.map(n=>{const s=m[n]||{};return `<div class="skill-row"><b>${pad(n)} · ${lessons[n][0]}</b><span>${esc(s.status||'Зачёт без повторения')}</span><small>Проверка · ${label(s.last)}　 Следующая · ${label(s.due)}　 Подсказки · ${s.hints||0}</small><button onclick="Study.review(${n})">Вспомнить</button></div>`}).join('')||'<p>Здесь появятся навыки после первого задания.</p>'}</details></div>`
 }
 let active
 function review(n){
  const s=skill(n),pool=quizzes(n)
  active={n,q:pool[(s.turn||0)%pool.length]}
  const [q,options]=active.q
  view.innerHTML=`<section class="panel study"><div class="label">Повторение · ${pad(n)} · около 3 минут</div><h2>${q}</h2>
  ${n===6?rackDiagram():''}
  ${confidence()}${options.map((v,i)=>`<button class="choice" onclick="Study.answer(${i})">${v}</button>`).join('')}
  <button onclick="go(0)">В кабинет</button></section>`
  window.scrollTo(0,0)
 }
 function confidence(){return '<label class="certainty">Насколько уверен? <select id="certainty"><option value="">Не указывать</option><option>Угадал</option><option>Предполагаю</option><option>Скорее уверен</option><option value="yes">Уверен</option></select></label>'}
 function answer(i){
  if(!active)return
  const {n,q:[,options,k,why]}=active,ok=i===k
  active=null
  const s=skill(n)
  record(n,ok,$('certainty').value==='yes',date(),true);s.turn=(s.turn||0)+1;keep()
  view.innerHTML=`<section class="panel study"><div class="label">${ok?'Верно':'Разберём ошибку'}</div><h2>${options[k]}</h2><p>${why}</p>
  <p>${s.status} · ${s.due?'Следующее повторение '+label(s.due):'Цикл завершён'}</p>
  ${ok?'':`<button class="cta" onclick="Study.review(${n})">Исправить на другом примере</button>`} <button onclick="go(0)">В кабинет</button></section>`
 }
 function plan(n){
  const tpl=Template.entry(n)
  if(!modules[n]&&!tpl)return ''
  const t=duration(lessonVideos[n]?.pair||[])
  const timing=tpl?estimate(tpl.videos,book().attempts[n]?.selection):'5-7 минут'+(t===null?' + видео':t?' + видео '+clock(t):'')
  return `<div class="study-plan"><b>${tpl?.preview?'Предпросмотр':done(n)?'Зачтено':states[n]?.seen.length||book().attempts[n]?'Начат':'Доступен'}</b> · ${timing}<br>Цель - ${tpl?.goal||lessons[n][2]}.<br>До начала - ${tpl?.requires||(n?LanMenu.studyMap.requires[n].map(i=>pad(i)+' · '+lessons[i][0]).join(' / '):'предварительные знания не нужны')}.</div>`
 }
 // Проверяем структуру до замены текущего профиля. Данные из файла не исполняются.
 function validate(x){
  if(x===undefined)return
  if(!x||!x.skills||!x.attempts||typeof x.skills!=='object'||typeof x.attempts!=='object'||Array.isArray(x.skills)||Array.isArray(x.attempts))throw Error()
  for(const [k,s] of Object.entries(x.skills)){
   if(!/^\d+$/.test(k)||String(+k)!==k||[s.start,s.due,s.last].some(v=>v!=null&&(!Number.isInteger(v)||v<0||v>1000000))||(!modules[k]&&!Template.entry(+k))||!Array.isArray(s.days)||!Number.isInteger(s.hints)||!Number.isInteger(s.round)||s.turn!=null&&(!Number.isInteger(s.turn)||s.turn<0))throw Error()
  }
  Template.validate(x.attempts)
 }
 return {book,skill,record,queue,date,label,esc,clock,estimate,duration,dashboard,review,answer,confidence,plan,validate}
})()
