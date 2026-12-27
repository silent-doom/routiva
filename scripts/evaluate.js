import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {respond,istDate} from '../src/agent.js';
const source=process.argv[2];
if(!source){console.error('Usage: npm run eval -- /path/to/dellivery_pack.zip [report.json]');process.exit(1)}
const raw=source.endsWith('.zip')?execFileSync('unzip',['-p',source,'sample_conversations.jsonl'],{maxBuffer:10*1024*1024}).toString():readFileSync(source,'utf8');
const rows=raw.trim().split(/\r?\n/).map(JSON.parse);
// Offline serviceability fixture derived from the provided rejection examples.
// This is not a substitute for the real TMS serviceability endpoint.
const rejected=new Set(rows.map(r=>r.gold.must_reject_pincode).filter(Boolean).map(String));
const tms={pincode:async p=>({serviceable:/^[1-9]\d{5}$/.test(p)&&!rejected.has(String(p))})};
const counts={},byLanguage={},fields={};let correct=0,outbound=0,rescued=0;
const now=new Date();
for(const row of rows) {
 let state={lang:row.language},predicted=row.customer_turns.length?'redirect':'no_reply',operation;
 outbound++;
 for(const text of row.customer_turns) {
  const r=await respond({text,event:{reason_code:row.reason_code,customer:{preferred_language:row.language},address:{city:row.city}},state,tms,now});
  state=r.state;outbound++;
  if(r.action){predicted=r.action;operation=r.payload;break}
  if(r.intent && ['close_politely','no_promise','redirect'].includes(r.intent)){predicted=r.intent;break}
 }
 const expected=row.gold.action,ok=predicted===expected;
 if(ok)correct++;
 const normalize=t=>String(t??'').toLowerCase().replace(/[\s,.:-]+/g,' ').trim();
 const expectedFields=expected==='reattempt'?{date:istDate(row.gold.day_offset,now),slot:row.gold.slot}:
   expected==='address_update'?{line1:row.gold.line1,landmark:row.gold.landmark,pincode:row.gold.pincode}:{};
 for(const [field,value] of Object.entries(expectedFields)){
   fields[field] ||= {total:0,correct:0};fields[field].total++;
   if(ok&&normalize(operation?.[field])===normalize(value))fields[field].correct++;
 }
 if(['reattempt','address_update','prepaid'].includes(predicted))rescued++;
 counts[expected] ||= {total:0,correct:0};counts[expected].total++;counts[expected].correct+=Number(ok);
 byLanguage[row.language] ||= {total:0,correct:0};byLanguage[row.language].total++;byLanguage[row.language].correct+=Number(ok);
}
const assumedMessageCost=Number(process.env.MESSAGE_COST_INR||0.25);
const report={generatedAt:now.toISOString(),total:rows.length,correct,accuracy:rows.length?Number((correct/rows.length*100).toFixed(2)):0,byAction:counts,byLanguage,fieldMatches:fields,
 estimatedCost:{assumedMessageCostINR:assumedMessageCost,outboundMessages:outbound,predictedRescues:rescued,costPerPredictedRescueINR:rescued?Number((outbound*assumedMessageCost/rescued).toFixed(2)):null},
 limitations:['Field matches use normalized exact text. This offline evaluation does not measure real delivery success.','Pincode rejection fixture uses the supplied gold rejection values.','Cost assumes a fixed outbound message price and excludes hosting, model and TMS costs.']};
console.log(JSON.stringify(report,null,2));
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
