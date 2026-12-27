import {randomUUID} from 'node:crypto';
import {predict} from './intent.js';
import {brandLanguage,brandTone,allowedAction} from './brands.js';
import {initialMessage, respond, REASONS, validDate, istDate} from './agent.js';

const stamp=()=>new Date().toISOString();
export function timeline(s,event,detail,at=stamp()) {
  s.timeline ||= []; s.timeline.push({at,event,detail});
}
export function message(s,role,text) {
  s.messages ||= [];
  const at=stamp();
  s.messages.push({id:randomUUID(),role,text,at});
  timeline(s,role==='agent'?'AGENT_MESSAGE':role==='operator'?'OPERATOR_MESSAGE':'CUSTOMER_MESSAGE',
    role==='agent'?'Rescue agent sent a message':role==='operator'?'Operations sent a message':'Customer replied',at);
}
export function fromEvent(e, mode='live') {
  return {awb:e.awb,ndr_id:e.ndr_id,brand:e.brand,reason_code:e.reason_code,customer:e.customer||{},
    address:e.address||{},payment_mode:e.payment_mode,cod_amount:e.cod_amount,
    createdAt:e.attempted_at||stamp(),status:'new',mode,state:{},messages:[],timeline:[
      {at:e.attempted_at||stamp(),event:'DELIVERY_FAILED',detail:REASONS[e.reason_code]||e.reason_code}
    ]};
}
export function contact(s) {
  if (s.messages.length || s.state?.closed) return;
  const lang=s.customer?.preferred_language;
  s.state={...s.state,lang:brandLanguage(s.brand,lang)};
  message(s,'agent',brandTone(s.brand,initialMessage(s,s.state.lang),s.state.lang)); s.status='contacted';
  timeline(s,'CONTACTED','Delivery conversation opened');
}
export async function commit(s, action, payload, tms) {
  // Do not acknowledge a change until the TMS has accepted it. Retries reuse the same operation key.
  const result=await tms.write(s.awb,action,payload);
  const labels={reattempt:'Re-attempt scheduled',address_update:'Address updated',prepaid:'Prepaid requested',rto:'Return confirmed',opt_out:'Customer opted out'};
  timeline(s,action.toUpperCase(),labels[action]);
  s.status=action==='opt_out'?'opted_out':action==='rto'?'returned':'resolved';
  s.outcome=action; s.resolvedAt=stamp(); s.lastWrite=result;
  return result;
}
export async function customerTurn(s,text,tms) {
  if (s.state?.optedOut || s.status==='opted_out') return [];
  if (s.owner==='human') {
    message(s,'customer',text); timeline(s,'CUSTOMER_MESSAGE','Customer replied to the desk'); return [];
  }
  contact(s);
  s.insight=predict(text,s.reason_code);
  message(s,'customer',text);
  const result=await respond({text,event:s,state:s.state,tms,insight:s.insight});
  if(s.insight && result.action && s.insight.label!==result.action) s.insight={...s.insight,review:true};
  if (result.silent) return [];
  if (result.action && !allowedAction(s.brand,result.action)) {
    s.owner='human';s.status='handoff';s.state={...s.state,handoff:true};
    timeline(s,'HANDOFF','Action requires brand approval');
    message(s,'agent','Our operations team will help with this request.');
    return [s.messages.at(-1).text];
  }
  if (result.action) {
    try { await commit(s,result.action,result.payload,tms); }
    catch (e) {
      timeline(s,'WRITE_PENDING','TMS update could not be confirmed');
      s.pending={action:result.action,payload:result.payload};
      s.status='handoff'; s.owner='human';
      if(result.action==='opt_out') {
        s.status='opted_out'; s.state={...result.state,optedOut:true,closed:true};
        message(s,'agent','You have been opted out. We will not message you again.');
        return [s.messages.at(-1).text];
      }
      message(s,'agent','The update could not be confirmed. Our operations team will follow up.');
      return [s.messages.at(-1).text];
    }
  }
  s.state=result.state;
  if (result.state.handoff) {s.status='handoff';s.owner='human';timeline(s,'HANDOFF','Assigned to operations');}
  if (result.state.closed && !result.action) s.status='closed';
  message(s,'agent',result.message);
  return [result.message];
}
export function reminder(s, now=Date.now()) {
  if (s.status!=='contacted' || s.owner==='human' || s.state?.reminded || s.messages.some(m=>m.role==='customer')) return false;
  const opened=Date.parse(s.messages[0]?.at||'');
  if (!Number.isFinite(opened) || now-opened<30*60000) return false;
  const lang=s.state?.lang||'en';
  const texts={en:'A quick reminder about your delivery. Please reply if you would like help. Our team can assist next.',hi:'आपकी डिलीवरी का एक अनुस्मारक। मदद चाहिए तो जवाब दें।',hinglish:'Aapki delivery ka ek reminder. Madad chahiye toh reply kar dijiye.',ta:'உங்கள் டெலிவரிக்கான நினைவூட்டல். உதவி தேவைப்பட்டால் பதிலளிக்கவும்.'};
  message(s,'agent',texts[lang]||texts.en); s.state.reminded=true;
  timeline(s,'REMINDER','One reminder sent');
  return true;
}
export function handoffExpired(s,now=Date.now()) {
  if (s.status!=='contacted' || !s.state?.reminded || s.messages.some(m=>m.role==='customer')) return false;
  if (now-Date.parse(s.messages.at(-1).at)<30*60000) return false;
  s.status='handoff';s.owner='human';timeline(s,'HANDOFF','No reply after one reminder');return true;
}
export async function manualOutcome(s,action,payload,tms) {
  if (s.status==='opted_out') throw new Error('Customer has opted out');
  if (!['reattempt','address_update','prepaid','rto','opt_out'].includes(action)) throw new Error('Invalid outcome');
  if (action==='reattempt' && (!validDate(payload.date) || !['morning','afternoon','evening'].includes(payload.slot))) throw new Error('Choose a valid date and slot');
  if (action==='address_update') {
    if (!payload.line1 || !payload.landmark || !payload.city || !/^\d{6}$/.test(payload.pincode||'')) throw new Error('Complete the address and pincode');
    if (!(await tms.pincode(payload.pincode)).serviceable) throw new Error('Pincode is not serviceable');
  }
  if (action==='prepaid') payload={mode:'prepaid'};
  if (action==='opt_out') payload={};
  if (action==='rto') payload={reason:String(payload.reason||'Customer refused delivery').slice(0,150)};
  await commit(s,action,payload,tms);
  s.state={...s.state,closed:true,optedOut:action==='opt_out',outcome:action};
  if(action==='opt_out') s.owner=null;
}
export function seed(store) {
  if (store.get('seed-v1')) return;
  const names=['Aarav Mehta','Meera Nair','Rohan Shah','Ananya Rao','Kabir Sethi','Ishita Das','Vikram Iyer','Nisha Patel','Dev Kapoor','Sana Khan','Arjun Joshi','Priya Menon'];
  const brands=['Wakefit','Myntra','Nykaa','boAt','Urban Ladder','Mamaearth'];
  const reasons=['CUSTOMER_NOT_REACHABLE','ADDRESS_ISSUE','FUTURE_DELIVERY_REQUESTED','COD_NOT_READY','CUSTOMER_REFUSED'];
  for(let i=0;i<24;i++) {
    const at=new Date(Date.now()-(i*11+8)*60000).toISOString();
    const s=fromEvent({awb:'DLV2600'+String(1042+i),ndr_id:'NDR-DEMO-'+(i+1),brand:brands[i%brands.length],reason_code:reasons[i%reasons.length],
      customer:{name:names[i%names.length],preferred_language:['en','hinglish','hi','ta'][i%4]},
      address:{city:['Bengaluru','Mumbai','Delhi','Chennai'][i%4],pincode:['560001','400001','110001','600001'][i%4]},
      payment_mode:'COD',cod_amount:[899,1299,749,1599][i%4],attempted_at:at},'demo');
    if(i%6!==0) contact(s);
    if(i%6===2 || i%6===4) {
      s.status=i%6===4?'returned':'resolved';s.outcome=i%6===2?'reattempt':'rto';s.state.closed=true;
      s.resolvedAt=new Date(Date.parse(at)+24*60000).toISOString();
      message(s,'customer',i%6===2?'Tomorrow evening works for me.':'Please return the shipment.');
      message(s,'agent','Confirmed · '+(i%6===2?'Re-attempt scheduled':'Return confirmed'));
      timeline(s,s.outcome.toUpperCase(),i%6===2?'Re-attempt scheduled':'Return confirmed',s.resolvedAt);
    } else if(i%6===3) {
      s.status='handoff';s.owner='human';message(s,'customer','Can your team help me with this?');
      timeline(s,'HANDOFF','Assigned to operations');
    }
    if(i===1) {
      message(s,'customer','Mera address update karna hai.');
      message(s,'agent','House number, landmark, city aur pincode bhej dijiye.');
      timeline(s,'CUSTOMER_MESSAGE','Address update requested');
    }
    store.save(s);
  }
  store.set('seed-v1',true);
}
export function metrics(rows) {
  const contacted=rows.filter(s=>s.messages.length>0).length;
  const resolved=rows.filter(s=>['resolved','returned'].includes(s.status)).length;
  const rescued=rows.filter(s=>s.status==='resolved').length;
  const times=rows.filter(s=>s.resolvedAt).map(s=>(Date.parse(s.resolvedAt)-Date.parse(s.createdAt))/60000).filter(n=>n>=0).sort((a,b)=>a-b);
  const median=times.length ? (times[Math.floor((times.length-1)/2)]+times[Math.floor(times.length/2)])/2 : 0;
  return {total:rows.length,contacted,resolved,rescued,rescueRate:resolved?Math.round(rescued/resolved*100):0,medianMinutes:Math.round(median),
    handoff:rows.filter(s=>s.status==='handoff').length,open:rows.filter(s=>['new','contacted','handoff'].includes(s.status)).length};
}
export function priorityFor(s,now=Date.now()) {
  if(s.pending)return 'TMS update pending';
  if(s.status==='handoff')return 'Waiting for operations';
  const age=(now-Date.parse(s.createdAt))/60000;
  if(s.status==='new'&&age>=30)return 'Contact window exceeded';
  if(s.status==='contacted'&&age>=120)return 'Resolution overdue';
  return null;
}
export function publicShipment(s) {
  const {lastWrite,pending,customer,address,...rest}=s;
  return {...rest,priority:priorityFor(s),pending:Boolean(pending),customer:{name:customer?.name||'Customer',preferred_language:customer?.preferred_language},address:{city:address?.city,pincode:address?.pincode}};
}

// Fixed synthetic cases for the public walkthrough. They use the same agent and
// local TMS adapter as the interactive demo.
export async function runScenario(kind,tms) {
  const cases={
    reschedule:{reason:'CUSTOMER_NOT_REACHABLE',text:()=> {
      const date=[1,2,3,0].map(n=>istDate(n)).find(d=>validDate(d));
      return date+' evening works for me';
    }},
    address:{reason:'ADDRESS_ISSUE',text:()=> 'Flat 3, Oak Apartments, near Station, city: Bengaluru, pincode 560001'},
    prepaid:{reason:'COD_NOT_READY',text:()=> 'ஆன்லைனில் செலுத்தலாமா?'},
    optout:{reason:'CUSTOMER_NOT_REACHABLE',text:()=> 'STOP'}
  };
  const scenario=cases[kind];if(!scenario)throw new Error('Unknown demo scenario');
  const s=fromEvent({awb:'DEMO-'+randomUUID().slice(0,8).toUpperCase(),ndr_id:'DEMO-'+randomUUID(),
    brand:'Pilot brand',reason_code:scenario.reason,customer:{name:'Demo customer',preferred_language:kind==='prepaid'?'ta':'en'},
    address:{city:'Bengaluru',pincode:'560001'},payment_mode:'COD',cod_amount:899,attempted_at:stamp()},'demo');
  contact(s);await customerTurn(s,scenario.text(),tms);return s;
}
