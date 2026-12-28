const lessonVideos = {
  0: {
    question:'Если RouterOS можно поставить на обычный компьютер, зачем провайдеру отдельная плата RouterBOARD?',
    pair:[
      {id:'9Wp-q-ap_2A',author:'Merion Academy',title:'Что такое Mikrotik?',duration:'10:21',at:115,topic:'Как всё устроено',note:'Проследи, как из программы и платы получился готовый маршрутизатор.',fragment:'RouterOS и RouterBOARD'},
      {id:'PFo_g6Wyigk',author:'Обучение системных администраторов',title:'MikroTik для начинающих: стоит ли изучать в 2026 году',duration:'11:30',at:234,topic:'Как выбирает админ',note:'Сравни возможности MikroTik с трудностями, которые ждут администратора при настройке и поддержке.',fragment:'Минусы MikroTik'}
    ]
  }
}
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
        <div class="videoScreen"><button class="videoPlay" aria-label="Загрузить видео · ${v.author}" onclick="startClip(this,${n},${i},0)"><span>${v.topic}</span>
          <svg width="66" height="46" viewBox="0 0 66 46" aria-hidden="true"><rect width="66" height="46" rx="13" fill="#ee1742"/><path d="M27 13L44 23L27 33Z" fill="white"/></svg>
          <small>${v.duration}</small></button></div>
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
function startClip(button,n,i,at){
  const clip=lessonVideos[n].pair[i],frame=document.createElement('iframe')
  frame.title=clip.title
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
  frame.allowFullscreen=true
  frame.referrerPolicy='strict-origin-when-cross-origin'
  frame.src='https://www.youtube-nocookie.com/embed/'+clip.id+'?hl=ru&playsinline=1&autoplay=1&start='+at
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
