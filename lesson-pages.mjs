// Генератор прямых страниц уроков. Читает план и реестр course.js, копирует оболочку index.html и заменяет заголовок.
// Пересобираем страницы при изменении оболочки или публикации урока.
import {runInNewContext} from 'node:vm'
import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist/index.html','utf8')
const script = readFileSync('dist/course.js','utf8')
// Структура плана читается из постоянной строки реестра. Не меняй формат этой строки без обновления генератора.
const blocks = JSON.parse(script.match(/const blocks=(.*?),lessons=blocks\.flatMap/)[1])
const lessons = blocks.flatMap(b=>b.slice(1))
// Печатаем напоминание при подготовке урока, даже если изменили только реестр.
const catalog = runInNewContext(readFileSync('dist/net/menu.js','utf8')+'\n;LanMenu')
const planned=[...catalog.planned,...catalog.scenarios.values()]
const keys = script.match(/const modules=\{([^\n]+)\}/)[1].matchAll(/(\d+):\[/g)
// Генерируем только опубликованные уроки; незавершённые тренажёры выводятся как предупреждения.
for(const [,key] of keys){
 const id=key.padStart(3,'0')
 const pending=planned.filter(t=>t.lessons.includes(Number(key))&&!catalog.exercises[t.path]?.includes(Number(key)))
 if(pending.length)console.warn('Урок '+id+' · ещё в разработке: '+pending.map(t=>t.name).join(', '))
 const title=lessons[Number(key)][0].replaceAll('&','&amp;').replaceAll('<','&lt;')
 writeFileSync('dist/urok-'+id+'.html',html.replace(/<title>.*?<\/title>/, '<title>'+id+' · '+title+' | Путь сетевого инженера</title>'))
}
