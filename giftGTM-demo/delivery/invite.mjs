// Run locally only. Validate the approved subset against the same preview as the board.
import {execFileSync} from 'node:child_process'
import {randomBytes, createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const [origin, date, mode, ...extra] = process.argv.slice(2)
const url = new URL(origin)
assert(url.origin === origin && (url.protocol === 'https:' ||
  ['localhost','127.0.0.1'].includes(url.hostname) && url.protocol === 'http:'))
assert(!extra.length && ['--brain','--snapshot'].includes(mode))
const {approved, total, notes} = JSON.parse(readFileSync(0,'utf8'))
assert(Array.isArray(approved) && approved.length && new Set(approved.map(a => a.id)).size === approved.length)
const {results} = JSON.parse(execFileSync(process.execPath, ['preview.mjs', date, mode], {
  cwd: new URL('../', import.meta.url), input: JSON.stringify(notes ?? [])
}))
const invitations = {}
const expires = Date.now() + 72 * 3600000
let sum = 0
const links = approved.map(({id, sku}) => {
  const match = results.find(r => r.id === id && r.occasion === 'urodziny')
  const offer = match?.options.find(o => o.sku === sku)
  assert(offer, 'Niedozwolony wybór dla ' + id)
  sum += offer.total
  const token = randomBytes(32).toString('base64url')
  const hash = createHash('sha256').update(token).digest('hex')
  invitations[hash] = {sku, expires}
  return {id, sku, url:origin + '/#' + token}
})
assert.equal(sum, total, 'Kwota nie zgadza się z zaakceptowaną sumą z dostawą')
console.log(JSON.stringify({invitations, links, expires:new Date(expires).toISOString()}))
