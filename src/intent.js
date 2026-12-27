import {readFileSync} from 'node:fs';
import {maskedSignals} from './llm.js';

const extra=new Set(('idiot idiots stupid useless bekaar bekaar cancel refused refuse never ordered wrong return discount refund stop unsubscribe sorry please tomorrow today evening morning afternoon next slot reschedule cash online prepaid address landmark pincode pin house flat near correct delivery order payment pay switch no yes want not '+
 'galat ghar pata paas parso kal aaj subah shaam sham dobara wapas chahiye nahi nahin bekaar dimaag khao mat paise sahi bhejna band karo '+
 'बेकार परेशान करो गलत पता घर पास सुबह शाम परसों आज कल चाहिए नहीं वापस रद्द ऑनलाइन नकद छूट बंद '+
 'ரத்து செய்யவில்லை வேண்டாம் முகவரி அருகில் பின்கோடு மாலை காலை இன்று நாளை ஆன்லைனில் பணம் தள்ளுபடி பயனற்றவர்கள்').split(/\s+/));
export function features(text,reason) {
  const all=String(text||'').toLowerCase().match(/[\p{L}\p{M}]+/gu)||[];
  const safe=new Set([...maskedSignals(text),...all.filter(w=>extra.has(w))]);
  const tokens=[...safe].slice(0,45);
  if(!tokens.length)return [];
  return [...new Set([...tokens.map(w=>'w:'+w),...tokens.slice(0,-1).map((w,i)=>'b:'+w+'_'+tokens[i+1]),...(reason?['reason:'+reason]:[])])];
}
export function train(rows) {
  const classes={},vocab=new Set();
  for(const row of rows) {
    const f=features(row.text,row.reason);if(!f.length)continue;
    const c=classes[row.label] ||= {documents:0,total:0,counts:{}};
    c.documents++;
    for(const t of f){vocab.add(t);c.counts[t]=(c.counts[t]||0)+1;c.total++}
  }
  return {version:1,documents:Object.values(classes).reduce((n,c)=>n+c.documents,0),vocabulary:[...vocab].sort(),classes};
}
export function predictWith(model,text,reason) {
  const f=features(text,reason).filter(t=>model.vocabulary.includes(t));
  if(!f.length)return null;
  const classes=Object.entries(model.classes), size=model.vocabulary.length, alpha=.7;
  const scores=classes.map(([label,c])=>({label,log:Math.log((c.documents+1)/(model.documents+classes.length))+
    f.reduce((n,t)=>n+Math.log(((c.counts[t]||0)+alpha)/(c.total+alpha*size)),0)})).sort((a,b)=>b.log-a.log);
  const max=scores[0].log,den=scores.reduce((n,s)=>n+Math.exp(s.log-max),0);
  const score=1/den,runner=scores[1]?Math.exp(scores[1].log-max)/den:0;
  return {label:scores[0].label,score:Number(score.toFixed(3)),margin:Number((score-runner).toFixed(3)),
    review:score<.75||score-runner<.25,model:'Multinomial Naive Bayes'};
}
let cached;
export function predict(text,reason) {
  try {
    cached ||= JSON.parse(readFileSync(new URL('../models/intent-nb.json',import.meta.url),'utf8'));
    return predictWith(cached,text,reason);
  } catch {return null;}
}
export function modelReport() {
  try{return JSON.parse(readFileSync(new URL('../models/intent-report.json',import.meta.url),'utf8'))}catch{return null}
}
