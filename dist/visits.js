// Учёт посещения страницы. Настройки аналитики читает из метатега или Firebase, повторное переключение этапа не считается новым посещением.
// Одно посещение на загрузку документа; переключения этапов внутри урока не учитываются.
(async () => {
  // Адрес текущего документа используется для определения посещаемой страницы.
  const link = new URL(location.href)
  if(navigator.globalPrivacyControl || navigator.doNotTrack==='1' || link.protocol!=='https:')return
  let id
  try {
    const manual = document.querySelector('meta[name="ga-id"]')?.content
    if (manual) id=manual
    else {
      const response=await fetch('/__/firebase/init.json',{credentials:'omit'})
      if(!response.ok)return
      id=(await response.json()).measurementId
    }
    if(!/^G-[A-Z0-9]+$/.test(id))return
    const script=document.createElement('script')
    script.async=true
    script.src='https://www.googletagmanager.com/gtag/js?id='+id
    window.dataLayer=window.dataLayer||[]
    // Передаём события очереди аналитики после подключения библиотеки.
    function gtag(){ window.dataLayer.push(arguments) }
    gtag('js',new Date())
    gtag('config',id,{
      send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
      page_location:link.origin+link.pathname,
      page_referrer:document.referrer ? new URL(document.referrer).origin : ''
    })
    gtag('event','page_view',{page_title:document.title})
    document.head.appendChild(script)
  } catch { /* Analytics must never interrupt a lesson. */ }
})()
