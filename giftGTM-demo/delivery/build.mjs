import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync} from 'node:fs'

const here = path => new URL(path,import.meta.url)
const read = path => readFileSync(here(path),'utf8')
export function assets() {
  const {products} = JSON.parse(read(existsSync(here('products.json'))?'products.json':'../products.json'))
  const catalog = {}
  for (const {sku,name} of products) {
    const file = here((existsSync(here('ilustracje/'))?'':'../') + 'ilustracje/' + sku + '.jpg')
    catalog[sku] = {name,image:existsSync(file) ? 'data:image/jpeg;base64,' + readFileSync(file,'base64') : null}
  }
  const backup = existsSync(here('points.json')) ? JSON.parse(read('points.json')) : undefined
  return {html:read('index.html'),js:read('app.js'),catalog,backup}
}
if (import.meta.main) {
  // Package a single dependency-free ES module for the hosted Worker.
  const server = ['providers.mjs','worker.mjs'].map(file => read(file)
    .replace(/^import .* from '\.\/providers\.mjs'$/m,'').replace(/^export /gm,'')).join('\n')
  mkdirSync(here('dist/server/'),{recursive:true})
  mkdirSync(here('dist/.openai/'),{recursive:true})
  cpSync(here('.openai/hosting.json'),here('dist/.openai/hosting.json'))
  writeFileSync(here('dist/server/index.js'),server + '\nexport default createApp(' + JSON.stringify(assets()) + ')\n')
  const app = (await import(here('dist/server/index.js'))).default
  if ((await app.fetch(new Request('https://localhost/'),{})).status !== 200) throw Error('Build')
}
