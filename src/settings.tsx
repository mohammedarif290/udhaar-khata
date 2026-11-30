import { useRef, useState } from 'react'
import { Download, Upload, ShieldCheck } from 'lucide-react'
import { backup, dateOK, today, totals, type Entry } from './data'
import { download } from './export'
import { getLocal, setLocal } from './forms'
import type { Key, Lang } from './i18n'
import { Button, Counter, Dialog, Header, type T } from './ui'

export type Prefs = { lang: Lang; voice: 'en-IN' | 'hi-IN' | 'ta-IN' | 'kn-IN'; theme: 'system' | 'light' | 'dark'; pin: string; reminder: boolean; lastBackup: number }
export const defaultPrefs: Prefs = { lang: 'en', voice: 'en-IN', theme: 'system', pin: '', reminder: false, lastBackup: 0 }
export function readPrefs(): Prefs {
  try { return { ...defaultPrefs, ...JSON.parse(getLocal('preferences')) } } catch { return defaultPrefs }
}
export async function pinHash(pin: string, salt: string = crypto.randomUUID()) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pin))
  return salt + ':' + Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
}
export function PinForm({ t, label, submit, verify }: { t: T; label: Key; submit: (pin: string) => Promise<void>; verify?: boolean }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<Key>()
  const [busy, setBusy] = useState(false)
  return <form className="stack" onSubmit={async e => {
    e.preventDefault()
    if (!/^\d{4}$/.test(value)) { setError('pinInvalid'); return }
    setBusy(true)
    try { await submit(value) } catch { setError(verify ? 'wrongPin' : 'generalError') } finally { setBusy(false) }
  }}><label>{t('pin')}<input type="password" autoFocus inputMode="numeric" maxLength={4} value={value} onChange={e => { setValue(e.target.value.replace(/\D/g, '')); setError(undefined) }}/></label>
  {error && <p role="alert" className="due">{t(error)}</p>}<Button className="primary" type="submit" disabled={busy}>{t(label)}</Button></form>
}
export function Settings({ prefs, update, t, notify, fail, requestRestore, install }: {
  prefs: Prefs; update: (value: Partial<Prefs>) => void; t: T; notify: (key: Key) => void; fail: (error: unknown) => void;
  requestRestore: (file: File) => void; install?: () => void;
}) {
  const file = useRef<HTMLInputElement>(null)
  const [pinOpen, setPinOpen] = useState(false)
  return <><Header title={t('settings')} t={t}/><div className="stack">
    <section className="sheet stack">
      <label>{t('language')}<select value={prefs.lang} onChange={e => update({ lang: e.target.value as Lang })}><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
      <label>{t('speechLanguage')}<select value={prefs.voice} onChange={e => update({ voice: e.target.value as Prefs['voice'] })}><option value="en-IN">English (India)</option><option value="hi-IN">हिन्दी (भारत)</option><option value="ta-IN">தமிழ் (இந்தியா)</option><option value="kn-IN">ಕನ್ನಡ (ಭಾರತ)</option></select></label>
      <p className="muted">{t('voiceInternet')}</p>
      <label>{t('theme')}<select value={prefs.theme} onChange={e => update({ theme: e.target.value as Prefs['theme'] })}>{(['system','light','dark'] as const).map(k => <option key={k} value={k}>{t(k)}</option>)}</select></label>
    </section>
    <section className="sheet stack"><h2>{t('data')}</h2><p className="muted">{t('privacy')}</p>
      <Button className="soft" onClick={async () => {
        try {
          download(new Blob([JSON.stringify(await backup(), null, 2)], { type: 'application/json' }), `udhaar-khata-${today()}.json`)
          update({ lastBackup: Date.now() }); notify('exported')
        } catch (error) { fail(error) }
      }}><Download size={18}/>{t('backup')}</Button>
      <Button className="soft" onClick={() => file.current?.click()}><Upload size={18}/>{t('restore')}</Button>
      <input hidden ref={file} type="file" accept=".json,application/json" onChange={e => {
        const selected = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (selected) requestRestore(selected)
      }}/>
      <label className="check"><input type="checkbox" checked={prefs.reminder} onChange={e => update({ reminder: e.target.checked, ...(e.target.checked && !prefs.lastBackup ? { lastBackup: Date.now() } : {}) })}/>{t('reminders')}</label>
      <Button className="soft" onClick={async () => {
        try { notify(await navigator.storage?.persist?.() ? 'persisted' : 'denied') } catch (error) { fail(error) }
      }}><ShieldCheck size={18}/>{t('storage')}</Button>
    </section>
    <section className="sheet stack"><h2>{t('pin')}</h2><p className="muted">{t('pinHelp')}</p>
      <Button className="soft" onClick={() => setPinOpen(true)}>{t(prefs.pin ? 'removePin' : 'setPin')}</Button>
    </section>
    <section className="sheet stack"><h2>{t('install')}</h2>{install && <Button className="primary" onClick={install}>{t('install')}</Button>}<p className="muted">{t('iphone')}</p></section>
  </div>{pinOpen && <Dialog title={t(prefs.pin ? 'removePin' : 'setPin')} onClose={() => setPinOpen(false)}>
    <PinForm t={t} label={prefs.pin ? 'removePin' : 'setPin'} verify={!!prefs.pin} submit={async pin => {
      if (prefs.pin && await pinHash(pin, prefs.pin.split(':')[0]) !== prefs.pin) throw Error()
      update({ pin: prefs.pin ? '' : await pinHash(pin) }); setPinOpen(false); notify('saved')
    }}/><Button className="ghost" onClick={() => setPinOpen(false)}>{t('cancel')}</Button>
  </Dialog>}</>
}
export function Reports({ entries, t }: { entries: Entry[]; t: T }) {
  const [range, setRange] = useState<'today' | 'week' | 'month' | 'custom'>('month')
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState(today)
  const now = new Date()
  const monday = new Date(now); monday.setDate(now.getDate() - (now.getDay() + 6) % 7)
  const from = range === 'custom' ? start : range === 'week' ? today(monday) : range === 'month' ? today(now).slice(0, 7) + '-01' : today(now)
  const to = range === 'custom' ? end : today(now)
  const valid = dateOK(from) && dateOK(to) && from <= to
  const values = totals(entries, from, to)
  return <><Header title={t('reports')} t={t}/><div className="stack">
    <div className="report-tabs segment">{(['today','week','month','custom'] as const).map(key => <Button key={key} aria-pressed={key === range} className={key === range ? 'selected' : ''} onClick={() => setRange(key)}>{t(key)}</Button>)}</div>
    {range === 'custom' && <div className="split"><label>{t('start')}<input type="date" value={start} onChange={e => setStart(e.target.value)}/></label><label>{t('end')}<input type="date" value={end} onChange={e => setEnd(e.target.value)}/></label></div>}
    {valid ? <><p className="muted">{from} – {to}</p>{([['given','gave'],['received','got'],['pending','pending']] as const).map(([label,key]) =>
      <section key={key} className="sheet report-card"><h2>{t(label)}</h2><strong className={key === 'got' ? 'credit' : ''}><Counter value={values[key]}/></strong></section>)}</> : <p role="alert">{t('invalidRange')}</p>}
  </div></>
}
export const writePrefs = (prefs: Prefs) => setLocal('preferences', JSON.stringify(prefs))



