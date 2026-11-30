import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'

const input = { text: 'Ravi paid 500, contact 9876543210', today: '2026-11-30', language: 'en' }
async function call(handler, body=input) {
 const req=Object.assign(Readable.from([JSON.stringify(body)]),{
   url:'/api/voice',method:'POST',headers:{'content-type':'application/json'},socket:{remoteAddress:'local-test'}
 })
 const res={
   status:0,payload:null,headers:{},
   setHeader(k,v){this.headers[k]=v},
   writeHead(status){this.status=status},
   end(body){this.payload=JSON.parse(body)}
 }
 await handler(req,res)
 return res
}

test('server works without a key and rejects unavailable or invalid provider responses',async t=>{
 const previous=process.env.GEMINI_API_KEY
 t.after(()=>{if(previous===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=previous})
 delete process.env.GEMINI_API_KEY
 const local=await import('../server/index.mjs?local-test')
 assert.equal((await call(local.handleRequest)).status,503)
 process.env.GEMINI_API_KEY='unit-test-only'
 const enhanced=await import('../server/index.mjs?enhanced-test')
 const mock=t.mock.method(globalThis,'fetch',async(url,options)=>{
   assert.match(url,/generativelanguage\.googleapis\.com/)
   assert.equal(options.headers['x-goog-api-key'],'unit-test-only')
   assert.doesNotMatch(options.body,/9876543210|unit-test-only/)
   const interpretation={language:'en',clarificationRequired:false,question:'',
     actions:[{type:'repayment',customerName:'Ravi',paise:50000,date:null,description:''}]}
   return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(interpretation)}]}}]}))
 })
 const result=await call(enhanced.handleRequest)
 assert.equal(result.status,200)
 assert.equal(result.payload.actions[0].paise,50000)
 assert.equal((await call(enhanced.handleRequest,{...input,text:'x'.repeat(601)})).status,400)
 mock.mock.mockImplementation(async()=>new Response('',{status:429}))
 assert.equal((await call(enhanced.handleRequest)).status,429)
 mock.mock.mockImplementation(async()=>new Response('{}'))
 assert.equal((await call(enhanced.handleRequest)).status,502)
})

