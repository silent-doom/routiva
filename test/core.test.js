import test from 'node:test';
import assert from 'node:assert/strict';
import {runChecks} from '../src/checks.js';
import {respond,istDate,validDate} from '../src/agent.js';
import {TmsClient} from '../src/tms.js';

test('pilot behavior checks',async()=>{const results=await runChecks();assert.deepEqual(results.filter(r=>!r.passed),[])});
test('Sunday and out-of-range dates are rejected',()=>{
 const monday=new Date('2026-12-28T06:00:00Z');
 assert.equal(validDate('2027-01-03',monday),false);
 assert.equal(validDate(istDate(4,monday),monday),false);
 assert.equal(validDate(istDate(1,monday),monday),true);
 const sat=new Date('2026-12-26T06:00:00Z');
 assert.equal(validDate('2026-12-27',sat),false);
});
test('retry sends the same idempotency key after a lost write response',async()=>{
 const keys=[];
 const client=new TmsClient('test',{interval:0,sleepFn:async()=>{},fetcher:async(_url,opts)=>{
   keys.push(opts.headers['Idempotency-Key']);
   if(keys.length===1)throw new Error('Response lost');
   return new Response('{"ok":true}',{status:200});
 }});
 await client.write('AWB1','reattempt',{date:'2026-12-28',slot:'morning'});
 assert.equal(keys.length,2);assert.ok(keys[0]);assert.equal(keys[0],keys[1]);
});
test('no action on an incomplete slot',async()=>{
 const result=await respond({text:'Tomorrow',event:{reason_code:'CUSTOMER_NOT_REACHABLE'},tms:{}});
 assert.equal(result.action,undefined);
});
test('pagination follows next_page until null',async()=>{
 const paths=[];
 const client=new TmsClient('test',{interval:0,fetcher:async url=>{
   paths.push(url);
   return Response.json(paths.length===1?{data:[{awb:'A'}],next_page:2}:{data:[{awb:'B'}],next_page:null});
 }});
 const awbs=[];for await(const row of client.events())awbs.push(row.awb);
 assert.deepEqual(awbs,['A','B']);assert.equal(paths.length,2);
});
test('rate-limit responses honor Retry-After',async()=>{
 const delays=[];let calls=0;
 const client=new TmsClient('test',{interval:0,sleepFn:async ms=>delays.push(ms),fetcher:async()=>++calls===1?new Response('{}',{status:429,headers:{'retry-after':'3'}}):Response.json({data:[]})});
 await client.page();assert.equal(calls,2);assert.ok(delays[0]>=3000);
});
test('negated payment and cancellation do not cause writes',async()=>{
 for(const text of ["I don't want prepaid","Please do not cancel"]){
  const result=await respond({text,event:{reason_code:'COD_NOT_READY'},tms:{}});
  assert.equal(result.action,undefined);
 }
});
test('weekday scheduling resolves within the allowed window',async()=>{
 const result=await respond({text:'Tuesday morning please',now:new Date('2026-12-28T06:00:00Z'),event:{reason_code:'CUSTOMER_NOT_REACHABLE'},tms:{}});
 assert.equal(result.action,'reattempt');assert.equal(result.payload.date,'2026-12-29');
});
test('model input contains only approved vocabulary',async()=>{
 const {maskedSignals}=await import('../src/llm.js');
 const tokens=maskedSignals('My name is Exampleperson, phone 9876543210, delivery tomorrow');
 assert.deepEqual(tokens,['delivery','tomorrow']);
});
test('corrected pincode preserves the street and landmark',async()=>{
 const event={reason_code:'ADDRESS_ISSUE',address:{city:'Bengaluru'}};
 const tms={pincode:async pin=>({serviceable:pin==='560001'})};
 const first=await respond({text:'Flat 3, Oak Apartments, near Station, pincode 999999',event,tms});
 assert.equal(first.action,undefined);
 const second=await respond({text:'Sorry, 560001',event,tms,state:first.state});
 assert.equal(second.action,'address_update');
 assert.equal(second.payload.line1,'Flat 3, Oak Apartments');
 assert.equal(second.payload.landmark,'Station');
 assert.equal(second.payload.pincode,'560001');
});
test('local ML suggestions are advisory and omit unknown personal tokens',async()=>{
 const {predict,features}=await import('../src/intent.js');
 const f=features('Exampleperson 9876543210 tomorrow evening','CUSTOMER_NOT_REACHABLE');
 assert.ok(!f.join(' ').includes('exampleperson'));
 assert.ok(!f.join(' ').includes('9876543210'));
 const p=predict('Tomorrow evening works','CUSTOMER_NOT_REACHABLE');
 assert.ok(p && p.score>=0 && p.score<=1);
 const r=await respond({text:'Maybe',event:{reason_code:'CUSTOMER_NOT_REACHABLE'},tms:{},insight:{label:'reattempt',review:false}});
 assert.equal(r.action,undefined);
});
test('guided demo scenarios use local write-backs',async()=>{
 const {runScenario}=await import('../src/service.js');
 const {Store}=await import('../src/store.js');
 const {LocalTms}=await import('../src/tms.js');
 const store=new Store(),tms=new LocalTms(store);
 try {
  for(const [kind,outcome] of [['reschedule','reattempt'],['address','address_update'],['prepaid','prepaid'],['optout','opt_out']]){
   const s=await runScenario(kind,tms);
   assert.equal(s.mode,'demo');assert.equal(s.outcome,outcome);
   assert.equal((await tms.shipment(s.awb)).timeline.length,1);
  }
 } finally {store.close()}
});
test('product branding is configurable and HTML text is escaped',async()=>{
 const {productBrand,htmlText}=await import('../src/product-brand.js');
 const previous=process.env.PRODUCT_NAME;
 try{
  process.env.PRODUCT_NAME='Example & Co';
  assert.equal(productBrand().name,'Example & Co');assert.equal(htmlText('<Example>'),'&lt;Example&gt;');
 } finally {if(previous===undefined)delete process.env.PRODUCT_NAME;else process.env.PRODUCT_NAME=previous;}
});
test('attention queue uses explicit time and handoff rules',async()=>{
 const {priorityFor}=await import('../src/service.js');
 const now=Date.parse('2026-12-27T12:00:00Z');
 assert.equal(priorityFor({status:'new',createdAt:'2026-12-27T11:29:00Z'},now),'Contact window exceeded');
 assert.equal(priorityFor({status:'contacted',createdAt:'2026-12-27T10:00:00Z'},now),'Resolution overdue');
 assert.equal(priorityFor({status:'handoff',createdAt:'2026-12-27T11:59:00Z'},now),'Waiting for operations');
 assert.equal(priorityFor({status:'resolved',createdAt:'2026-12-27T10:00:00Z'},now),null);
});
