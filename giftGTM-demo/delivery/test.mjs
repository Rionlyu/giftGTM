import assert from 'node:assert/strict'
import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {database} from './sqlite.mjs'
import {createApp} from './worker.mjs'
import {assets} from './build.mjs'
import {search,verify} from './providers.mjs'

const origin = 'https://test.invalid'
const app = createApp(assets())
const approved = [{id:'C01',sku:'PG-725'},{id:'C03',sku:'PG-854'}]
function issue(rows=approved,total=481) {
  return JSON.parse(execFileSync(process.execPath,['invite.mjs',origin,'2026-12-19','--snapshot'],{
    cwd:new URL('.',import.meta.url), input:JSON.stringify({approved:rows,total}),stdio:'pipe'
  }))
}
const result = issue()
const token = result.links[0].url.split('#')[1]
const giftId = 'c41b9767-0098-40b1-b0f0-f02d25763f80'
const keys = {GOODY_SANDBOX_KEY:'test-goody',GOODY_PG_725:giftId,
  SHIPX_SANDBOX_TOKEN:'test-inpost',SHIPX_SANDBOX_ORG:'123'}
const accept = {action:'accept',point:'POZ006'}
const decline = {action:'decline'}
function setup(t, config={}, failure='') {
  const env = {DB:database(), INVITATIONS:JSON.stringify(result.invitations), ...config}
  const calls = []
  t.after(()=>env.DB.close())
  t.mock.method(globalThis,'fetch',async (url,opt) => {
    const body = opt.body && JSON.parse(opt.body)
    calls.push({url,opt,body})
    if (url.startsWith('https://sandbox-api-shipx-pl.easypack24.net/v1/points?')) {
      const p = {name:'POZ006',type:['parcel_locker'],functions:['parcel_collect'],
        status:failure === 'offline' ? 'NonOperating' : 'Operating',address:{line1:'Test',line2:'Poznań'}}
      return Response.json({count:1,items:[p]})
    }
    if (url === 'https://api.sandbox.ongoody.com/v1/order_batches') {
      if (failure === 'goody') throw Error('timeout')
      return Response.json({id:giftId,send_status:failure === 'pending' ? 'pending' : 'complete'})
    }
    if (url === 'https://api.sandbox.ongoody.com/v1/order_batches/' + giftId)
      return Response.json({id:giftId,send_status:'complete'})
    if (url === 'https://sandbox-api-shipx-pl.easypack24.net/v1/organizations/123/shipments')
      return failure === 'shipx' ? new Response('',{status:401}) : Response.json({id:12345,status:'created'})
    throw Error('Unexpected request')
  })
  const req = async (path,body,secret=token,site=origin) => {
    const res = await app.fetch(new Request(origin + '/api/' + path,{
      headers:{'x-gift-token':secret,origin:site,'content-type':'application/json'},
      method:body ? 'POST' : 'GET',body:JSON.stringify(body)
    }),env)
    return {status:res.status,...await res.json()}
  }
  return {env,req,calls,posts:()=>calls.filter(c => c.body)}
}

test('approved batch, distinct URLs, no notes, totals and budget',()=>{
  assert.equal(result.links.length,2)
  assert.notEqual(result.links[0].url,result.links[1].url)
  assert(!JSON.stringify(result.invitations).includes(token))
  assert.throws(()=>issue(approved,400))
  assert.throws(()=>issue([approved[0],approved[0]],586))
  assert.throws(()=>issue([{id:'C02',sku:'PG-725'}],293))
})
test('invalid, expired and cross-site requests do not create choices',async t=>{
  const {req,env,calls} = setup(t)
  assert.equal((await req('gift',undefined,'x'.repeat(43))).status,410)
  assert.equal((await req('choice',accept,token,'https://other.invalid')).status,403)
  assert.equal((await req('choice')).status,405)
  assert.equal((await req('gift')).choice,null)
  env.INVITATIONS = JSON.stringify(result.invitations,(key,val)=>key==='expires'?1:val)
  assert.equal((await req('choice',accept)).status,410)
  assert.equal(calls.length,0)
})
test('map token appears only on map, fallback supports Polish letters',async t=>{
  const {req,env,calls} = setup(t)
  const gift = await req('gift')
  assert.equal(gift.map,false)
  assert.deepEqual(Object.keys(gift).sort(),['choice','expires','image','map','name','status'])
  env.GEOWIDGET_SANDBOX_TOKEN = 'widget-test'
  assert.equal((await req('gift')).map,true)
  const html = await (await app.fetch(new Request(origin + '/map'),env)).text()
  assert.match(html,/sandbox-easy-geowidget-sdk/)
  assert.match(html,/config="parcelCollect"/)
  assert(!html.includes(token))
  assert.equal((await req('points?q=pozna%C5%84')).list[0].name,accept.point)
  assert.equal(new URL(calls[0].url).searchParams.get('city'),'Poznań')
})
test('invalid and inactive points rejected',async t=>{
  const {req,posts} = setup(t,keys,'offline')
  assert.equal((await req('choice',accept)).status,422)
  assert.equal((await req('choice',{...accept,point:'../xyz'})).status,422)
  assert.equal((await req('gift')).choice,null)
  assert.equal(posts().length,0)
})
test('fallback uses only saved sandbox points and never overrides a live refusal',async t=>{
  const backup = {'Poznań':[{name:'POZ006',address:'Test, 61-001 Poznań'}]}
  const net = t.mock.method(globalThis,'fetch',async()=>new Response('',{status:503}))
  assert.equal((await search('poznań',1,backup)).list.length,1)
  assert.equal((await search('61-001',1,backup)).list[0].name,accept.point)
  assert.equal((await verify(accept.point,backup)).address,backup['Poznań'][0].address)
  assert.equal(await verify('POZ666',backup),undefined)
  net.mock.mockImplementation(async()=>Response.json({items:[],count:0}))
  assert.equal(await verify(accept.point,backup),undefined)
})
test('missing SKU never sends the demo recipient a substitute',async t=>{
  const {req,posts} = setup(t,{...keys,GOODY_PG_725:undefined})
  const {choice} = await req('choice',accept)
  assert.equal(choice.setup.goodyReady,true)
  assert.equal(choice.setup.mapped,false)
  assert.equal(choice.resume,false)
  assert.equal(posts().length,0)
})
test('decline is final, even after resume',async t=>{
  const {req,posts} = setup(t,keys)
  for (const [path,action] of [['choice',decline],['resume',{}],['choice',accept]])
    assert.equal((await req(path,action)).choice.stage,'declined')
  assert.equal(posts().length,0)
})
test('no credentials saves only point, allows resume, never duplicates',async t=>{
  const {req,env,posts} = setup(t)
  assert.equal((await req('choice',accept)).choice.stage,'selected')
  assert.equal((await req('gift')).choice.point,'POZ006')
  assert.equal(posts().length,0)
  Object.assign(env,keys)
  await Promise.all([req('resume',{}),req('resume',{})])
  assert.equal((await req('gift')).choice.stage,'recorded')
  assert.equal(posts().length,2)
})
test('concurrent accept, fixed sandbox endpoints and synthetic contacts',async t=>{
  const {req,posts} = setup(t,keys)
  await Promise.all([req('choice',accept),req('choice',accept)])
  assert.equal((await req('choice',decline)).choice.stage,'recorded')
  assert.equal(posts().length,2)
  const [g,s] = posts()
  assert.equal(g.body.send_method,'link_multiple_custom_list')
  assert.equal(g.body.cart.items[0].product_id,giftId)
  assert.equal(g.body.recipients[0].email,'gift-demo@example.com')
  assert.equal(s.body.custom_attributes.target_point,accept.point)
  assert.equal(s.body.receiver.email,'gift-demo@example.com')
  assert.equal(s.opt.redirect,'error')
  assert.equal(g.opt.headers.authorization,'Bearer test-goody')
  assert.equal(s.opt.headers.authorization,'Bearer test-inpost')
})
for (const stage of ['goody','shipx','pending']) test('upstream state ' + stage,async t=>{
  const {req,posts} = setup(t,keys,stage)
  const first = await req('choice',accept)
  const next = await req('resume',{})
  assert.equal(first.choice.stage,stage==='pending'?'pending':stage+'_check')
  assert.equal(next.choice.stage,stage==='pending'?'recorded':stage+'_check')
  assert.equal(posts().length,stage==='goody'?1:2)
})
