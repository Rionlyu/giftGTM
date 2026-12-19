const shipx = 'https://sandbox-api-shipx-pl.easypack24.net/v1'
const goody = 'https://api.sandbox.ongoody.com/v1/order_batches'
const code = /^[A-Z0-9_-]{2,24}$/
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

async function api(url, key, body) {
  const headers = {accept:'application/json'}
  if (key) headers.authorization = 'Bearer ' + key
  if (body) headers['content-type'] = 'application/json'
  const ctrl = new AbortController()
  const timer = setTimeout(()=>ctrl.abort(),body ? 9000 : 5500)
  try {
    const response = await fetch(url, {
      headers, redirect:'error', signal:ctrl.signal,
      method: body ? 'POST' : 'GET', body:JSON.stringify(body)
    })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    return await response.json()
  } finally {clearTimeout(timer)}
}

async function points(filter) {
  const params = new URLSearchParams({
    type:'parcel_locker_only', functions:'parcel_collect', status:'Operating', per_page:'50', ...filter
  })
  const {items, count} = await api(shipx + '/points?' + params)
  const list = items.filter(p => code.test(p.name) && p.status === 'Operating' &&
    p.type?.includes('parcel_locker') && p.functions?.includes('parcel_collect') &&
    p.address?.line1 && p.address.line2).map(p => ({
      name:p.name, address:p.address.line1 + ', ' + p.address.line2
    }))
  return {list, count}
}

export async function search(query, page, backup) {
  const q = query.trim().normalize('NFC')
  const postcode = /^\d{2}-\d{3}$/.test(q)
  const byName = /\d/.test(q) && code.test(q.toUpperCase())
  if ((!byName && !/^[\p{L} .-]{2,60}$/u.test(q)) || !Number.isInteger(page) || page < 1 || page > 100)
    return {list:[], count:0}
  const city = q.toLowerCase().replace(/(^|[ -])\p{L}/gu, part => part.toUpperCase())
  const filter = postcode ? {post_code:q} : byName ? {name:q.toUpperCase()} : {city}
  try {return await points({...filter,page:String(page)})}
  catch (e) {
    if (!backup) throw e
    console.warn('ShipX points',/^HTTP \d+$/.test(e.message) ? e.message : e.name)
    const records = byName ? Object.values(backup).flat().filter(p =>
      postcode ? p.address.includes(', '+q+' ') : p.name===filter.name) : backup[city] || []
    return {list:records.slice((page-1)*50,page*50), count:records.length, cached:true}
  }
}

export async function verify(name,backup) {
  if (!code.test(name)) return
  return (await search(name,1,backup)).list.find(p => p.name === name)
}

export function readiness(env, sku) {
  const mapped = uuid.test(env['GOODY_' + sku.replace('-', '_')])
  const goodyReady = Boolean(env.GOODY_SANDBOX_KEY)
  const shipxReady = Boolean(env.SHIPX_SANDBOX_TOKEN && /^[1-9]\d*$/.test(env.SHIPX_SANDBOX_ORG))
  return {mapped,goodyReady,shipxReady,ready:goodyReady && mapped && shipxReady}
}

// These two sandbox records are independent. Goody never sends its own invitation.
export async function createGift(env, sku) {
  const order = await api(goody, env.GOODY_SANDBOX_KEY, {
    from_name:'giftGTM', send_method:'link_multiple_custom_list',
    recipients:[{first_name:'Jan', last_name:'Testowy', email:'gift-demo@example.com'}],
    cart:{items:[{product_id:env['GOODY_' + sku.replace('-', '_')], quantity:1}]},
    payment_method_id:'COMMERCE_STORED_VALUE', message:'Test giftGTM'
  })
  if (!uuid.test(order.id) || !order.send_status) throw new Error('Goody')
  return order
}

export async function readGift(env, id) {
  if (!uuid.test(id)) throw new Error('Goody')
  const order = await api(goody + '/' + id, env.GOODY_SANDBOX_KEY)
  if (order.id !== id || !order.send_status) throw new Error('Goody')
  return order
}

export async function createShipment(env, choice) {
  const shipment = await api(shipx + '/organizations/' + env.SHIPX_SANDBOX_ORG +
    '/shipments', env.SHIPX_SANDBOX_TOKEN, {
      receiver:{first_name:'Jan', last_name:'Testowy', phone:'111222333', email:'gift-demo@example.com'},
      parcels:{template:choice.sku === 'PG-725' ? 'small' : 'medium'},
      custom_attributes:{sending_method:'dispatch_order', target_point:choice.point},
      service:'inpost_locker_standard', reference:'giftGTM-' + choice.goody_id
    })
  if (!/^\d+$/.test(shipment.id) || !shipment.status) throw new Error('ShipX')
  return shipment
}
