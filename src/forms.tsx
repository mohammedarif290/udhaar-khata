import { useEffect, useState } from 'react'
import { Delete } from 'lucide-react'
import { amount, saveCustomer, saveEntry, today, type Customer, type Entry } from './data'
import { Button, Header, type T } from './ui'
export const getLocal = (key: string) => { try { return localStorage.getItem('uk:' + key) ?? '' } catch { return '' } }
export const setLocal = (key: string, value: string) => {
  try { if (value) localStorage.setItem('uk:' + key, value); else localStorage.removeItem('uk:' + key) } catch { /* private mode */ }
}
type Common = { back: () => void; t: T; fail: (error: unknown) => void }
export function CustomerForm({ customer, prefill, done, back, t, fail }: Common & { customer?: Customer; prefill?: string; done: (c: Customer) => void }) {
  const [name, setName] = useState(customer?.name ?? prefill ?? '')
  const [address, setAddress] = useState(customer?.address ?? '')
  const [busy, setBusy] = useState(false)
  return <><Header title={t(customer ? 'editCustomer' : 'addCustomer')} back={back} t={t}/><form className="sheet stack" onSubmit={async e => {
    e.preventDefault(); setBusy(true)
    const row = { id: customer?.id ?? crypto.randomUUID(), name: name.trim(), phone: customer?.phone ?? '', address: address.trim() }
    try { await saveCustomer(row, undefined, !!customer); done(row) } catch (error) { fail(error) } finally { setBusy(false) }
  }}>
    <label>{t('name')}<input autoFocus value={name} maxLength={80} onChange={e => setName(e.target.value)} autoComplete="name"/></label>
    <label>{t('address')}<textarea value={address} maxLength={250} onChange={e => setAddress(e.target.value)}/></label>
    <Button className="primary" type="submit" disabled={busy}>{t('save')}</Button>
  </form></>
}
export type Prefill = { kind?: Entry['kind']; paise?: number }
function draft(key: string): Partial<{ value: string; date: string; note: string; kind: Entry['kind'] }> {
  try { return JSON.parse(getLocal(key)) ?? {} } catch { return {} }
}
export function EntryForm({ customer, entry, kind: initial, items, fill, done, back, t, fail, mic, status }: Common & {
  customer: Customer; entry?: Entry; kind: Entry['kind']; items: Entry[]; fill?: Prefill;
  done: () => void; mic: React.ReactNode; status: React.ReactNode;
}) {
  const key = `draft:${entry?.id ?? customer.id + ':' + initial}`
  const [initialDraft] = useState(() => draft(key))
  const [kind, setKind] = useState(fill?.kind ?? initialDraft.kind ?? entry?.kind ?? initial)
  const [value, setValue] = useState(fill?.paise ? String(fill.paise / 100) : initialDraft.value ?? (entry ? String(entry.paise / 100) : ''))
  const [date, setDate] = useState(initialDraft.date ?? entry?.date ?? today())
  const [note, setNote] = useState(initialDraft.note ?? entry?.note ?? '')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (fill?.kind) setKind(fill.kind)
    if (fill?.paise) setValue(String(fill.paise / 100))
  }, [fill])
  useEffect(() => { setLocal(key, JSON.stringify({ kind, value, date, note })) }, [key, kind, value, date, note])
  const notes = [...new Set(items.map(item => item.note).filter(Boolean))].filter(n => n !== note && n.toLowerCase().includes(note.toLowerCase())).slice(0, 3)
  function append(char: string) {
    setValue(old => {
      const next = (char === '.' && !old ? '0' : old) + char
      return /^\d{1,10}(\.\d{0,2})?$/.test(next) ? next : old
    })
  }
  return <><Header title={customer.name} back={back} t={t}>{mic}</Header>{status}
    <form className="stack entry-form" onSubmit={async event => {
      event.preventDefault(); setBusy(true)
      try {
        await saveEntry({ id: entry?.id ?? crypto.randomUUID(), customer: customer.id, kind, paise: amount(value), date, note: note.trim(), created: entry?.created ?? Date.now() }, undefined, !!entry)
        setLocal(key, ''); done()
      } catch (error) { fail(error) } finally { setBusy(false) }
    }}>
      <div className="split segment">{(['gave','got'] as const).map(k => <Button key={k} className={kind === k ? 'selected' : ''} aria-pressed={kind === k} onClick={() => setKind(k)}>{t(k)}</Button>)}</div>
      <label className="amount-box">{t('amount')}<span>₹ <input autoFocus inputMode="none" aria-label={t('amount')} value={value} placeholder="0" onChange={e => {
        if (/^\d{0,10}(\.\d{0,2})?$/.test(e.target.value)) setValue(e.target.value)
      }}/></span></label>
      <div className="pad">{['1','2','3','4','5','6','7','8','9','.','0','⌫'].map(char => <Button key={char} aria-label={char === '⌫' ? t('erase') : char} onClick={() => char === '⌫' ? setValue(old => old.slice(0,-1)) : append(char)}>{char === '⌫' ? <Delete size={20}/> : char}</Button>)}</div>
      <div className="split entry-details"><label>{t('date')}<input type="date" value={date} onChange={e => setDate(e.target.value)}/></label>
      <label>{t('note')}<input value={note} maxLength={250} onChange={e => setNote(e.target.value)}/></label></div>
      {!!notes.length && <div className="suggestions">{notes.map(n => <Button className="soft" key={n} onClick={() => setNote(n)}>{n}</Button>)}</div>}
      <Button type="submit" className="primary" disabled={busy}>{t('save')}</Button>
    </form></>
}


