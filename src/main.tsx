import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpRight, BookOpen, ChartNoAxesColumn, Check, ChevronRight, Download, Image, MessageCircle, Pencil, Plus, Search, Settings as Gear, Trash2, Users } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { registerSW } from 'virtual:pwa-register'
import { db, backup, deleteCustomer, deleteEntry, ledger, money, restore, saveEntry, signed, today, type Customer, type Entry } from './data'
import { CommandPanel } from './CommandPanel'
import type { Language } from './commands'
import { reminderText, translate, type Key } from './i18n'
import { Boundary, Button, Counter, Dialog, Empty, Header } from './ui'
import { CustomerForm, EntryForm, getLocal, setLocal, type Prefill } from './forms'
import { PinForm, pinHash, readPrefs, Reports, Settings, writePrefs, type Prefs } from './settings'
import { shareLedger } from './export'
import './style.css'

type Route = { page: 'customers' | 'reports' | 'settings' | 'customer' | 'add' | 'edit' | 'entry'; id?: string; entry?: string; kind?: Entry['kind'] }
function readRoute(): Route {
  const [page, id, value] = location.hash.slice(2).split('/')
  if (page === 'settings' || page === 'reports' || page === 'add') return { page }
  if ((page === 'customer' || page === 'edit') && id) return { page, id }
  if (page === 'entry' && id) return { page, id, kind: value === 'got' ? 'got' : 'gave', entry: value && value !== 'gave' && value !== 'got' ? value : undefined }
  return { page: 'customers' }
}
function go(path = '', replace = false) {
  const hash = '#/' + path
  if (hash === location.hash) return
  if (replace) history.replaceState(history.state, '', hash)
  else history.pushState({ from: location.hash || '#/' }, '', hash)
  dispatchEvent(new HashChangeEvent('hashchange'))
}
type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
type Confirm = { key: Key; action: () => Promise<void> }
const logo = import.meta.env.BASE_URL + 'logo.svg'
function App() {
  const [route, setRoute] = useState(readRoute)
  const [prefs, setPrefs] = useState(readPrefs)
  const [unlocked, setUnlocked] = useState(() => !readPrefs().pin)
  const [splash, setSplash] = useState(!sessionStorage.getItem('uk:opened'))
  const [toast, setToast] = useState<{ key: Key; success: boolean }>()
  const [confirm, setConfirm] = useState<Confirm>()
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [install, setInstall] = useState<InstallEvent>()
  const [hideInstall, setHideInstall] = useState(false)
  const [fill, setFill] = useState<Prefill>()
  const [newName, setNewName] = useState('')
  const [carry, setCarry] = useState<Prefill>()
  const reduced = useReducedMotion()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const main = useRef<HTMLElement>(null)
  const data = useLiveQuery(() => backup())
  const customers = data?.customers ?? []
  const entries = data?.entries ?? []
  const customer = customers.find(c => c.id === route.id)
  const items = entries.filter(e => e.customer === customer?.id)
  const entry = items.find(e => e.id === route.entry)
  const path = [route.page, route.id, route.entry ?? route.kind].filter(Boolean).join('/')
  const t = (key: Key) => translate(prefs.lang, key)
  const label = (n: number) => t(n > 0 ? 'owes' : n < 0 ? 'advance' : 'settled')
  const balances = useMemo(() => {
    const out = new Map<string, number>()
    for (const e of data?.entries ?? []) out.set(e.customer, (out.get(e.customer) ?? 0) + signed(e))
    return out
  }, [data])
  const due = [...balances.values()].reduce((sum, n) => sum + Math.max(n, 0), 0)
  const currentBalance = balances.get(customer?.id ?? '') ?? 0
  const primary = ['customers', 'reports', 'settings'].includes(route.page)
  function notify(key: Key, success = true) {
    clearTimeout(timer.current); setToast({ key, success })
    timer.current = setTimeout(() => setToast(undefined), 4200)
  }
  function fail(error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') return
    const known = ['customerError','duplicate','missing','entryLocked','entryError','backupError','imageError']
    const message = error instanceof Error && known.includes(error.message) ? error.message as Key : 'generalError'
    notify(error instanceof Error && (error.name === 'QuotaExceededError' || error.cause instanceof DOMException && error.cause.name === 'QuotaExceededError') ? 'quota' : message, false)
  }
  function update(value: Partial<Prefs>) { setPrefs(old => { const next = { ...old, ...value }; writePrefs(next); return next }) }
  function back() {
    setFill(undefined)
    setCarry(undefined)
    setNewName('')
    const parent = (route.page === 'entry' || route.page === 'edit') && customer ? 'customer/' + customer.id : ''
    if (history.state?.from === '#/' + parent) history.back()
    else go(parent, true)
  }
  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    const onInstall = (event: Event) => { event.preventDefault(); setInstall(event as InstallEvent) }
    const installed = () => setInstall(undefined)
    addEventListener('hashchange', onHash); addEventListener('popstate', onHash); addEventListener('beforeinstallprompt', onInstall); addEventListener('appinstalled', installed)
    return () => { removeEventListener('hashchange', onHash); removeEventListener('popstate', onHash); removeEventListener('beforeinstallprompt', onInstall); removeEventListener('appinstalled', installed); clearTimeout(timer.current) }
  }, [])
  useEffect(() => {
    if (!splash) return
    const wait = setTimeout(() => { setSplash(false); sessionStorage.setItem('uk:opened','1') }, reduced ? 0 : 260)
    return () => clearTimeout(wait)
  }, [splash, reduced])
  useEffect(() => {
    document.documentElement.lang = prefs.lang
    document.documentElement.dataset.theme = prefs.theme
    document.title = translate(prefs.lang, 'app')
  }, [prefs.lang, prefs.theme])
  useEffect(() => {
    setConfirm(undefined)
    main.current?.scrollTo(0,0); window.scrollTo(0,0)
  }, [path])
  async function promptInstall() {
    if (!install) return
    try { await install.prompt(); await install.userChoice } catch (error) { fail(error) }
    finally { setInstall(undefined) }
  }
  function newEntry(id: string, kind: Entry['kind'], prefill?: Prefill) {
    setFill(prefill); go('entry/' + id + '/' + kind)
  }
  const commands = <CommandPanel customers={customers} entries={entries}
    current={route.page === 'entry' ? customer : undefined}
    preferred={prefs.voice.slice(0,2) as Language} t={t}
    openCustomer={id => go('customer/' + id)} saved={() => notify('saved')}/>
  const visible = customers.filter(c => c.name.toLowerCase().includes(query.trim().toLowerCase()) || c.phone.includes(query.trim()))
    .sort((a,b) => (balances.get(b.id) ?? 0) - (balances.get(a.id) ?? 0) || a.name.localeCompare(b.name))
  const reminders = customer?.phone && currentBalance > 0 ? encodeURIComponent(reminderText(prefs.lang, customer.name, money(currentBalance))) : ''
  const initials = (name: string) => name.trim().split(/\s+/).slice(0,2).map(n => Array.from(n)[0]).join('').toUpperCase()

  if (!unlocked) return <main className="lock"><img src={logo} alt="" width="68"/><h1>{t('app')}</h1><section className="sheet"><PinForm t={t} label="unlock" verify submit={async pin => {
    if (await pinHash(pin, prefs.pin.split(':')[0]) !== prefs.pin) throw Error()
    setUnlocked(true)
  }}/></section></main>

  return <div className="app">
    <AnimatePresence>{splash && <motion.div className="splash" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .16 }}>
      <motion.img src={logo} alt={t('app')} width="90" initial={{ scale: .8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: reduced ? 0 : .22 }}/>
    </motion.div>}</AnimatePresence>
    <main ref={main} id="content">
      <AnimatePresence initial={false} mode="wait">
        <motion.div key={path} initial={{ opacity: 0, x: reduced ? 0 : 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduced ? 0 : -8 }} transition={{ duration: reduced ? 0 : .13 }}>
          {route.page === 'customers' && <>
            <header className="header brand"><img src={logo} width="45" height="45" alt=""/><div><p>{t('homeLabel')}</p><h1>{t('app')}</h1></div></header>
            {commands}
            <section className="hero"><span>{t('receive')}</span><strong><Counter value={due}/></strong><BookOpen className="hero-art" size={119} strokeWidth={1}/></section>
            {install && !hideInstall && <aside className="sheet install"><Button className="soft" onClick={promptInstall}><Download size={18}/>{t('install')}</Button><Button className="ghost" onClick={() => setHideInstall(true)}>{t('later')}</Button></aside>}
            {!!(prefs.reminder && Date.now() - prefs.lastBackup >= 7 * 86400000) && <aside className="sheet install"><span>{t('backupDue')}</span><Button className="ghost" onClick={() => go('settings')}>{t('settings')}</Button></aside>}
            <div className="section-heading"><h2>{t('customers')}</h2><span>{customers.length}</span></div>
            <label className="search"><Search size={20}/><input id="customer-search" placeholder={t('search')} aria-label={t('search')} value={query} onChange={e => setQuery(e.target.value)}/></label>
            {!data ? <p className="muted" role="status">{t('loading')}</p> :
              !visible.length ? <Empty title={t(customers.length ? 'noMatches' : 'none')} description={customers.length ? undefined : t('noneHelp')}/> : <div className="customer-list">
                <AnimatePresence initial={false}>{visible.map(c => {
                  const n = balances.get(c.id) ?? 0
                  return <motion.div key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: reduced ? 0 : .16 }}>
                    <Button className="customer-row" onClick={() => go('customer/' + c.id)}><span className="avatar">{initials(c.name)}</span><span className="person"><strong>{c.name}</strong><small>{c.phone}</small></span>
                    <span className={'row-total ' + (n > 0 ? 'due' : 'credit')}><strong><Counter value={Math.abs(n)}/></strong><small>{label(n)}</small></span><ChevronRight size={16}/></Button>
                  </motion.div>
                })}</AnimatePresence>
              </div>}
            <Button className="primary fab" onClick={() => { setNewName(''); setCarry(undefined); go('add') }}><Plus size={20}/>{t('addCustomer')}</Button>
          </>}
          {route.page === 'reports' && <Reports entries={entries} t={t}/>}
          {route.page === 'settings' && <Settings prefs={prefs} update={update} t={t} notify={notify} fail={fail} install={install ? promptInstall : undefined} requestRestore={file => setConfirm({ key:'replace', action: async () => { await restore(await file.text()); notify('restored') } })}/>}
          {(route.page === 'add' || route.page === 'edit' && customer) && <CustomerForm customer={route.page === 'edit' ? customer : undefined} prefill={newName} back={back} t={t} fail={fail} done={c => {
            notify('saved')
            if (carry && route.page === 'add') { setFill(carry); go('entry/' + c.id + '/' + (carry.kind ?? 'gave'), true) }
            else go('customer/' + c.id, true)
            setCarry(undefined); setNewName(''); void navigator.storage?.persist?.().catch(() => {})
          }}/>}
          {route.page === 'entry' && customer && (!route.entry || entry) && <EntryForm customer={customer} entry={entry} items={items} kind={route.kind ?? 'gave'} fill={fill} back={back} fail={fail} t={t} mic={null} status={commands} done={() => { back(); notify('entrySaved') }}/>}
          {route.page === 'customer' && customer && <>
            <Header title={customer.name} back={back} t={t}><Button className="icon ghost" aria-label={t('editCustomer')} onClick={() => { setCarry(undefined); go('edit/' + customer.id) }}><Pencil size={19}/></Button>
            <Button className="icon ghost due" aria-label={t('deleteCustomer')} onClick={() => setConfirm({ key:'deleteCustomer', action: async () => { await deleteCustomer(customer.id); go('',true); notify('removed') } })}><Trash2 size={19}/></Button></Header>
            <section className="sheet ledger-hero"><p>{[customer.phone,customer.address].filter(Boolean).join(' · ')}</p><span>{label(currentBalance)}</span><strong className={currentBalance > 0 ? 'due' : 'credit'}><Counter value={Math.abs(currentBalance)}/></strong></section>
            <div className="tools">{reminders && <><a className="soft" href={`https://wa.me/91${customer.phone}?text=${reminders}`} target="_blank" rel="noreferrer"><MessageCircle size={18}/>{t('whatsapp')}</a><a className="soft" href={`sms:+91${customer.phone}${/iPhone|iPad/i.test(navigator.userAgent) ? '&' : '?'}body=${reminders}`}>{t('sms')}</a></>}
            <Button className="soft" onClick={() => void shareLedger(customer, items, t).catch(fail)}><Image size={18}/>{t('share')}</Button></div>
            {!items.length ? <Empty title={t('noEntries')} description={t('noEntriesHelp')}/> : <div className="stack ledger-list"><AnimatePresence initial={false}>{ledger(items).map(e =>
              <motion.article key={e.id} className="sheet ledger-row" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .16 }}>
                <div><small>{e.date} · {t(e.kind)}</small><strong className={e.kind === 'gave' ? 'due' : 'credit'}>{money(e.paise)}</strong>{e.note && <p>{e.note}</p>}<small>{t('balance')} {money(e.running)}</small></div>
                <div className="row-actions"><Button className="icon ghost" aria-label={t('edit')} onClick={() => { setFill(undefined); go('entry/' + customer.id + '/' + e.id) }}><Pencil size={18}/></Button>
                <Button className="icon ghost" aria-label={t('delete')} onClick={() => setConfirm({ key:'deleteEntry', action: async () => { await deleteEntry(e.id); notify('removed') } })}><Trash2 size={18}/></Button></div>
              </motion.article>)}</AnimatePresence></div>}
            <div className="ledger-actions split"><Button className="primary" onClick={() => newEntry(customer.id,'gave')}><ArrowUpRight/>{t('gave')}</Button><Button className="secondary" onClick={() => newEntry(customer.id,'got')}><ArrowDownLeft/>{t('got')}</Button></div>
          </>}
          {!primary && route.page !== 'add' && (!data || !customer || route.page === 'entry' && route.entry && !entry) && <>
            <Header title={t('app')} back={back} t={t}/><Empty title={t(!data ? 'loading' : 'missing')}/>
          </>}
        </motion.div>
      </AnimatePresence>
    </main>
    {primary && <nav className="tabs" aria-label={t('app')}>{([['customers',Users],['reports',ChartNoAxesColumn],['settings',Gear]] as const).map(([name,Icon]) => <Button key={name} className={route.page === name ? 'active' : ''} aria-current={route.page === name ? 'page' : undefined} onClick={() => go(name === 'customers' ? '' : name)}><Icon size={21}/><span>{t(name)}</span></Button>)}</nav>}
    {confirm && <Dialog title={t(confirm.key)} onClose={() => { if (!busy) setConfirm(undefined) }}><div className="split">
      <Button className="soft" disabled={busy} onClick={() => setConfirm(undefined)}>{t('cancel')}</Button>
      <Button className="danger" disabled={busy} onClick={async () => { setBusy(true); try { await confirm.action(); setConfirm(undefined) } catch (error) { fail(error); setConfirm(undefined) } finally { setBusy(false) } }}>{t(confirm.key === 'replace' ? 'confirm' : 'delete')}</Button>
    </div></Dialog>}
    <AnimatePresence>{toast && <motion.div key={toast.key} role={toast.success ? 'status' : 'alert'} className={'toast ' + (toast.success ? '' : 'toast-error')} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .2 }}>
      {toast.success && <motion.span initial={{ scale: .5 }} animate={{ scale: 1 }} transition={{ duration: .22 }}><Check size={19}/></motion.span>}{t(toast.key)}
    </motion.div>}</AnimatePresence>
  </div>
}
if (import.meta.env.PROD) registerSW()
createRoot(document.getElementById('root')!).render(<Boundary><MotionConfig reducedMotion="user"><App/></MotionConfig></Boundary>)





