// One entry per loaded document. No events from tab changes inside a lesson.
(async () => {
  const box = document.getElementById('skipStats')
  const key = 'netpath.excludeVisits'
  let excluded = false
  try { excluded = localStorage.getItem(key)==='yes' } catch {}
  const privateMode = navigator.globalPrivacyControl || navigator.doNotTrack==='1'
  box.checked = excluded || !!privateMode
  box.disabled = !!privateMode
  let id
  box.onchange = () => {
    excluded = box.checked
    if(id) window['ga-disable-'+id]=excluded
    try { localStorage.setItem(key,excluded?'yes':'no') } catch {}
  }
  const link = new URL(location.href)
  const lesson = link.pathname.match(/^\/urok-(\d{3})\/?$/)?.[1]
  const tagged = link.searchParams.has('post') && lesson
  if (tagged) {
    link.searchParams.delete('post')
    history.replaceState(history.state,'',link.pathname+link.search+link.hash)
  }
  if(privateMode || excluded || link.protocol!=='https:')return
  try {
    const manual = document.querySelector('meta[name="ga-id"]')?.content
    if (manual) id=manual
    else {
      const response=await fetch('/__/firebase/init.json',{credentials:'omit'})
      if(!response.ok)return
      id=(await response.json()).measurementId
    }
    if(excluded || !/^G-[A-Z0-9]+$/.test(id))return
    const script=document.createElement('script')
    script.async=true
    script.src='https://www.googletagmanager.com/gtag/js?id='+id
    window.dataLayer=window.dataLayer||[]
    function gtag(){ window.dataLayer.push(arguments) }
    gtag('js',new Date())
    gtag('config',id,{
      send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
      page_location:link.origin+link.pathname,
      page_referrer:document.referrer ? new URL(document.referrer).origin : ''
    })
    gtag('event','page_view',{page_title:document.title})
    if(tagged)gtag('event','post_entry',{lesson_number:lesson})
    document.head.appendChild(script)
  } catch { /* Analytics must never interrupt a lesson. */ }
})()
