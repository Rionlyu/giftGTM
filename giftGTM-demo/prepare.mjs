// Offline. No network access or writes to a GTM Brain workspace.
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const local = path => new URL(path, import.meta.url)
const read = path => readFileSync(local(path), 'utf8')
const data = JSON.parse(read('contacts.json'))
const {contacts, policy} = data
const unique = xs => new Set(xs).size === xs.length
const dateOK = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d
const amount = n => Number.isSafeInteger(n) && n >= 0
const nonempty = s => typeof s === 'string' && s.trim().length > 0
const action = process.argv[2] ?? '--check'
assert(['--check', '--build', '--memories'].includes(action))
assert(data.mode === 'demo_only' && data.dataset === 'giftgtm-fiction-v1' && dateOK(data.as_of))
assert(policy.human_approval_required && policy.real_orders_enabled === false)
assert(contacts.length === 10 && unique(contacts.map(c => c.id)) && unique(contacts.map(c => c.name)))
assert(contacts.every(c => c.identity === 'fictional' && !c.public_evidence && !c.user_evidence))
assert(unique(contacts.map(c => c.simulation.company)))

const memories = contacts.map(c => {
  const s = c.simulation
  assert(/^C\d{2}$/.test(c.id), c.id)
  assert(dateOK('2000-' + s.birthday_mm_dd) && dateOK(s.note_on) && s.note_on <= data.as_of, c.id)
  assert(amount(s.revenue_12m_pln) && typeof s.gifts_allowed === 'boolean', c.id)
  assert(Array.isArray(s.interests) && s.interests.length, c.id)
  assert([c.name,s.company,s.role,s.relationship,s.note,...s.interests].every(nonempty), c.id)
  assert(!JSON.stringify(c).includes('PG-'), c.id)
  const key = data.dataset + '-' + c.id.toLowerCase()
  return {
    context: 'icp',
    kind: 'note',
    people: [c.name],
    companies: [s.company],
    tags: ['demo', 'synthetic', data.dataset, key],
    sources: ['file:contacts.json#' + c.id],
    content: [
      '[DEMO ONLY ' + data.dataset + ' ' + c.id + '] ' + c.name + '.',
      'Fictional identity.',
      'SIMULATION ONLY. No verified customer status or real orders.',
      'Fictional account: ' + s.company + '. Role: ' + s.role + '. ' + s.relationship,
      'Test birthday (MM-DD): ' + s.birthday_mm_dd + '.',
      'Simulated account revenue for 12 months to ' + data.as_of + ': PLN ' + s.revenue_12m_pln + '.',
      'Gifts in simulation: ' + (s.gifts_allowed ? 'allowed' : 'blocked') + '.',
      ...(s.interests.length ? ['Demo interests: ' + s.interests.join(', ') + '.'] : []),
      'Fictional note dated ' + s.note_on + ': ' + s.note
    ].join(' ')
  }
})

const payload = JSON.stringify({memories}, null, 2) + '\n'
if (action === '--memories') {
  // The target brain and local author are deliberately omitted.
  process.stdout.write(payload)
} else {
  const catalog = JSON.parse(read('products.json'))
  const {products} = catalog
  assert(catalog.mode === 'demo_only' && catalog.dataset === data.dataset && catalog.currency === 'PLN')
  assert(products.length === 10 && unique(products.map(p => p.sku)) && unique(products.map(p => p.name)))
  const allowed = ['sku','name','description','price_pln','delivery_pln','delivery_days','available','offer']
  const render = p => [
    '# ' + p.name, '',
    '**Oferta demonstracyjna ' + p.sku + '** · Produkt i cena są fikcyjne. Zakup jest wyłączony.', '',
    p.description, '',
    '| Cena | Dostawa | Razem | Czas dostawy | Dostępność |',
    '|---:|---:|---:|---|---|',
    '| ' + p.price_pln + ' zł | ' + p.delivery_pln + ' zł | **' + (p.price_pln + p.delivery_pln) +
      ' zł** | ' + p.delivery_days + ' dni | ' + (p.available ? 'Dostępny' : 'Niedostępny') + ' |', ''
  ].join('\n')
  for (const p of products) {
    assert.deepEqual(Object.keys(p).sort(), [...allowed].sort())
    assert(/^PG-\d{3}$/.test(p.sku) && p.offer === 'oferty/' + p.sku + '.md')
    assert(nonempty(p.name) && nonempty(p.description) && typeof p.available === 'boolean')
    assert([p.price_pln,p.delivery_pln,p.delivery_days].every(amount) && p.price_pln > 0)
    assert(!contacts.some(c => JSON.stringify(p).includes(c.name) || JSON.stringify(p).includes(c.id)))
  }
  if (action === '--build') {
    mkdirSync(local('oferty/'), {recursive:true})
    for (const p of products) writeFileSync(local(p.offer), render(p))
    writeFileSync(local('import-gtm.json'), payload)
  }
  assert.equal(read('import-gtm.json'), payload, 'Odśwież import przez node prepare.mjs --build')
  for (const p of products) assert.equal(read(p.offer), render(p), 'Odśwież oferty przez node prepare.mjs --build')
  console.log('OK · 10 kontaktów · 10 ofert · 10 zgodnych kart · bez zapisanych przypisań')
}
