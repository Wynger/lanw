function paintCard(c,n,title,score){
 c.fillStyle='#141039f5';c.fillRect(0,855,1000,145)
 c.fillStyle='#9cf4ff';c.font='bold 27px Arial'
 c.fillText('ПУТЬ СЕТЕВОГО ИНЖЕНЕРА',38,902)
 c.fillText('УРОК '+String(n).padStart(3,'0'),520,902)
 c.fillText('БАЛЛЫ '+score+'%',755,902)
 c.fillStyle='#8886c3'; c.fillText('/',464,902); c.fillText('/',702,902)
 c.fillStyle='white';c.font='bold 53px Arial';c.fillText(title,38,965,925)
}
