import 'fake-indexeddb/auto'
import { afterEach, expect, test, vi } from 'vitest'
import { interpret,interpretLocal,isYes,matchCustomer,validateInterpretation } from '../src/commands'
import { applyCommands } from '../src/command-store'
import { backup,balance,LedgerDB,restore,saveCustomer,saveEntry,today,type Entry } from '../src/data'

const customers=['Ravi','Ramesh','Kumar','Suresh','ரவி','ರವಿ'].map((name,i)=>({id:String(i),name,phone:'',address:''}))
const date=new Date(2026,10,30,10)
const cases=[
 ['Ravi 500 rupees credit.','credit','Ravi',50000,'en'],
 ['Ravi 200 kudutharu.','repayment','Ravi',20000,'ta'],
 ['Ramesh ko 500 udhaar diya.','credit','Ramesh',50000,'hi'],
 ["Add 300 rupees to Kumar's account.",'credit','Kumar',30000,'en'],
 ['How much does Ravi owe?','balance','Ravi',null,'en'],
 ['Yesterday Suresh purchased groceries for 700 rupees.','credit','Suresh',70000,'en'],
 ['ரவி ஐநூறு ரூபாய் கடன்','credit','ரவி',50000,'ta'],
 ['ரவி ௫௦௦ ரூபாய் கடன்','credit','ரவி',50000,'ta'],
 ['ರವಿ ೨೦೦ ರೂಪಾಯಿ ಕೊಟ್ಟರು','repayment','ರವಿ',20000,'kn'],
 ['Ravi 200 kottaru','repayment','Ravi',20000,'kn'],
 ['Ravi credit five hundred please','credit','Ravi',50000,'en'],
 ['Ravi 500','transaction','Ravi',50000,'en'],
 ['Ravi credit','credit','Ravi',null,'en'],
] as const
test.each(cases)('%s',(text,type,customerName,paise,language)=>{
 const answer=interpretLocal(text,customers,date)
 expect(answer.language).toBe(language)
 expect(answer.actions[0]).toMatchObject({type,customerName,paise})
})
test('handles multiple commands, retrieval, cancellation, dates and similar names',()=>{
 expect(interpretLocal('Ravi bought groceries for 500 and paid 200 from his old balance.',customers,date).actions)
   .toMatchObject([{type:'credit',customerName:'Ravi',paise:50000},{type:'repayment',customerName:'Ravi',paise:20000}])
 expect(interpretLocal("Show today's credit transactions.",customers,date).actions[0]).toMatchObject({type:'history',date:'2026-11-30',description:'credit'})
 expect(interpretLocal('Yesterday Suresh purchased groceries for 700 rupees.',customers,date).actions[0].date).toBe('2026-11-29')
 expect(interpretLocal('Show all customers who have pending payments.',customers,date).actions[0].type).toBe('pending')
 expect(interpretLocal('Cancel the last transaction.',customers,date).actions[0].type).toBe('reverse')
 expect(matchCustomer('Ravi',[...customers,{...customers[0],id:'other'}])).toHaveLength(2)
 expect(isYes('yes confirm')).toBe(true)
 expect(isYes('yes add another 500')).toBe(false)
})
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()})
test('no endpoint uses the local engine without making a request',async()=>{
 vi.stubEnv('VITE_VOICE_API','')
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch)
 expect((await interpret('Ravi paid 200',customers,'en')).enhanced).toBe(false)
 expect(fetch).not.toHaveBeenCalled()
})
test('Gemini success is validated, and missing key, outage and bad JSON fall back',async()=>{
 vi.stubEnv('VITE_VOICE_API','/api/voice')
 vi.stubGlobal('navigator',{onLine:true})
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch)
 const result=interpretLocal('Ravi paid 200',customers,date)
 fetch.mockResolvedValueOnce(new Response(JSON.stringify(result)))
 expect((await interpret('Ravi paid 200',customers,'en')).enhanced).toBe(true)
 for(const status of [503,429,502]) {
   fetch.mockResolvedValueOnce(new Response('{}',{status}))
   expect((await interpret('Ravi paid 200',customers,'en')).result.actions[0].paise).toBe(20000)
 }
 fetch.mockResolvedValueOnce(new Response(JSON.stringify({...result,actions:[{...result.actions[0],paise:-500}]})))
 expect((await interpret('Ravi paid 200',customers,'en')).enhanced).toBe(false)
 fetch.mockRejectedValueOnce(Error())
 expect((await interpret('Ravi paid 200',customers,'en')).enhanced).toBe(false)
 expect(validateInterpretation({...result,actions:[{...result.actions[0],date:'2026-02-30'}]})).toBeUndefined()
})
test('writes atomically, rejects repeated confirmations, and reverses with the original intact',async()=>{
 const store=new LedgerDB('command-test')
 try {
   await saveCustomer(customers[0],store);await saveCustomer(customers[1],store)
   const original:Entry={id:'before',customer:'0',kind:'gave',paise:5000,note:'',date:today(),created:0}
   await saveEntry(original,store)
   const id=crypto.randomUUID()
   const reverse={move:{customer:'0',kind:'got' as const,paise:5000,note:'Reversal',date:today(),expected:5000,reverses:original.id}}
   await expect(applyCommands(id,[reverse,{move:{...reverse.move,customer:'missing'}}],store)).rejects.toThrow('entryError')
   expect(await store.entries.count()).toBe(1)
   await applyCommands(id,[reverse],store)
   await expect(applyCommands(id,[reverse],store)).rejects.toThrow('duplicate')
   expect(await store.entries.get(original.id)).toEqual(original)
   expect(balance(await store.entries.toArray())).toBe(0)
   const snapshot=await backup(store)
   await restore(JSON.stringify(snapshot),store)
   expect(await backup(store)).toEqual(snapshot)
 }finally{await store.delete()}
})

