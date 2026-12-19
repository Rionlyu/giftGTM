// Minimal D1 adapter for local tests, backed by the same SQL migration as the Site.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'

export function database(file=':memory:') {
  const db = new DatabaseSync(file)
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='choices'").get())
    db.exec(readFileSync(new URL('drizzle/0000_choices.sql', import.meta.url),'utf8'))
  return {
    prepare(sql) {
      const stmt = db.prepare(sql)
      return {bind(...args) {
        return {first:()=>stmt.get(...args) ?? null, run:()=>({meta:stmt.run(...args)})}
      }}
    },
    close:()=>db.close()
  }
}
