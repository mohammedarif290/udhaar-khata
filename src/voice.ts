import { romanize } from './hindi.ts'
import { amount } from './amount.ts'
import type { Customer } from './data'

const numberWords: Record<string, number> = {
  zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10,
  eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,
  twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,
  ek:1,do:2,teen:3,char:4,chaar:4,panch:5,paanch:5,chhe:6,che:6,saat:7,aath:8,nau:9,das:10,
  bees:20,tees:30,chalis:40,pachas:50,pachaas:50,saath:60,sattar:70,assi:80,nabbe:90,
  dhai:2.5,dhaai:2.5,dedh:1.5,derh:1.5,adhe:0.5,
}
const aliases: Record<string,string> = {
  'एक':'ek','दो':'do','तीन':'teen','चार':'chaar','पाँच':'paanch','पांच':'paanch','छह':'chhe','सात':'saat','आठ':'aath','नौ':'nau','दस':'das','पचास':'pachas','सौ':'sau','हज़ार':'hazaar','हजार':'hazaar','लाख':'lakh','ढाई':'dhai','डेढ़':'dedh','उधार':'udhaar','दिया':'diya','दिये':'diye','दिए':'diye','ने':'ne','को':'ko','रुपये':'rupaye','रुपए':'rupaye','जमा':'jama','वापस':'wapas','बकाया':'balance','जी':'ji','भाई':'bhai','मिले':'mila','मिला':'mila',
}
const scales: Record<string, number> = { hundred:100,sau:100,thousand:1000,hazaar:1000,hazar:1000,lakh:100000,lac:100000,crore:10000000 }
const normalize = (s: string) => s.toLowerCase().replace(/[०-९]/g, c => String(c.charCodeAt(0) - 2406))
  .replace(/(\d),(?=\d)/g, '$1').replace(/[^\p{L}\p{M}\d.\s]/gu, ' ').trim().split(/\s+/)
  .map(word => word.replace(/^\.+|\.+$/g, '')).filter(Boolean)
const honorifics = new Set(['ji','bhai','uncle','aunty','auntie','sir','madam','जी','भाई'])
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (const [i, char] of [...a].entries()) {
    const next = [i + 1]
    for (let j = 0; j < b.length; j++) next.push(Math.min(next[j] + 1, row[j + 1] + 1, row[j] + Number(char !== b[j])))
    row = next
  }
  return row[b.length]
}
const phonetic = (s: string) => s.replace(/([a-z])\1+/g, '$1').replace(/sh/g, 's').replace(/a$/, '')
function numberToken(word: string) {
  if (Object.hasOwn(numberWords, word)) return numberWords[word]
  if (/^\d+(\.\d+)?k?$/.test(word)) return parseFloat(word) * (word.endsWith('k') ? 1000 : 1)
  return undefined
}
export function parseVoice(text: string, customers: Customer[], current?: string) {
  const raw = normalize(text)
  const words = raw.map(w => aliases[w] ?? w)
  const sentence = words.join(' ')
  const lookup = /\b(balance|outstanding|show)\b/.test(sentence) && !/\b(paid|credit|jama|diya|diye)\b/.test(sentence)
  const explicitGave = /\b(credit|udhaar|udhar|lent|baaki|diya|add)\b/.test(sentence)
  const explicitGot = /\b(received|paid|wapas|vapas|jama|mila|diye|repayment)\b/.test(sentence)
  const kind: "balance" | "gave" | "got" | undefined = lookup ? 'balance' : explicitGot ? 'got' : explicitGave ? 'gave' : /\bgave\b/.test(sentence) ? (/^i gave\b/.test(sentence) ? 'gave' : 'got') : undefined
  const amounts: number[] = []
  const consumed = new Set<number>()
  for (let i = 0; i < words.length; i++) {
    if (numberToken(words[i]) === undefined && !Object.hasOwn(scales, words[i])) continue
    let total = 0, group = 0, previous = -1
    for (; i < words.length; i++) {
      const word = words[i]
      const n = numberToken(word), scale = Object.hasOwn(scales, word) ? scales[word] : 0
      if (word === 'and' && numberToken(words[i + 1]) !== undefined) { consumed.add(i); continue }
      if (n === undefined && !scale) break
      if (n !== undefined && previous >= 0 && !(previous >= 20 && previous % 10 === 0 && n < 10)) break
      consumed.add(i)
      if (scale === 100) group = (group || 1) * scale
      else if (scale) { total += (group || 1) * scale; group = 0 }
      else group += n!
      previous = n ?? -1
    }
    i--
    const value = total + group
    amounts.push(amount(String(Math.round(value * 100) / 100)))
  }
  const nameWords = raw.filter((word, i) => !consumed.has(i) && !honorifics.has(word) &&
    !/^(i|me|to|for|from|the|a|in|of|has|please|record|ko|ne|ka|so|rupees?|rupay[ea]?|rs|रुपये|रुपए|show|balance|outstanding|received|paid|credit|udhaar|udhar|lent|baaki|diya|de|add|wapas|vapas|jama|mila|diye|gave|payment|repayment|and|उधार|दिया|दिए|दिये|ने|को|जमा|वापस|बकाया|मिला|मिले)$/.test(word))
  const ranked = customers.flatMap(c => {
    const parts = normalize(c.name).filter(w => !honorifics.has(w)).map(romanize)
    if (!parts.length) return []
    const full = parts.join(' ')
    const phrases = nameWords.flatMap((_, i) => [parts.length, 1].map(len => nameWords.slice(i, i + len).map(romanize).join(' ')))
    const score = Math.min(...phrases.map(p => p === full ? 0 : p === parts[0] ? 1 :
      p.length >= 4 && phonetic(p) === phonetic(full) ? 1 :
      p.length >= 4 && distance(p, full) <= (full.length >= 8 ? 2 : 1) ? 2 : Infinity))
    return Number.isFinite(score) ? [{ c, score }] : []
  })
  const best = Math.min(...ranked.map(row => row.score))
  const matches = ranked.filter(row => row.score === best).map(row => row.c)
  if (!matches.length && !nameWords.length && current) matches.push(...customers.filter(c => c.id === current))
  return { kind, paise: amounts.length === 1 ? amounts[0] : 0, ambiguous: amounts.length > 1 || explicitGave && explicitGot,
    name: nameWords.join(' '), matches }
}
export function chooseTranscript<T extends { text: string; confidence: number }>(options: T[], customers: Customer[], current?: string) {
  const rank = (o: T) => {
    const p = parseVoice(o.text, customers, current)
    return Number(!!p.kind) * 3 + Number(!!p.matches.length) * 5 + Number(!!p.paise) * 4 - Number(p.ambiguous) * 3 + o.confidence
  }
  return [...options].sort((a, b) => rank(b) - rank(a))[0]
}

export type Alternative = { text: string; confidence: number }
type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void; stop(): void; abort(): void
}
const browser = globalThis as typeof globalThis & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
const Engine = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
export interface SpeechService {
  startListening(lang: string): void
  stopListening(commit?: boolean): void
  onResult: (options: Alternative[], final: boolean) => void
  onError: (code: string) => void
}
export const speechSupported = !!Engine
export function webSpeech(): SpeechService {
  let recognition: Recognition | undefined
  let active = false
  let finishing = false
  let attempts = 0
  let result: Alternative[] | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  function end() {
    active = false
    finishing = false
    clearTimeout(timer)
    const engine = recognition
    recognition = undefined
    if (engine) {
      engine.onend = engine.onerror = engine.onresult = null
      try { engine.abort() } catch { /* Engine already stopped. */ }
    }
  }
  function deliver() {
    const captured = result
    end()
    result = undefined
    if (captured?.length) service.onResult(captured, true)
    else service.onError('noSpeech')
  }
  function open(lang: string) {
    if (!Engine) { end(); service.onError('voiceUnsupported'); return }
    try {
      const engine = recognition = new Engine()
      engine.lang = lang
      engine.interimResults = true
      engine.maxAlternatives = 5
      engine.onresult = event => {
        if (!active || recognition !== engine) return
        const segment = event.results[event.resultIndex]
        if (!segment?.length) return
        const options = Array.from(segment, item => ({ text: item.transcript, confidence: item.confidence || 0 }))
        if (segment.isFinal) {
          result = options
          if (finishing) { deliver(); return }
        }
        service.onResult(options, false)
      }
      engine.onerror = ({ error }) => {
        if (!active || recognition !== engine || error === 'aborted' || error === 'no-speech') return
        end()
        result = undefined
        service.onError(['not-allowed','service-not-allowed'].includes(error) ? 'micDenied' : 'voiceError')
      }
      engine.onend = () => {
        if (!active || recognition !== engine) return
        recognition = undefined
        if (finishing) deliver()
        else if (result) return
        else if (attempts++ < 1) timer = setTimeout(() => { if (active && !finishing) open(lang) }, 200)
        else deliver()
      }
      engine.start()
    } catch { end(); service.onError('voiceError') }
  }
  const service: SpeechService = {
    onResult: () => {}, onError: () => {},
    startListening(lang) {
      service.stopListening()
      active = true
      attempts = 0
      open(lang)
    },
    stopListening(commit = false) {
      if (!commit) { end(); result = undefined; return }
      if (!active || finishing) return
      if (result || !recognition) { deliver(); return }
      finishing = true
      timer = setTimeout(deliver, 1500)
      try { recognition.stop() } catch { deliver() }
    },
  }
  return service
}

