import { useEffect,useMemo,useRef,useState } from 'react'
import { chooseTranscript,speechSupported,webSpeech } from './voice'
import { interpret,interpretLocal,isYes,isNo,locale,matchCustomer,validDate,type Action,type Language } from './commands'
import { commandText,type CommandKey } from './command-copy'
import { applyCommands,type CommandWrite } from './command-store'
import { balance,money,today,type Customer,type Entry } from './data'
import { Button,Dialog,MicButton,type T } from './ui'
import type { Key } from './i18n'

type Props = { customers:Customer[]; entries:Entry[]; current?:Customer; preferred:Language; t:T; openCustomer:(id:string)=>void; saved:()=>void }
type Review = { actions: Action[]; language: Language; enhanced: boolean; id: string; selected: Record<number,string>; question: string; source: string; reversal?: string }
type Missing = { index:number; key:CommandKey }

export function CommandPanel({ customers,entries,current,preferred,t,openCustomer,saved }:Props) {
 const speech = useMemo(webSpeech,[])
 const [open,setOpen] = useState(false)
 const [listening,setListening] = useState(false)
 const [text,setText] = useState('')
 const [live,setLive] = useState('')
 const [review,setReview] = useState<Review>()
 const [busy,setBusy] = useState(false)
 const [notice,setNotice] = useState('')
 const [mode,setMode] = useState(false)
 const generation = useRef(0)
 const locked = useRef(false)
 const submitLatest = useRef<(value:string, spoken:boolean)=>void>(()=>{})
 const language = review?.language ?? preferred
 const c = (key:CommandKey) => commandText(language,key)
 const choices = (a:Action) => matchCustomer(a.customerName,customers)
 const customerFor = (a:Action,i:number) => {
   const list=choices(a)
   return customers.find(x=>x.id===review?.selected[i]) ?? (list.length===1 ? list[0] : undefined)
 }
 const lastEntry = entries.filter(e=>!e.reverses && !entries.some(r=>r.reverses===e.id) && (!current || e.customer===current.id))
   .sort((a,b)=>b.created-a.created || b.id.localeCompare(a.id))[0]
 const reversable = entries.find(e=>e.id===review?.reversal)
 const writes:CommandWrite[] = []
 const previews:{index:number; customer:string; kind:CommandKey; paise?:number; date?:string; note?:string; before?:number; after?:number}[] = []
 const reads:{label:string; value:string; id?:string}[]=[]
 const running = new Map<string,number>()
 for(const e of entries) running.set(e.customer,(running.get(e.customer)??0)+(e.kind==='gave'?e.paise:-e.paise))
 let missing:Missing|undefined
 for(const [index,a] of (review?.actions??[]).entries()) {
   const selected=customerFor(a,index)
   if(a.type==='transaction') {missing ??= {index,key:'clarifyType'}; continue}
   if(a.type==='credit'||a.type==='repayment'||a.type==='reverse') {
     const target=a.type==='reverse'?customers.find(x=>x.id===reversable?.customer):selected
     const paise=a.type==='reverse'?reversable?.paise:a.paise
     if(a.type==='reverse'&&!target){reads.push({label:c('none'),value:''});continue}
     if(!target){missing ??= {index,key:'clarifyName'};continue}
     if(!paise){missing ??= {index,key:'clarifyAmount'};continue}
     const date=a.type==='reverse' ? today() : a.date ?? today()
     if(!validDate(date)||date>today()){missing ??= {index,key:'clarifyDate'};continue}
     const kind=a.type==='reverse'?(reversable!.kind==='gave'?'got':'gave'):a.type==='credit'?'gave':'got'
     const before=running.get(target.id)??0, after=before+(kind==='gave'?paise:-paise)
     running.set(target.id,after)
     writes.push({move:{customer:target.id,kind,paise,date,note:a.type==='reverse'?c('reverse'):a.description,expected:before,...(a.type==='reverse'?{reverses:reversable!.id}:{})}})
     previews.push({index,customer:target.name,kind:a.type==='reverse'?'reverse':a.type,paise,date,note:a.description,before,after})
   } else if(a.type==='create') {
     if(!a.customerName.trim()){missing ??= {index,key:'clarifyName'};continue}
     writes.push({create:{id:'',name:a.customerName,phone:'',address:''}})
     previews.push({index,customer:a.customerName,kind:'title'})
   } else if(a.type==='balance'||a.type==='search'||a.type==='history'&&a.customerName) {
     if(!selected){missing ??= {index,key:'clarifyName'};continue}
     reads.push({label:selected.name,value:money(balance(entries.filter(e=>e.customer===selected.id))),id:selected.id})
     if(a.type==='history') for(const e of entries.filter(e=>e.customer===selected.id).sort((x,y)=>y.date.localeCompare(x.date))) reads.push({label:e.date+' · '+c(e.kind==='gave'?'credit':'repayment'),value:money(e.paise)})
   } else if(a.type==='pending') {
     for(const user of customers) {
       const due=balance(entries.filter(e=>e.customer===user.id))
       if(due>0) reads.push({label:user.name,value:money(due),id:user.id})
     }
   } else {
     const rows=entries.filter(e=>e.date===(a.date??today())&&(a.description!=='credit'||e.kind==='gave'))
     if(a.type==='summary') {
       for(const kind of ['gave','got'] as const) reads.push({label:c(kind==='gave'?'credit':'repayment'),value:money(rows.filter(e=>e.kind===kind).reduce((sum,e)=>sum+e.paise,0))})
     } else for(const e of rows) reads.push({label:(customers.find(x=>x.id===e.customer)?.name??'')+' · '+e.date,value:money(e.paise)})
   }
 }
 const speak = (message:string, lang=language) => {
   if (!('speechSynthesis' in window)) return
   const utterance=new SpeechSynthesisUtterance(message)
   utterance.lang=locale[lang]
   const voice=speechSynthesis.getVoices().find(v=>v.lang.replace('_','-').toLowerCase()===utterance.lang.toLowerCase())
   if(voice) utterance.voice=voice
   speechSynthesis.cancel(); speechSynthesis.speak(utterance)
 }
 const question = missing ? c(missing.key) : review?.question
 useEffect(()=>{
   if(question&&open) speak(question)
   // Questions are spoken when they change, never on each keystroke.
   // eslint-disable-next-line react-hooks/exhaustive-deps
 },[question,open,language])
  useEffect(()=>{
   const onHide=()=>{if(document.hidden){speech.stopListening();setListening(false);setLive('')}}
   document.addEventListener('visibilitychange',onHide)
   return ()=>{document.removeEventListener('visibilitychange',onHide);generation.current++;speech.stopListening();window.speechSynthesis?.cancel()}
 },[speech])
 const close = () => {
   if(locked.current)return
   generation.current++;speech.stopListening();window.speechSynthesis?.cancel()
   setOpen(false);setReview(undefined);setText('');setLive('');setNotice('');setListening(false);setBusy(false)
 }
 const confirm = async () => {
   if(!review||missing||review.question||!writes.length||locked.current||busy)return
   locked.current=true; setBusy(true)
   try {
     await applyCommands(review.id,writes)
     setReview(undefined);setOpen(false);setText('');saved();speak(c('saved'))
   } catch(error) {
     const why=error instanceof Error?error.message:''
     setNotice(why==='duplicate'?c('duplicate'):why==='balanceChanged'?c('stale'):t('generalError'))
   } finally {locked.current=false;setBusy(false)}
 }
 async function submit(value:string, spoken=false) {
   const input=value.trim()
   if(!input||locked.current)return
   setOpen(true);setNotice('');setText(input)
   if(isYes(input)){if(review&&!missing&&!review.question&&writes.length)void confirm();else setNotice(c('clarify'));setText('');return}
   if(isNo(input)){close();return}
   if(review&&missing) {
     const answer=interpretLocal(input,customers,new Date(),language).actions[0]
     const old=review.actions[missing.index]
     let changed:Action|undefined
     if(missing.key==='clarifyType'&&answer&&(answer.type==='credit'||answer.type==='repayment'))changed={...old,type:answer.type}
     if(missing.key==='clarifyAmount'&&answer?.paise)changed={...old,paise:answer.paise}
     if(missing.key==='clarifyName')changed={...old,customerName:input.slice(0,80)}
     if(missing.key==='clarifyDate'&&validDate(input))changed={...old,date:input}
     if(changed){
       setReview({...review,source:'',actions:review.actions.map((a,i)=>i===missing!.index?changed!:a),question:''});setText('');return
     }
   }
   const token=++generation.current
   setBusy(true)
   try {
     const {result,enhanced}=await interpret(input,customers,preferred)
     if(token!==generation.current)return
     const actions=result.actions.map(a=> current&&!a.customerName&&['credit','repayment','balance','transaction'].includes(a.type) ? {...a,customerName:current.name}:a)
     const selected:Record<number,string>={}
     if(current)actions.forEach((a,i)=>{if(!result.actions[i].customerName&&a.customerName===current.name)selected[i]=current.id})
     setMode(enhanced)
     setReview({actions,language:result.language,enhanced,id:crypto.randomUUID(),selected,source:input,reversal:lastEntry?.id,
       question:enhanced&&result.question&&result.clarificationRequired?result.question: !actions.length?commandText(result.language,'clarify'):''})
     if(!spoken)setText(input)
   } finally {if(token===generation.current)setBusy(false)}
 }
 submitLatest.current=(value,spoken)=>void submit(value,spoken)
 function start() {
   if(busy)return
   window.speechSynthesis?.cancel();setNotice('');setListening(true);setLive('')
   speech.onResult=(options,final)=>{
     if(!final){setLive(options[0]?.text??'');return}
     const literal = options.find(o=>isYes(o.text)||isNo(o.text))
     const best=review && literal || chooseTranscript(options,customers,current?.id)
     setListening(false);setLive('')
     if(best)submitLatest.current(best.text,true)
   }
   speech.onError=key=>{setListening(false);setLive('');setNotice(t(key as Key))}
   speech.startListening(locale[language])
 }
 const mic=speechSupported&&<MicButton active={listening} t={t} onStart={start}
   onRelease={()=>{setListening(false);speech.stopListening(true)}} onCancel={()=>{setListening(false);setLive('');speech.stopListening()}}/>
 return <>
   <div className="command-toolbar">{!open&&mic}<Button className="soft" onClick={()=>{setText('');setOpen(true)}}>{c('input')}</Button>
     <small>{c(mode?'enhanced':'standard')}</small></div>
   {!open&&listening&&<p className="voice-status" role="status">{live||t('listening')}</p>}
   {!open&&notice&&<p role="alert" className="voice-status">{notice}</p>}
   {open&&<Dialog title={t('voiceReview')} onClose={close}>
     <small>{c(mode?'enhanced':'standard')}</small>
     {listening&&<p className="voice-status" role="status">{live||t('listening')}</p>}
     <label>{c('input')}<textarea maxLength={600} value={text} onChange={e=>setText(e.target.value)}/></label>
     <div className="split">{mic}<Button className="soft" disabled={busy||!text.trim()} onClick={()=>void submit(text)}>{c('interpret')}</Button></div>
     {question&&<p className="voice-status" role="status">{question}</p>}
     {missing?.key==='clarifyName'&&review&&<div className="voice-options">
       {(choices(review.actions[missing.index]).length?choices(review.actions[missing.index]):customers).map(user=>
         <Button key={user.id} className="soft" onClick={()=>setReview({...review,selected:{...review.selected,[missing!.index]:user.id}})}>
           {user.name}{(user.address||user.phone)?' · '+(user.address||user.phone):' · '+user.id.slice(0,6)}
         </Button>)}
     </div>}
     {previews.map(p=><div key={p.index} className="voice-summary"><strong>{p.customer}</strong>
       <span>{p.kind==='title'?t('addCustomer'):c(p.kind)} {p.paise?money(p.paise):''} {p.date}</span>
       {p.before!==undefined&&<span>{c('current')} {money(p.before)} · {c('expected')} {money(p.after!)}</span>}
       {!!p.note&&<small>{p.note}</small>}
     </div>)}
     {reads.length>0&&<Button className="soft" onClick={()=>speak(reads.slice(0,10).map(row=>row.label+' '+row.value).join('. '))}>{c('listenResult')}</Button>}
     {reads.map((row,i)=><div key={i} className="voice-summary">
       {row.id?<Button className="soft" onClick={()=>openCustomer(row.id!)}>{row.label} · {row.value}</Button>:<span>{row.label} {row.value}</span>}
     </div>)}
     {review&&!question&&!missing&&!reads.length&&!writes.length&&<p>{c('none')}</p>}
     {notice&&<p role="alert" className="due">{notice}</p>}
     {!!writes.length&&!missing&&!review?.question&&<><p>{c('confirm')}</p><Button className="primary" disabled={busy||!!text.trim()&&text.trim()!==review?.source&&!isYes(text)} onClick={()=>void confirm()}>{t('confirm')}</Button></>}
     <Button className="ghost" disabled={locked.current} onClick={close}>{t('cancel')}</Button>
   </Dialog>}
 </>
}





