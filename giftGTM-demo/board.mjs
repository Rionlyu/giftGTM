// Render a Codex inline board from the current preview and the reviewer's choices.
// No stored matches, orders, approvals or calls to GTM Brain.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync} from 'node:fs'

const local = path => new URL(path, import.meta.url)
const [date, source = '--brain', ...extra] = process.argv.slice(2)
assert(/^\d{4}-\d{2}-\d{2}$/.test(date) && ['--brain', '--snapshot'].includes(source) && !extra.length,
  'node board.mjs YYYY-MM-DD [--brain|--snapshot]')
const input = JSON.parse(readFileSync(0, 'utf8'))
const {reviews, focus, birthdaysOnly = true} = input
const notes = source === '--brain' ? input.notes :
  JSON.parse(readFileSync(local('import-gtm.json'), 'utf8')).memories.map(m => m.content)
assert(Array.isArray(notes) && Array.isArray(reviews) && typeof birthdaysOnly === 'boolean')

// Keep preview.mjs as the single authority for dates, caps and allowed products.
const preview = JSON.parse(execFileSync(process.execPath, ['preview.mjs', date, source], {
  cwd: local('.'), input: JSON.stringify(notes), encoding: 'utf8'
}))
const occasions = preview.results.filter(r => !birthdaysOnly || r.occasion === 'urodziny')
assert.deepEqual(reviews.map(r => r.id).sort(), occasions.map(r => r.id).sort(),
  'Potrzebna jest dokładnie jedna ocena dla każdej osoby z podglądu')
assert(!focus || occasions.some(r => r.id === focus), 'Nieznana osoba początkowa')

const {products} = JSON.parse(readFileSync(local('products.json'), 'utf8'))
const images = {}
const cards = occasions.map(({id, date, days, occasion, limit, options, status}) => {
  const {sku, relationship, need, reason, excluded = []} = reviews.find(r => r.id === id)
  assert(Array.isArray(excluded) && excluded.every(code => /^PG-\d{3}$/.test(code) &&
    products.some(p => p.sku === code)) && !excluded.includes(sku), 'Sprawdź odrzucone oferty dla ' + id)
  assert([relationship, need, reason].every(t => typeof t === 'string' && t.trim()),
    'Brak opisu relacji, potrzeby lub uzasadnienia dla ' + id)
  const note = notes.find(n => n.startsWith('[DEMO ONLY giftgtm-fiction-v1 ' + id + '] '))
  const name = note.match(/^\[[^\]]+\] (.+?)\. Fictional identity/)?.[1]
  const noteDate = note.match(/Fictional note dated (\d{4}-\d{2}-\d{2}):/)?.[1]
  const revenue = Number(note.match(/Simulated account revenue for 12 months to [\d-]+: PLN (\d+)\./)?.[1])
  assert(name && noteDate && Number.isSafeInteger(revenue), 'Sprawdź notatkę ' + id)
  const canSearch = options.some(o => o.sku !== sku && !excluded.includes(o.sku))
  const card = {id, name, date, days, occasion, limit, revenue, relationship, need, reason,
    noteDate, canSearch, excluded: [...new Set(excluded)]}
  if (sku === null) {
    return {...card, status: status === 'do oceny' ? 'Brak dopasowania' :
      status === 'zakaz' ? 'Prezenty niedozwolone' : 'Brak dostępnej oferty'}
  }
  const offer = options.find(o => o.sku === sku)
  assert(offer && /^PG-\d{3}$/.test(sku), 'Niedopuszczalna oferta dla ' + id)
  const product = products.find(p => p.sku === sku)
  assert(product.offer === 'oferty/' + sku + '.md' && existsSync(local(product.offer)))
  const image = local('ilustracje/' + sku + '.jpg')
  if (!images[sku] && existsSync(image)) images[sku] = readFileSync(image, 'base64')
  return {...card, product, total: offer.total, eta: offer.eta}
})

// Data only, never raw notes or executable markup. Escape the HTML script terminator.
const data = JSON.stringify({cards, images, focus, birthdaysOnly, date, source}).replaceAll('<', '\\u003c')
const template = readFileSync(local('board.html'), 'utf8')
const fragment = template.replace('<!--giftgtm-data-->', () => data)
assert(Buffer.byteLength(fragment) < 1_000_000, 'Zmniejsz pliki JPG dołączone do planszy')
process.stdout.write(fragment)
