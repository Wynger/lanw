// Начальные учебные топологии: устройства, координаты, порты, линии и исходные неисправности.
// Сценарий задаёт состав, координаты и неисправности независимо от алгоритмов ядра.
const LanScenarios=(()=>{
 const farm={
  id:'farm',version:1,title:'Рыбная ферма',
  devices:[
   ['router',0,0,'R-01'],['switch',300,0,'SW-01'],
   ['pc',600,-125,'PC-01'],['camera',600,125,'CAM-03']
  ],
  links:[[0,0,1,0],[1,1,2,0],[1,2,3,0]]
 }
 const cameraTest={...farm,id:'camera-check',devices:[...farm.devices,['pc',300,210,'Датчик']],links:[...farm.links,[1,3,4,0]]}
 // Создаёт отдельный экземпляр сети из декларативного описания устройств и соединений.
 function build(scene=farm){
  const net=new LanCore.Network()
  const ids=scene.devices.map(d=>net.add(...d))
  for(const [u,i,v,j,health] of scene.links){
   const id=net.connect(ids[u]+'p'+i,ids[v]+'p'+j)
   if(health)net.setCable(id,health)
  }
  return net
 }
 return {farm,cameraTest,build}
})()
