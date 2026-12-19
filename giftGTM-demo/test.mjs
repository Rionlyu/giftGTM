// Regression checks with synthetic input only. These choices test eligibility, not personal fit.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'

const cwd = new URL('.', import.meta.url)
const run = (args, input) => execFileSync(process.execPath, args, {
  cwd, encoding:'utf8', input:JSON.stringify(input), stdio:'pipe'
})
const date = '2026-12-19'
run(['prepare.mjs'])
const notes = JSON.parse(readFileSync(new URL('import-gtm.json', cwd), 'utf8')).memories.map(m => m.content)
const snapshot = JSON.parse(run(['preview.mjs', date, '--snapshot']))
const brainInput = JSON.parse(run(['preview.mjs', date, '--brain'], notes))
assert.deepEqual(brainInput.results, snapshot.results)
const birthdays = snapshot.results.filter(r => r.occasion === 'urodziny')
assert.deepEqual(birthdays.map(r => [r.date, r.limit]), [
  ['2026-12-29', 100], ['2026-12-31', 500], ['2027-01-02', 500]
])

const reviews = birthdays.map(r => ({
  id:r.id, sku:r.options[0].sku, relationship:'Test', need:'Test', reason:'Test'
}))
const render = (rows, source = '--snapshot', data = notes) => {
  const html = run(['board.mjs', date, source], {reviews:rows, notes:source === '--brain' ? data : undefined})
  new Script(html.match(/<script>([\s\S]+?)<\/script>/)[1])
  const json = html.match(/id="giftgtm-input">([\s\S]+?)<\/script>/)[1]
  return JSON.parse(json).cards
}
const cards = render(reviews)
assert.deepEqual(cards, render(reviews, '--brain'))
assert(cards.every(c => c.total <= c.limit && c.eta <= c.date))
const [first, ...others] = reviews
const skipped = {...first, excluded:[first.sku]}
assert.throws(() => render([skipped, ...others]), /Sprawdź odrzucone/)
const noMatch = render([{...skipped, sku:null}, ...others])
assert.equal(noMatch[0].product, undefined)
assert(noMatch[0].canSearch)
const changed = render([{...skipped, sku:birthdays[0].options[1].sku}, ...others])
assert.deepEqual(changed.slice(1), cards.slice(1))
assert.notEqual(changed[0].product.sku, first.sku)
const blocked = notes.map(note => note.replace('Gifts in simulation: allowed.', 'Gifts in simulation: blocked.'))
assert.throws(() => render(reviews, '--brain', blocked), /Niedopuszczalna oferta/)
assert(render(reviews.map(r => ({...r, sku:null})), '--brain', blocked).every(c => !c.canSearch))
assert.throws(() => render(others), /dokładnie jedna ocena/)
console.log('OK · dane fikcyjne · przełom roku · limity · wykluczenia · zakaz prezentów')
