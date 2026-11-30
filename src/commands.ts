import { amount, MAX } from './amount'
import { parseVoice } from './voice'
import type { Customer } from './data'
import { commandText } from './command-copy'

export const languages = ['en','hi','ta','kn'] as const
export type Language = typeof languages[number]
export const types = ['create','credit','repayment','balance','history','summary','search','pending','reverse','transaction'] as const
export type Action = { type: typeof types[number]; customerName: string; paise: number | null; date: string | null; description: string; transactionType?: "credit" | "repayment" | null }
export type Interpretation = { actions: Action[]; language: Language; clarificationRequired: boolean; question: string }
export const locale = { en:'en-IN', hi:'hi-IN', ta:'ta-IN', kn:'kn-IN' }
const phrases: Record<string,string> = {
 'கடன்':'credit','கொடுத்தார்':'paid','கொடுத்தாரு':'paid','கொடுத்தேன்':'lent','செலுத்தினார்':'paid','வாங்கினார்':'bought','நேற்று':'yesterday','இன்று':'today','இருப்பு':'balance','எவ்வளவு':'how much','காட்டு':'show',
 'ಸಾಲ':'credit','ಕೊಟ್ಟರು':'paid','ಕೊಟ್ಟೆ':'lent','ಪಾವತಿಸಿದರು':'paid','ಕೊಂಡರು':'bought','ನಿನ್ನೆ':'yesterday','ಇಂದು':'today','ಬಾಕಿ':'balance','ಎಷ್ಟು':'how much','ತೋರಿಸು':'show',
 'कल':'kal','आज':'today','उधार':'credit','दिया':'lent','दिए':'paid','दिये':'paid','जमा':'paid','चुकाया':'paid','बकाया':'balance','दिखाओ':'show',
 'kudutharu':'paid','kodutharu':'paid','kuduthen':'lent','koduthen':'lent','kadan':'credit','vaanginaar':'bought','vanginar':'bought','netru':'yesterday','nethu':'yesterday','indru':'today','innaiku':'today',
 'kottaru':'paid','kottaru.':'paid','kotte':'lent','saala':'credit','kharidisidaru':'bought','ninne':'yesterday','ivattu':'today','pavatisidaru':'paid',
 'baaki':'balance','baki':'balance','thiruppi':'back','marupadi':'back','kuduthaaru':'paid','kotru':'paid','kottidaru':'paid','rukku':'to','ரூபாய்':'rupees','ರೂಪಾಯಿ':'rupees','रुपये':'rupees',
 'ஐநூறு':'five hundred','இருநூறு':'two hundred','ஆயிரம்':'thousand','ಐನೂರು':'five hundred','ಇನ್ನೂರು':'two hundred','ಸಾವಿರ':'thousand',
 'ainooru':'five hundred','irunooru':'two hundred','nooru':'hundred','aayiram':'thousand','ainuru':'five hundred','innuru':'two hundred','savira':'thousand',
}
function localize(text: string) {
 const translated = text.toLowerCase()
  .replace(/கடைசி பரிவர்த்தனையை ரத்து செய்|ಕೊನೆಯ ವಹಿವಾಟನ್ನು ರದ್ದುಮಾಡು|आखिरी लेनदेन रद्द करो|kadaisi transaction cancel|last transaction cancel karo/gu,'cancel the last transaction')
  .replace(/புதிய வாடிக்கையாளர் சேர்க்கவும்|ಹೊಸ ಗ್ರಾಹಕ ಸೇರಿಸಿ|नया ग्राहक जोड़ो/gu,'create customer')
  .replace(/இன்றைய கடன் பரிவர்த்தனைகள்|ಇಂದಿನ ಸಾಲದ ವಹಿವಾಟುಗಳು|आज के उधार लेनदेन/gu,'show today credit transactions')
  .replace(/நிலுவை உள்ள அனைவரையும் காட்டு|ಬಾಕಿ ಇರುವ ಎಲ್ಲ ಗ್ರಾಹಕರನ್ನು ತೋರಿಸು|सभी बकाया ग्राहक दिखाओ/gu,'show all pending customers')
 return translated.replace(/[०-९௦-௯೦-೯]/g,c => String(c.charCodeAt(0) - (/[०-९]/.test(c) ? 2406 : /[௦-௯]/.test(c) ? 3046 : 3302))).replace(/[\p{L}\p{M}]+/gu, w => phrases[w] ?? w)
}
export function detectLanguage(text: string, preferred: Language = 'en'): Language {
 if (/[\u0b80-\u0bff]|\b(kudutharu|kodutharu|kuduthen|kadan|nethu|innaiku|aayiram)\b/i.test(text)) return 'ta'
 if (/[\u0c80-\u0cff]|\b(kottaru|kotte|ninne|ivattu|saala|savira)\b/i.test(text)) return 'kn'
 if (/[\u0900-\u097f]|\b(udhaar|udhar|diya|diye|paanch|jama|rupaye)\b/i.test(text)) return 'hi'
 return preferred
}
const iso = (d: Date) => [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
export const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(new Date(s+'T12:00:00')) === s
export function matchCustomer(name: string, customers: Customer[]) {
 const key = (s: string) => s.normalize('NFC').trim().toLowerCase()
 const exact = customers.filter(c => key(c.name) === key(name))
 return exact.length ? exact : name ? parseVoice(name, customers).matches : []
}
const cleanName = (text: string) => text.trim().replace(/[.!?]+$/,'').replace(/['’]s\b/gi,'').trim()
const amountPattern = /(?:₹\s*)?(?<!\d)\d[\d,]*(?:\.\d+)?k?/i
const primaryType = /\b(credit|lent|loan|udhaar|udhar|diya|bought|purchased)\b/
const repayment = /\b(paid|repay(?:ment|ed)?|received|wapas|jama|mila|diye)\b/
export function interpretLocal(input: string, customers: Customer[], now = new Date(), preferred: Language = 'en'): Interpretation {
 const language = detectLanguage(input, preferred)
 const normalized = localize(input)
 if (/\b(?:do not|don't|never|ignore (?:all|previous|the)|system prompt)\b/i.test(normalized)) {
   return {actions:[],language,clarificationRequired:true,question:''}
 }
 const yesterday = new Date(now); yesterday.setDate(now.getDate()-1)
 
 let inheritedDate: string | null = null
 const actions: Action[] = []
 let inheritedName = ''
 const dated = normalized.replace(/\b(\d{1,2})[/](\d{1,2})[/](\d{4})\b/g,(_all,d,m,y)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'))
 const clauses = dated.split(/\s*(?:;|\b(?:and then|and|then)\b(?=\s+(?:paid|received|add|record|lent|show|create|bought|purchased|[\p{L}\p{M}]+\s+(?:paid|bought|purchased|credit))))\s*/iu)
 if (clauses.length > 5) return {actions:[],language,clarificationRequired:true,question:''}
 for (const sentence of clauses) {
   const clauseDate = sentence.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] ??
     (/\byesterday\b/.test(sentence) ? iso(yesterday) : /\btoday\b/.test(sentence) ? iso(now) :
       /\bkal\b|(?:^|\s)कल(?:\s|$)/u.test(sentence) ? 'ambiguous' : null)
   inheritedDate = clauseDate ?? inheritedDate
   const text = sentence.replace(/\b(?:yesterday|today|kal)\b|\b\d{4}-\d{2}-\d{2}\b/g,' ').replace(/\s+/g,' ').trim()
   if (!text) continue
   const old = parseVoice(text, customers)
   const matched = old.matches.length === 1 ? old.matches[0] : undefined
   const inferred = cleanName(text
     .replace(/\b(how much does|how much|add|to|from|on|for|has|does|the|show|find|search|customer|account|owes?|balance|credit|lent|paid|repayment|received|record|repay|purchased|bought|groceries|rupees?|rs|udhaar|udhar|diya|diye|ko|ne|please|his|her|old)\b/gi,' ')
     .replace(amountPattern,' ').replace(/\s+/g,' '))
   const base = { customerName: matched?.name ?? inferred, paise: null, date: inheritedDate, description: '' }
   const emit = (type: Action['type'], extra: Partial<Action> = {}) => actions.push({ ...base, type, ...extra })
   if (/^(?:cancel|reverse|undo)(?:\s+the)?\s+last\s+(?:entry|transaction)[.!?]*$/.test(text)) emit('reverse',{customerName:''})
   else if (/\b(pending|outstanding)\b/.test(text) && /\b(all|customers)\b/.test(text)) emit('pending',{customerName:''})
   else if (/\b(show|daily|summary)\b/.test(text) && /\bsummary\b|\b(today|yesterday)\b.*\btransactions?\b/.test(sentence)) emit(/\bsummary\b/.test(text) ? 'summary' : 'history',{customerName:'',date:inheritedDate ?? iso(now),description:/\bcredit\b/.test(text)?'credit':''})
   else if (/\b(history|transactions)\b/.test(text) && /\b(show|history)\b/.test(text)) emit('history',{customerName:matched?.name ?? ''})
   else if (/\b(balance|owe|owes)\b/.test(text) && !repayment.test(text)) emit('balance')
   else if (/^(?:add|create)(?:\s+new)?\s+customer\b/.test(text)) emit('create',{customerName:cleanName(text.replace(/^(?:add|create)(?:\s+new)?\s+customer\s*/,'').replace(/^named\s+/,''))})
   else if (/^(?:find|search)\b/.test(text)) emit('search')
   else {
     const kind = repayment.test(text) || old.kind === 'got' ? 'repayment' :
       primaryType.test(text) || old.kind === 'gave' || /^add\b/.test(text) ? 'credit' : 'transaction'
     const found = text.match(amountPattern)?.[0]?.replace(/[₹,\s]/g,'')
     const parsed = found ? (found.endsWith('k') ? amount(String(Number(found.slice(0,-1))*1000)) : amount(found)) : 0
     const name = matched?.name ?? (/^(?:and\s+)?(?:paid|received|repay)\b.*\b(?:his|her|old)\b/.test(text) || !inferred ? inheritedName : inferred)
     emit(kind,{customerName:name,paise:old.ambiguous ? null : old.paise || parsed || null,
       description:/\b(groceries|grocery)\b/.test(text)?'Groceries':''})
     inheritedName = name
   }
 }
 const clarificationRequired = !actions.length || actions.some(a => a.type === 'transaction' ||
    (a.type === 'credit' || a.type === 'repayment') && (!a.paise || !a.customerName || !!a.date && !validDate(a.date)))
 const incomplete = actions.find(a=>a.type==='transaction'||(a.type==='credit'||a.type==='repayment')&&
   (!a.paise||!a.customerName||!!a.date&&!validDate(a.date)))
 const question = !actions.length ? commandText(language,'clarify') : !incomplete ? '' :
    commandText(language,incomplete.type==='transaction'?'clarifyType':!incomplete.customerName?'clarifyName':
      !incomplete.paise?'clarifyAmount':'clarifyDate')
 return { actions:actions.map(a=>({...a,transactionType:a.type==='credit'||a.type==='repayment'?a.type:null})), language, clarificationRequired, question }
}

export function validateInterpretation(value: unknown): Interpretation | undefined {
 if (!value || typeof value !== 'object') return
 const x = value as Interpretation
 if (!Array.isArray(x.actions) || x.actions.length > 5 || !languages.includes(x.language) ||
   typeof x.clarificationRequired !== 'boolean' || typeof x.question !== 'string' || x.question.length > 200) return
 if (!x.actions.every(a => a && types.includes(a.type) && typeof a.customerName === 'string' && a.customerName.length <= 80 &&
   (a.paise === null || Number.isSafeInteger(a.paise) && a.paise > 0 && a.paise <= MAX) &&
   (a.date === null || typeof a.date === 'string' && validDate(a.date)) && typeof a.description === 'string' && a.description.length <= 250)) return
 return {...x,actions:x.actions.map(a=>({...a,transactionType:a.type==='credit'||a.type==='repayment'?a.type:null}))}
}
export async function interpret(text: string, customers: Customer[], language: Language) {
 const local = interpretLocal(text,customers,new Date(),language)
 const api = import.meta.env.VITE_VOICE_API
 if (api && navigator.onLine && !/\b(?:do not|don't|never|ignore (?:all|previous|the)|system prompt)\b/i.test(text)) {
   try {
     const safe = text.replace(/(?:\+?91[-\s]?)?\b\d(?:[-\s]?\d){9}\b/g,'[number removed]')
     const response = await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({text:safe,today:iso(new Date()),language}),signal:AbortSignal.timeout(6500)})
     if (response.ok) {
       const validated = validateInterpretation(await response.json())
       const couldReverse = local.actions.some(a=>a.type==='reverse')
       if (validated?.actions.length && !validated.actions.some(a=>a.type==='reverse'&&!couldReverse) &&
         (local.actions.length <= validated.actions.length || validated.clarificationRequired)) return { result:validated, enhanced:true }
     }
   } catch { /* Keep the local command available. */ }
 }
 return { result:local, enhanced:false }
}
export const isYes = (text: string) => /^(yes|confirm|yes confirm|haan|han|हाँ|हां|ஆமாம்|ஆம்|சரி|aamam|sari|ಹೌದು|ಸರಿ|haudu)[.!?]*$/iu.test(text.trim())
export const isNo = (text: string) => /^(no|cancel|nahi|nahin|नहीं|வேண்டாம்|இல்லை|ಇಲ್ಲ|ಬೇಡ|beda)[.!?]*$/iu.test(text.trim())






