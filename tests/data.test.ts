import 'fake-indexeddb/auto'
import { afterEach, expect, test } from 'vitest'
import { amount, backup, balance, dateOK, deleteCustomer, deleteEntry, ledger, LedgerDB, restore, saveCustomer, saveEntry, totals, type Entry } from '../src/data'

let store = new LedgerDB('ledger-test')
afterEach(async () => { await store.delete(); store = new LedgerDB('ledger-test') })
const customer = { id: 'c1', name: 'Ramesh', phone: '9876543210', address: '' }
const credit: Entry = { id:'e1', customer:'c1', kind:'gave', paise:5011, created:1, date:'2026-11-20', note:'' }
const payment: Entry = { ...credit, id:'e2', kind:'got', paise:1001, date:'2026-11-21' }

test('integer paise validation and real dates', () => {
  expect(amount('1.01')).toBe(101)
  for (const s of ['-1','0','0.001','1e3','9999999999999999999','']) expect(amount(s)).toBe(0)
  expect(dateOK('2026-02-30')).toBe(false)
})
test('computes the running balance and includes earlier amounts in pending', () => {
  expect(balance([credit,payment])).toBe(4010)
  expect(ledger([payment,credit]).map(e => e.running)).toEqual([4010,5011])
  expect(totals([credit,payment], payment.date, payment.date)).toEqual({ gave:0, got:1001, pending:4010 })
})
test('duplicate phone and missing customer are rejected', async () => {
  await expect(saveEntry(credit,store)).rejects.toThrow('missing')
  await saveCustomer(customer,store)
  await expect(saveCustomer({ ...customer, id:'c2' },store)).rejects.toThrow('duplicate')
})
test('edits, deletes and cascades customer removal', async () => {
  await saveCustomer(customer,store)
  await saveEntry(credit,store)
  await saveEntry(payment,store)
  await saveEntry({ ...credit, paise: 100 },store,true)
  expect(balance((await backup(store)).entries)).toBe(-901)
  await deleteEntry(payment.id,store)
  expect(balance((await backup(store)).entries)).toBe(100)
  await deleteCustomer(customer.id,store)
  expect(await backup(store)).toEqual({ version:1, customers:[], entries:[] })
})
test('invalid restore preserves existing data, valid backup round-trips', async () => {
  await saveCustomer(customer,store); await saveEntry(credit,store)
  const snapshot = await backup(store)
  await expect(restore(JSON.stringify({ ...snapshot, customers:[] }),store)).rejects.toThrow('backupError')
  expect(await backup(store)).toEqual(snapshot)
  await deleteCustomer(customer.id,store)
  await restore(JSON.stringify(snapshot),store)
  expect(await backup(store)).toEqual(snapshot)
})

