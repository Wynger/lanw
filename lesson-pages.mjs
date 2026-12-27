// Run after changes to the site shell or published lessons.
import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist/index.html','utf8')
const script = readFileSync('dist/course.js','utf8')
const blocks = JSON.parse(script.match(/const blocks=(.*?),lessons=blocks\.flatMap/)[1])
const lessons = blocks.flatMap(b=>b.slice(1))
const keys = script.match(/const modules=\{([^\n]+)\}/)[1].matchAll(/(\d+):\[/g)
for(const [,key] of keys){
 const id=key.padStart(3,'0')
 const title=lessons[Number(key)][0].replaceAll('&','&amp;').replaceAll('<','&lt;')
 writeFileSync('dist/urok-'+id+'.html',html.replace(/<title>.*?<\/title>/, '<title>'+id+' · '+title+' | Путь сетевого инженера</title>'))
}
