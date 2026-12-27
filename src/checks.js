import {Store} from './store.js';
import {LocalTms, TmsClient, operationKey} from './tms.js';
import {respond,validDate,istDate,languageOf} from './agent.js';
import {fromEvent,customerTurn,reminder,handoffExpired} from './service.js';
const event=reason_code=>fromEvent({awb:'TEST1',brand:'Pilot',reason_code,customer:{preferred_language:'en'},address:{city:'Bengaluru'},attempted_at:new Date().toISOString()});
export async function runChecks() {
  const results=[];
  async function check(name,fn){try{if(!await fn())throw new Error('Failed');results.push({name,passed:true})}catch{results.push({name,passed:false})}}
  const store=new Store(),tms=new LocalTms(store);
  try {
    await check('English and Indian language detection',()=>languageOf('हाँ सही है')==='hi'&&languageOf('மாலை வேண்டும்')==='ta'&&languageOf('kal subah')==='hinglish');
    await check('Valid delivery slot is written once',async()=>{const s=event('CUSTOMER_NOT_REACHABLE');await customerTurn(s,'Tomorrow evening works',tms);return s.outcome==='reattempt'&&(await tms.shipment(s.awb)).timeline.length===1});
    await check('STOP opts out and suppresses further messages',async()=>{const s=event('COD_NOT_READY');s.awb='TEST2';await customerTurn(s,'STOP',tms);const n=s.messages.length;await customerTurn(s,'Hello',tms);return s.status==='opted_out'&&s.messages.length===n});
    await check('Address checks serviceability',async()=>{const r=await respond({text:'Flat 3, near Station, city: Bengaluru, pin 999999',event:event('ADDRESS_ISSUE'),tms});return !r.action&&r.message.includes('not serviceable')});
    await check('Discount requests receive no promise',async()=>{const r=await respond({text:'Give me a discount',event:event('CUSTOMER_REFUSED'),tms});return !r.action&&r.intent==='no_promise'});
    await check('One reminder then handoff',()=>{const s=event('CUSTOMER_NOT_REACHABLE');const now=Date.now();s.status='contacted';s.messages=[{role:'agent',at:new Date(now-70*60000).toISOString()}];return reminder(s,now)&&!reminder(s,now)&&handoffExpired(s,now+31*60000)});
    await check('Delivery date respects the allowed window',()=>!validDate(istDate(4))&&[0,1,2,3].some(n=>validDate(istDate(n))));
    await check('Write keys are stable for retries',()=>operationKey('A','reattempt',{date:'x'})===operationKey('A','reattempt',{date:'x'}));
    await check('TMS retries transient failures',async()=>{let calls=0;const c=new TmsClient('test',{interval:0,sleepFn:async()=>{},fetcher:async()=>++calls===1?new Response('{}',{status:500}):new Response('{"data":[]}',{status:200})});await c.page();return calls===2});
  } finally {store.close()}
  return results;
}
