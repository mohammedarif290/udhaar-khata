import { balance, db, today, type Entry, type Customer, type LedgerDB } from './data'
import { MAX } from './amount'
import { validDate } from './commands'

type Move = { customer: string; kind: Entry['kind']; paise: number; date: string; note: string; expected: number; reverses?: string }
export type CommandWrite = { create: Customer } | { move: Move }
export async function applyCommands(operation: string, writes: CommandWrite[], store: LedgerDB = db) {
 if (!/^[a-f0-9-]{36}$/i.test(operation) || writes.length < 1 || writes.length > 5) throw Error('entryError')
 return store.transaction('rw',store.customers,store.entries,async () => {
   const rows = await store.entries.toArray(), customers = await store.customers.toArray()
   const now = Date.now()
   let total = rows.reduce((sum,e)=>sum+e.paise,0)
   const additions: Entry[] = []
   const newCustomers: Customer[] = []
   for (const [index,write] of writes.entries()) {
     const id = operation + ':' + index
     if ('create' in write) {
       const name = write.create.name.trim()
       if (!name || name.length > 80) throw Error('customerError')
       if ([...customers,...newCustomers].some(c=>c.id===id || c.name.trim().normalize('NFC').toLowerCase()===name.normalize('NFC').toLowerCase())) throw Error('duplicate')
       newCustomers.push({id,name,phone:'',address:''})
       continue
     }
     const m = write.move
     if (!customers.some(c=>c.id===m.customer) || !['gave','got'].includes(m.kind) ||
       !Number.isSafeInteger(m.paise) || m.paise <= 0 || m.paise > MAX || !validDate(m.date) || m.date > today() || m.note.length > 250) throw Error('entryError')
     if (rows.some(e=>e.id===id)) throw Error('duplicate')
     if (balance([...rows,...additions].filter(e=>e.customer===m.customer))!==m.expected) throw Error('balanceChanged')
     if (m.reverses) {
       const prior = rows.find(e=>e.id===m.reverses)
       if (!prior || prior.reverses || prior.customer!==m.customer || prior.kind===m.kind || prior.paise!==m.paise ||
         [...rows,...additions].some(e=>e.reverses===m.reverses)) throw Error('duplicate')
     } else if (rows.some(e => !e.reverses && now-e.created >= 0 && now-e.created < 20000 &&
       !rows.some(r=>r.reverses===e.id) && e.customer===m.customer && e.kind===m.kind && e.paise===m.paise && e.date===m.date && e.note===m.note)) throw Error('duplicate')
     total += m.paise
     if (!Number.isSafeInteger(total)) throw Error('entryError')
     additions.push({id,customer:m.customer,kind:m.kind,paise:m.paise,date:m.date,note:m.note,created:now+index,...(m.reverses?{reverses:m.reverses}:{})})
   }
   await store.customers.bulkAdd(newCustomers)
   await store.entries.bulkAdd(additions)
 })
}


