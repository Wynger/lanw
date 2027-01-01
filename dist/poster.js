// Оформление квадратного изображения для публикации результата. Вызывается course.js при создании карточки.
// Графика подписи, номер урока и результат; размеры связаны с холстом.
function paintCard(c,n,title,score,award){
 if(award)paintBlockAward(c,award)
 c.fillStyle='#141039f5';c.fillRect(0,855,1000,145)
 c.fillStyle='#9cf4ff';c.font='bold 27px Arial'
 c.fillText('ПУТЬ СЕТЕВОГО ИНЖЕНЕРА',38,902)
 c.fillText('УРОК '+String(n).padStart(3,'0'),520,902)
 c.fillText('БАЛЛЫ '+score+'%',755,902)
 c.fillStyle='#8886c3'; c.fillText('/',464,902); c.fillText('/',702,902)
 c.fillStyle='white';c.font='bold 53px Arial';c.fillText(title,38,965,925)
}

// Отдельная полоса над подписью оставляет название урока и баллы на прежнем месте.
// Награда блока на карточке завершившего последний урок.
function paintBlockAward(c,award){
 c.save()
 const g=c.createLinearGradient(0,0,1000,0)
 g.addColorStop(0,'#241457');g.addColorStop(1,'#48238b')
 c.fillStyle=g;c.fillRect(0,746,1000,109)
 c.fillStyle='#ffcf68';c.fillRect(0,746,1000,4)
 c.save()
 c.translate(30,754);c.scale(2,2)
 c.fillStyle='#ee8a2c';c.fill(new Path2D('M13 24L9 47L24 40L39 47L35 24Z'))
 const medal=new Path2D('M24 1L41 10L43 30L24 41L5 30L7 10Z')
 c.fillStyle='#ffe481';c.fill(medal);c.strokeStyle='#fff7d5';c.lineWidth=1.5;c.stroke(medal)
 c.fillStyle='#402280';c.fill(new Path2D('M24 8L28 16L38 17L30 24L32 34L24 29L15 34L17 24L10 17L20 16Z'))
 c.restore()
 c.fillStyle='#ffdc86';c.font='bold 22px Arial';c.fillText('НАГРАДА ЗА БЛОК',146,786)
 c.fillStyle='white';c.font='bold 42px Arial';c.fillText(award,144,834,820)
 c.restore()
}
