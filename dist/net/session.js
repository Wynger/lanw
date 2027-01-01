// Снимки рабочего поля: ключ хранилища, создание, совместимость и запись. Прогресс обучения имеет другой ключ.
// Отдельный ключ рабочего поля. Импорт прогресса курса не может затереть схему.
const LanSession=(()=>{
 const key='lanw.topology',clone=v=>JSON.parse(JSON.stringify(v))
 function create(scene=LanScenarios.farm){
  const net=LanScenarios.build(scene),nodes=net.state.nodes
  return {version:2,mode:'editor',scenario:scene.id,revision:scene.version,initial:net.snapshot(),
   state:net.snapshot(),view:{x:0,y:0,zoom:1,auto:true},selected:nodes[1]?.id||nodes[0]?.id||null,
   from:nodes.at(-1)?.id||'',to:nodes.at(-2)?.id||'',port:null,last:null,undo:null}
 }
 // Преобразование поддерживаемых старых форматов снимка.
 function migrate(raw){
  const s=clone(raw)
  if(s.version===1){
   // Первые снимки содержали только сеть и положение холста.
   return {...create(),...s,initial:clone(s.state),version:2,view:{...create().view,...s.view}}
  }
  return s
 }
 // Чтение и безопасное восстановление сохранённой сети.
 function restore(storage){
  const str=storage.getItem(key)
  if(!str)return create()
  const original=JSON.parse(str)
  if(original.version===1)storage.setItem(key+'.backup.v1',str)
  const s=migrate(original)
  if(s.version!==2||!Number.isFinite(s.view?.x)||!Number.isFinite(s.view.y)||!Number.isFinite(s.view.zoom)||s.view.zoom<=0)throw Error('Неизвестный формат рабочего поля')
  new LanCore.Network(s.initial);new LanCore.Network(s.state)
  return s
 }
 // Запись только состояния рабочего поля в его собственное хранилище.
 function save(storage,s,net){
  s.state=net.snapshot()
  storage.setItem(key,JSON.stringify(s))
 }
 return {create,restore,save,key}
})()
