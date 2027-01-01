// Обслуживание Firebase Hosting: ограничение истории основного канала пятью версиями без смены тарифа и без очистки истории GitHub.
// Ограничение истории Firebase Hosting. Текущий релиз и четыре предыдущих сохраняются.
// Токен получаем через существующую федерацию GitHub Actions, не записываем в лог.
import {execFileSync} from 'node:child_process'
const site='sites/lan-wynger', live=site+'/channels/live', base='https://firebasehosting.googleapis.com/v1beta1/'
const token=execFileSync('gcloud',['auth','application-default','print-access-token'],{encoding:'utf8'}).trim()
// Общий запрос к Hosting API; при ошибке прерываем очистку/публикацию, а не продолжаем вслепую.
async function call(path,method='GET',body){
 const res=await fetch(base+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})})
 if(!res.ok)throw Error(method+' '+path+' · HTTP '+res.status+' · '+(await res.text()))
 return await res.json().catch(()=>({}))
}
// Читаем все страницы списка, чтобы старая история не осталась за пределом первого ответа.
async function pages(path,key){
 const out=[]
 let pageToken=''
 do{
  const x=await call(path+'?pageSize=100'+(pageToken?'&pageToken='+encodeURIComponent(pageToken):''))
  out.push(...(x[key]||[]));pageToken=x.nextPageToken
 }while(pageToken)
 return out
}
const channel=await call(live)
// Фиксируем имя активной версии до удаления; без точного имени не продолжаем.
const current=channel.release?.version?.name
if(!current?.startsWith(site+'/versions/'))throw Error('Не удалось определить действующую версию')
const channels=await pages(site+'/channels','channels')
// Сторонние preview-каналы оставляем без изменений и исключаем их версии из ручной очистки.
const protectedVersions=new Set()
for(const ch of channels.filter(ch=>ch.name!==live)){
 for(const r of await pages(ch.name+'/releases','releases'))if(r.version?.name)protectedVersions.add(r.version.name)
 if(ch.release?.version?.name)protectedVersions.add(ch.release.version.name)
}
const releases=(await pages(live+'/releases','releases')).sort((a,b)=>Date.parse(b.releaseTime)-Date.parse(a.releaseTime))
const versions=await pages(site+'/versions','versions')
const available=new Map(versions.filter(v=>v.status==='FINALIZED').map(v=>[v.name,v]))
if(!available.has(current))throw Error('Действующая версия не найдена в списке доступных')
// Текущий релиз и четыре последних доступных релиза защищены от удаления.
const ordered=[...new Set([current,...releases.map(r=>r.version?.name).filter(v=>available.has(v))])]
const keep=new Set(ordered.slice(0,5))
console.log('Действующий релиз:',current,'Доступных версий live:',ordered.length,'Сохраняем:',[...keep].join(', '))
// Подтверждаем серверный лимит до ручной очистки.
const cfg=channel.retainedReleaseCount===5?channel:await call(live+'?updateMask=retainedReleaseCount','PATCH',{name:live,retainedReleaseCount:5})
if(cfg.retainedReleaseCount!==5)throw Error('Лимит хранения не подтверждён')
let deleted=0
for(const name of ordered.slice(5)){
 if(keep.has(name)||protectedVersions.has(name)||!name.startsWith(site+'/versions/'))continue
 await call(name,'DELETE');deleted++
}
// Повторно проверяем активный релиз и лимит; токен в журнал не выводится.
const final=await call(live)
if(final.release?.version?.name!==current||final.retainedReleaseCount!==5)throw Error('Состояние действующего релиза изменилось')
console.log('Лимит live:',final.retainedReleaseCount,'Удалено старых версий:',deleted,'Preview-версий защищено:',protectedVersions.size)
