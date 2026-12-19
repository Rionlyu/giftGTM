import {createServer} from 'node:http'
import {createApp} from './worker.mjs'
import {assets} from './build.mjs'
import {database} from './sqlite.mjs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const app = createApp(assets())
const origin = 'http://127.0.0.1:4189'
const env = {...process.env, DB:database(process.env.INVITATIONS ? fileURLToPath(new URL('local.sqlite',import.meta.url)) : ':memory:')}
let preview
if (!env.INVITATIONS) {
  // Ephemeral local preview. It must not be able to place orders, even if a key was inherited.
  delete env.GOODY_SANDBOX_KEY
  const demo = JSON.parse(execFileSync(process.execPath,['invite.mjs',origin,'2026-12-19','--snapshot'],{
    cwd:new URL('.',import.meta.url),
    input:JSON.stringify({approved:[{id:'C01',sku:'PG-725'}],total:293})
  }))
  env.INVITATIONS = JSON.stringify(demo.invitations)
  preview = demo.links[0].url
}
createServer(async (req,res) => {
  try {
    if ('http://' + req.headers.host !== origin || !req.url.startsWith('/')) throw Error()
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > 256) throw Error()
      chunks.push(chunk)
    }
    const result = await app.fetch(new Request(origin + req.url,{
      method:req.method, headers:req.headers, body:size ? Buffer.concat(chunks) : undefined
    }), env)
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  } catch {res.writeHead(400).end()}
}).listen(4189,'127.0.0.1',() => console.log(preview || origin))
