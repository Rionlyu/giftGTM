// Optional small, read-only fallback for demonstrations during a service outage.
import {search} from './providers.mjs'
import {writeFileSync} from 'node:fs'

const backup = {}
for (const city of process.argv.slice(2)) {
  const {list} = await search(city,1)
  if (list.length) backup[city] = list
}
if (!Object.keys(backup).length) throw Error('Podaj miejscowości z katalogu ShipX Sandbox.')
writeFileSync('points.json',JSON.stringify(backup))
console.log(Object.values(backup).flat().length + ' dostępnych punktów testowych')
