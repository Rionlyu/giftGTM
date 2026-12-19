// Read-only eligibility check. Codex evaluates the actual fit from the notes.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const {policy, as_of, dataset, mode} = read('contacts.json')
const catalog = read('products.json')
assert(mode === 'demo_only' && dataset === 'giftgtm-fiction-v1' && catalog.dataset === dataset &&
  catalog.mode === mode && catalog.currency === 'PLN' && policy.include_delivery &&
  policy.human_approval_required && policy.real_orders_enabled === false)
const [date = as_of, source = '--snapshot', ...extra] = process.argv.slice(2)
assert(!extra.length && ['--snapshot', '--brain'].includes(source))
const day = 86400000
const start = Date.parse(date)
const iso = t => new Date(t).toISOString().slice(0, 10)
assert(Number.isFinite(start) && iso(start) === date, 'Podaj datę YYYY-MM-DD')
const year = Number(date.slice(0, 4))
const years = [year - 1, year, year + 1, year + 2]
const dates = mmdd => years.map(y => y + '-' + mmdd).map(d => [d, Date.parse(d)])
  .filter(([d, t]) => Number.isFinite(t) && iso(t) === d).map(([, t]) => t)
const upcoming = t => t >= start && t <= start + policy.lookahead_days * day
const holiday = dates(policy.holiday_mm_dd).find(upcoming)
const notes = source === '--brain' ? JSON.parse(readFileSync(0, 'utf8')) :
  read('import-gtm.json').memories.map(m => m.content)
assert(Array.isArray(notes) && notes.length === 10, 'Sprawdź liczbę aktywnych notatek w zestawie')
const tiers = [...policy.tiers].sort((a,b) => b.min_revenue_12m_pln - a.min_revenue_12m_pln)
const ids = new Set()
const results = []
for (const note of notes) {
  const id = note.match(/^\[DEMO ONLY giftgtm-fiction-v1 (C\d{2})\]/)?.[1]
  assert(id && !ids.has(id), 'Brak lub duplikat identyfikatora')
  ids.add(id)
  const birthday = note.match(/Test birthday \(MM-DD\): (\d\d-\d\d)\./)?.[1]
  const revenue = Number(note.match(/Simulated account revenue for 12 months to [\d-]+: PLN (\d+)\./)?.[1])
  const allowed = note.match(/Gifts in simulation: (allowed|blocked)\./)?.[1]
  assert(birthday && Number.isSafeInteger(revenue) && allowed, 'Sprawdź dane ' + id)
  const birthdays = dates(birthday)
  const bday = birthdays.find(upcoming)
  const skipHoliday = holiday === undefined || revenue < policy.holiday_min_revenue_pln ||
    birthdays.some(t => Math.abs(t - holiday) <= policy.birthday_priority_within_days * day)
  const due = bday ?? (skipHoliday ? undefined : holiday)
  if (due === undefined) continue
  const limit = tiers.find(t => revenue >= t.min_revenue_12m_pln)?.max_total_pln ?? 0
  const days = (due - start) / day
  const options = catalog.products
    .filter(p => allowed === 'allowed' && p.available && p.delivery_days <= days &&
      p.price_pln + p.delivery_pln <= limit)
    .map(p => ({sku: p.sku, total: p.price_pln + p.delivery_pln, eta: iso(start + day*p.delivery_days)}))
    .sort((a,b) => a.sku.localeCompare(b.sku))
  results.push({id, occasion: bday === undefined ? 'święta' : 'urodziny', date: iso(due), days, limit,
    status: allowed === 'blocked' ? 'zakaz' : options.length ? 'do oceny' : 'brak dostępnej oferty', options})
}
results.sort((a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
console.log(JSON.stringify({date, source, checked: ids.size, mode, results}, null, 2))
