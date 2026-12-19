// Build an entirely self-contained, replayable presentation. No runtime requests.
import {readFileSync,writeFileSync,mkdirSync,existsSync,cpSync} from 'node:fs'
import {Script} from 'node:vm'
const here = path => new URL(path,import.meta.url)
const read = file=>readFileSync(here(file),'utf8')
const sample = [
  {name:'WAW-DEMO',address:'Prosta 12, Warszawa'},
  {name:'WAW-DEMO-2',address:'Słoneczna 5, Warszawa'},
  {name:'WAW-DEMO-3',address:'Wiosenna 21, Warszawa'},
  {name:'POZ-DEMO',address:'Kwiatowa 5, Poznań'},
  {name:'KRA-DEMO',address:'Długa 10, Kraków'}
]
const extra=existsSync(here('points.json')) ? Object.values(JSON.parse(read('points.json'))).flat() : []
const points=[...new Map([...sample,...extra].map(p=>[p.name,p])).values()]
const dir=existsSync(here('ilustracje/'))?'':'../'
const photo=readFileSync(here(dir+'ilustracje/PG-725.jpg'),'base64')
const fragment=read('quick.html').replace('{{photo}}',photo).replace('{{points}}',JSON.stringify(points).replaceAll('<','\\u003c'))
new Script(fragment.match(/<script>([\s\S]+?)<\/script>/)[1])
const doc='<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \x27none\x27; script-src \x27unsafe-inline\x27; style-src \x27unsafe-inline\x27; img-src data:; form-action \x27none\x27; base-uri \x27none\x27"><title>Odbierz prezent · giftGTM</title><style>body{margin:0;background:#f6f5fb;padding:clamp(8px,4vw,48px)}#giftgtm-quick{max-width:880px;margin:auto}@media(prefers-color-scheme:dark){body{background:#131218}}</style><body>'+fragment+'</body></html>'
if (process.argv[2]==='--site') {
  mkdirSync(here('dist/server/'),{recursive:true})
  mkdirSync(here('dist/.openai/'),{recursive:true})
  cpSync(here('.openai/hosting.json'),here('dist/.openai/hosting.json'))
  const worker = 'const page='+JSON.stringify(doc)+'\nexport default {fetch(req){return new URL(req.url).pathname==="/" && req.method==="GET" ? new Response(page,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Robots-Tag":"noindex"}}) : new Response(null,{status:404})}}'
  writeFileSync(here('dist/server/index.js'),worker)
} else {
  mkdirSync(here('dist/'),{recursive:true})
  writeFileSync(here('dist/giftgtm-demo.html'),doc)
  if (process.argv[2]==='--fragment') writeFileSync(process.argv[3],fragment)
}
console.log('OK · giftGTM demo · '+points.length+' punktów')
