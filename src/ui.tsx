import { Component, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { animate, motion, useReducedMotion } from 'framer-motion'
import { BookOpen, ChevronLeft, Mic, MicOff } from 'lucide-react'
import { money } from './data'
import { translate, type Key, type Lang } from './i18n'
export type T = (key: Key) => string
export function Button({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const reduced = useReducedMotion()
  return <motion.button type="button" whileTap={reduced ? undefined : { scale: .95 }} transition={{ type: 'spring', duration: .22, bounce: .16 }} {...(props as React.ComponentProps<typeof motion.button>)}>{children}</motion.button>
}
export function Header({ title, back, t, children }: { title: string; back?: () => void; t: T; children?: ReactNode }) {
  return <header className="header">{back && <Button className="icon ghost" onClick={back} aria-label={t('back')}><ChevronLeft /></Button>}<h1>{title}</h1>{children}</header>
}
export function Empty({ title, description }: { title: string; description?: string }) {
  return <div className="empty"><div className="empty-art"><BookOpen size={34}/></div><h2>{title}</h2>{description && <p>{description}</p>}</div>
}
export function Counter({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const current = useRef(value)
  const reduced = useReducedMotion()
  useEffect(() => {
    const controls = animate(current.current, value, { duration: reduced ? 0 : .24, onUpdate: n => { current.current = n; setShown(Math.round(n)) } })
    return () => controls.stop()
  }, [value, reduced])
  return <span aria-label={money(value)}><span aria-hidden="true">{money(shown)}</span></span>
}
export function MicButton({ active, onStart, onRelease, onCancel, t }: {
  active: boolean; onStart: () => void; onRelease: () => void; onCancel: () => void; t: T
}) {
  const held = useRef<number | 'keyboard' | 'assistive' | null>(null)
  function finish(cancel = false) {
    if (held.current === null) return
    held.current = null
    if (cancel) onCancel()
    else onRelease()
  }
  return <Button className={'mic hold-mic ' + (active ? 'pulse' : '')}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0 || held.current !== null) return
      event.currentTarget.setPointerCapture(event.pointerId)
      held.current = event.pointerId
      onStart()
    }}
    onPointerUp={event => { if (held.current === event.pointerId) finish() }}
    onPointerCancel={event => { if (held.current === event.pointerId) finish(true) }}
    onLostPointerCapture={event => { if (held.current === event.pointerId) finish(true) }}
    onContextMenu={event => event.preventDefault()}
    onKeyDown={event => {
      if (event.key === 'Escape') { finish(true); return }
      if (event.key !== ' ' && event.key !== 'Enter') return
      event.preventDefault()
      if (event.repeat || held.current !== null) return
      held.current = 'keyboard'
      onStart()
    }}
    onKeyUp={event => {
      if (event.key !== ' ' && event.key !== 'Enter') return
      event.preventDefault()
      if (held.current === 'keyboard') finish()
    }}
    onBlur={() => { if (held.current === 'keyboard' || held.current === 'assistive') finish(true) }}
    onClick={event => {
      if (event.detail !== 0) return
      if (held.current === 'assistive') { finish(); return }
      if (held.current !== null) return
      held.current = 'assistive'
      onStart()
    }}>{active ? <MicOff size={18}/> : <Mic size={18}/>}<span>{t(active ? 'releaseMic' : 'holdMic')}</span></Button>
}

export function Dialog({ children, onClose, title }: { children: ReactNode; onClose: () => void; title: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); return () => dialog.close() }, [])
  return <dialog ref={ref} onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }} aria-label={title}>
    <div className="dialog-body"><h2>{title}</h2>{children}</div>
  </dialog>
}
export class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    const lang: Lang = document.documentElement.lang === 'hi' ? 'hi' : 'en'
    return <main className="empty"><h1>{translate(lang, 'generalError')}</h1><button className="primary" onClick={() => location.reload()}>{translate(lang, 'reload')}</button></main>
  }
}



