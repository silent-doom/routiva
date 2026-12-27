import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {features,train,predictWith} from '../src/intent.js';
const path=process.argv[2];
if(!path){console.error('Usage: node scripts/train-intent.js /path/to/pilot.zip');process.exit(1)}
const raw=path.endsWith('.zip')?execFileSync('unzip',['-p',path,'sample_conversations.jsonl'],{maxBuffer:10485760}).toString():readFileSync(path,'utf8');
const source=raw.trim().split(/\r?\n/).map(JSON.parse);
const rows=source.filter(r=>r.customer_turns.length).map(r=>({text:r.customer_turns[0],reason:r.reason_code,label:r.gold.action}));
// Identical masked inputs stay in the same fold to reduce duplicate leakage.
const fold=r=>createHash('sha256').update(JSON.stringify([r.reason,features(r.text,r.reason)])).digest().readUInt32BE(0)%5;
let total=0,correct=0,accepted=0,acceptedCorrect=0;const perClass={};
for(let i=0;i<5;i++){
 const model=train(rows.filter(r=>fold(r)!==i));
 for(const r of rows.filter(r=>fold(r)===i)){
  const p=predictWith(model,r.text,r.reason),ok=p?.label===r.label;
  total++;correct+=Number(ok);if(p&&!p.review){accepted++;acceptedCorrect+=Number(ok)}
  const c=perClass[r.label] ||= {total:0,correct:0};c.total++;c.correct+=Number(ok);
 }
}
const report={model:'Multinomial Naive Bayes',trainingConversations:rows.length,sourceConversations:source.length,
 evaluation:'5-fold grouped cross-validation on first customer turns',evaluated:total,correct,
 accuracy:Math.round(100*correct/total),accepted,acceptedCorrect,acceptedAccuracy:accepted?Math.round(100*acceptedCorrect/accepted):null,
 perClass,limitations:['Pilot examples informed the surrounding rules.','Folds group identical masked inputs, but related templates may still overlap.','Scores are uncalibrated and do not authorize TMS actions.','Empty conversations are handled by the reminder workflow and excluded.']};
mkdirSync('models',{recursive:true});
writeFileSync('models/intent-nb.json',JSON.stringify(train(rows))+'\n');
writeFileSync('models/intent-report.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
