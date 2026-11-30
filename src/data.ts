import Dexie, { type Table } from 'dexie'

export type Customer = { id: string; name: string; phone: string; address: string }
export type Entry = { id: string; customer: string; kind: 'gave' | 'got'; paise: number; date: string; note: string; created: number; reverses?: string }
import { MAX } from './amount'
export { amount } from './amount'
export const phoneOK = (s: string) => /^[6-9]\d{9}$/.test(s)
export const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-')
export const dateOK = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && today(new Date(s + 'T12:00:00')) === s
export const money = (n: number, decimals = true) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: decimals ? 2 : 0 }).format(n / 100)
export const signed = (entry: Entry) => entry.kind === 'gave' ? entry.paise : -entry.paise
export const balance = (entries: Entry[]) => entries.reduce((sum, e) => sum + signed(e), 0)
export function ledger(entries: Entry[]) {
  let running = 0
  return [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.created - b.created || a.id.localeCompare(b.id))
    .map(entry => ({ ...entry, running: running += signed(entry) })).reverse()
}
export class LedgerDB extends Dexie {
  customers!: Table<Customer, string>
  entries!: Table<Entry, string>
  constructor(name = 'udhaar-khata') {
    super(name)
    this.version(1).stores({ customers: 'id,phone', entries: 'id,customer,date' })
  }
}
export const db = new LedgerDB()
const nonempty = (s: unknown, max: number): s is string => typeof s === 'string' && !!s.trim() && s.length <= max
const bounded = (s: unknown, max: number) => typeof s === 'string' && s.length <= max
function validCustomer(c: Customer) {
  return c && nonempty(c.id, 100) && nonempty(c.name, 80) && typeof c.phone === 'string' && (!c.phone || phoneOK(c.phone)) && bounded(c.address, 250)
}
function validEntry(e: Entry) {
  return e && nonempty(e.id, 100) && nonempty(e.customer, 100) && ['gave', 'got'].includes(e.kind) &&
    Number.isSafeInteger(e.paise) && e.paise > 0 && e.paise <= MAX && typeof e.date === 'string' && dateOK(e.date) &&
    (e.reverses===undefined || nonempty(e.reverses,100) && e.reverses!==e.id) && bounded(e.note, 250) && Number.isSafeInteger(e.created) && e.created >= 0
}
export async function saveCustomer(c: Customer, store = db, editing = false) {
  if (!validCustomer(c)) throw new Error('customerError')
  await store.transaction('rw', store.customers, async () => {
    if (editing && !await store.customers.get(c.id)) throw new Error('missing')
    if (c.phone && (await store.customers.where('phone').equals(c.phone).toArray()).some(row => row.id !== c.id)) throw new Error('duplicate')
    await store.customers.put(c)
  })
}
export async function saveEntry(e: Entry, store = db, editing = false) {
  if (!validEntry(e)) throw new Error('entryError')
  await store.transaction('rw', store.customers, store.entries, async () => {
    if (!await store.customers.get(e.customer) || (editing && !await store.entries.get(e.id))) throw new Error('missing')
    const rows = await store.entries.toArray()
    if (editing && rows.some(row => row.reverses === e.id || row.id === e.id && row.reverses)) throw Error('entryLocked')
    const total = rows.reduce((sum, row) => sum + (row.id === e.id ? 0 : row.paise), e.paise)
    if (total > Number.MAX_SAFE_INTEGER) throw new Error('entryError')
    await store.entries.put(e)
  })
}
export const deleteEntry = (id: string, store = db) => store.transaction('rw', store.entries, async () => {
  if (await store.entries.filter(row => row.reverses===id || row.id===id && !!row.reverses).count()) throw Error('entryLocked')
  await store.entries.delete(id)
})
export const deleteCustomer = (id: string, store = db) => store.transaction('rw', store.customers, store.entries, async () => {
  await store.entries.where('customer').equals(id).delete()
  await store.customers.delete(id)
})
export const backup = (store = db) => store.transaction('r', store.customers, store.entries, async () => ({
  version: 1, customers: await store.customers.toArray(), entries: await store.entries.toArray(),
}))
export async function restore(raw: string, store = db) {
  let data: Awaited<ReturnType<typeof backup>>
  try {
    data = JSON.parse(raw)
    if (data.version !== 1 || !Array.isArray(data.customers) || !Array.isArray(data.entries) ||
      !data.customers.every(validCustomer) || !data.entries.every(validEntry)) throw Error()
    const ids = new Set(data.customers.map(c => c.id))
    const rowById=new Map(data.entries.map(e=>[e.id,e]))
    const reversed=new Set<string>()
    for(const e of data.entries) {
      if(!e.reverses)continue
      const prior=rowById.get(e.reverses)
      if(!prior||prior.reverses||prior.customer!==e.customer||prior.kind===e.kind||prior.paise!==e.paise||reversed.has(prior.id))throw Error()
      reversed.add(prior.id)
    }
    if (ids.size !== data.customers.length || new Set(data.customers.map(c => c.phone).filter(Boolean)).size !== data.customers.filter(c => c.phone).length ||
      new Set(data.entries.map(e => e.id)).size !== data.entries.length || data.entries.some(e => !ids.has(e.customer)) ||
      data.entries.reduce((sum, e) => sum + e.paise, 0) > Number.MAX_SAFE_INTEGER) throw Error()
  } catch { throw new Error('backupError') }
  await store.transaction('rw', store.customers, store.entries, async () => {
    await store.entries.clear()
    await store.customers.clear()
    await store.customers.bulkAdd(data.customers)
    await store.entries.bulkAdd(data.entries)
  })
}
export function totals(entries: Entry[], start: string, end: string) {
  let gave = 0, got = 0
  const balances = new Map<string, number>()
  for (const e of entries) {
    if (e.date <= end) balances.set(e.customer, (balances.get(e.customer) ?? 0) + signed(e))
    if (e.date < start || e.date > end) continue
    if (e.kind === 'gave') gave += e.paise
    else got += e.paise
  }
  return { gave, got, pending: [...balances.values()].reduce((sum, n) => sum + Math.max(0, n), 0) }
}




