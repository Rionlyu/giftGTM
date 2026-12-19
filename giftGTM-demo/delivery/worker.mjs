import {search, verify, readiness, createGift, readGift, createShipment} from './providers.mjs'

const sdk = 'https://sandbox-easy-geowidget-sdk.easypack24.net'
const headers = {
  'cache-control':'private, no-store', 'referrer-policy':'no-referrer',
  'x-content-type-options':'nosniff', 'x-robots-tag':'noindex, nofollow',
  'content-security-policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
}
const json = (body,status=200) => Response.json(body,{status,headers})
const fail = (status,error) => json({error},status)
const html = body => new Response(body,{headers:{...headers,'content-type':'text/html;charset=utf-8'}})

function widget(token) {
  if (!token || !/^[\w.=-]+$/.test(token)) return fail(404,'Mapa niedostępna')
  const response = html('<!DOCTYPE html><html lang="pl"><meta charset="utf-8">' +
    '<link rel="stylesheet" href="' + sdk + '/inpost-geowidget.css">' +
    '<style>body{margin:0}inpost-geowidget{display:block;height:100vh}</style>' +
    '<script>function handlePointSelection(p){const point=p.detail||p.details||p;' +
    'if(point.name)parent.postMessage({locker:point.name},location.origin)}' +
    'document.addEventListener("handlePointSelection",handlePointSelection)</script>' +
    '<script defer src="' + sdk + '/inpost-geowidget.js"></script>' +
    '<inpost-geowidget token="' + token + '" language="pl" config="parcelCollect" ' +
    'onpoint="handlePointSelection"></inpost-geowidget></html>')
  response.headers.set('content-security-policy',"frame-ancestors 'self'; base-uri 'none'; script-src 'unsafe-inline' " + sdk + "; object-src 'none'")
  response.headers.set('referrer-policy','origin')
  return response
}

async function invitation(request,env) {
  const match = /^([\w-]{43})$/.exec(request.headers.get('x-gift-token') || '')
  if (!match) return
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(match[1]))
  const id = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('')
  const entry = JSON.parse(env.INVITATIONS || '{}')[id]
  if (entry?.expires > Date.now() && /^PG-\d{3}$/.test(entry.sku)) return {...entry,id}
}

const read = (db, id) => db.prepare('SELECT * FROM choices WHERE invitation=?').bind(id).first()
async function advance(env, row) {
  const db = env.DB
  const id = row.invitation
  if (!row.point || !readiness(env,row.sku).ready) return
  // A conditional claim precedes every external POST. An unknown outcome needs manual reconciliation.
  const claim = async (before,after) => (await db.prepare(
    'UPDATE choices SET stage=? WHERE invitation=? AND stage=?'
  ).bind(after,id,before).run()).meta.changes === 1
  if (['selected','pending'].includes(row.stage)) {
    if (!await claim(row.stage,'goody')) return
    try {
      const gift = row.goody_id ? await readGift(env,row.goody_id) : await createGift(env,row.sku)
      const next = gift.send_status === 'complete' ? 'ordered' :
        gift.send_status === 'pending' ? 'pending' : 'goody_check'
      await db.prepare('UPDATE choices SET stage=?,goody_id=?,goody_status=? WHERE invitation=?')
        .bind(next,gift.id,gift.send_status,id).run()
    } catch {
      await claim('goody','goody_check')
      return
    }
    row = await read(db,id)
  }
  if (row.stage !== 'ordered' || !await claim('ordered','shipx')) return
  try {
    const shipment = await createShipment(env,row)
    await db.prepare('UPDATE choices SET stage=?,shipx_id=?,shipx_status=?,tracking=? WHERE invitation=?')
      .bind('recorded',String(shipment.id),shipment.status,shipment.tracking_number || null,id).run()
  } catch {
    await claim('shipx','shipx_check')
  }
}

async function route(request,env,assets) {
  const {pathname,origin,searchParams} = new URL(request.url)
  const {method} = request
  if (method === 'GET' && pathname === '/') return html(assets.html)
  if (method === 'GET' && pathname === '/app.js') return new Response(assets.js,{
    headers:{...headers,'content-type':'text/javascript;charset=utf-8'}
  })
  if (method === 'GET' && pathname === '/map') return widget(env.GEOWIDGET_SANDBOX_TOKEN)
  if (!['/api/gift','/api/points','/api/choice','/api/resume'].includes(pathname))
    return fail(404,'Nie ma takiej strony.')
  const invite = await invitation(request,env)
  const product = assets.catalog[invite?.sku]
  if (!invite || !product) return fail(410,'Ten link wygasł lub jest nieprawidłowy. Poproś o nowe zaproszenie.')
  const {id,sku,expires} = invite
  const db = env.DB
  const status = async () => {
    const row = await read(db,id)
    const setup = readiness(env,sku)
    return json({
      ...product, expires, map:Boolean(env.GEOWIDGET_SANDBOX_TOKEN),
      choice:row && {stage:row.stage, point:row.point, address:row.address,
        goody:row.goody_status, shipx:row.shipx_status, setup,
        resume:['selected','pending','ordered'].includes(row.stage) && setup.ready}
    })
  }
  if (method === 'GET' && pathname === '/api/gift') return status()
  if (method === 'GET' && pathname === '/api/points') {
    const q = searchParams.get('q') || ''
    if (q.length > 60) return fail(400,'Wpisz nazwę miejscowości lub kod punktu.')
    return json(await search(q,Number(searchParams.get('page') || 1),assets.backup))
  }
  if (method !== 'POST' || !['/api/choice','/api/resume'].includes(pathname)) return fail(405,'Niedozwolona metoda.')
  if (request.headers.get('origin') !== origin) return fail(403,'Otwórz link z wiadomości.')
  if (pathname === '/api/choice') {
    // Choice in the body only. Receiving or scanning a link cannot confirm a gift.
    if (request.headers.get('content-type') !== 'application/json' ||
        Number(request.headers.get('content-length')) > 256) return fail(400,'Sprawdź dane.')
    const body = await request.json().catch(() => null)
    if (!body || (body.action !== 'decline' && (body.action !== 'accept' ||
        typeof body.point !== 'string'))) return fail(400,'Sprawdź wybór.')
    const accept = body.action === 'accept'
    const point = accept ? await verify(body.point,assets.backup) : null
    if (accept && !point) return fail(422,'Punkt jest niedostępny w testowej sieci InPost. Wybierz inny Paczkomat.')
    if (Date.now() >= expires) return fail(410,'Link wygasł.')
    const inserted = await db.prepare('INSERT INTO choices (invitation,sku,point,address,decided_at,stage) ' +
      'VALUES(?,?,?,?,?,?) ON CONFLICT(invitation) DO NOTHING')
      .bind(id,sku,point?.name ?? null,point?.address ?? null,Date.now(),accept?'selected':'declined').run()
    if (!inserted.meta.changes || !accept) return status()
  }
  const row = await read(db,id)
  if (row) await advance(env,row)
  return status()
}

export function createApp(assets) {
  return {async fetch(request,env) {
    try { return await route(request,env,assets) }
    catch { return fail(503,'Usługa jest chwilowo niedostępna. Odśwież stronę, żeby sprawdzić wynik.') }
  }}
}
