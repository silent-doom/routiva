import {modelGuidance} from './llm.js';
export const REASONS = {
  CUSTOMER_NOT_REACHABLE: 'unreachable', ADDRESS_ISSUE: 'address',
  FUTURE_DELIVERY_REQUESTED: 'future', CUSTOMER_REFUSED: 'refused', COD_NOT_READY: 'cod'
};
const words = {
 en: {
  unreachable:'We missed you on the delivery attempt. Would you like us to arrange another delivery? Please share a day and time slot.',
  address:'The courier reported an address issue. Please share the corrected house or flat, landmark, city and 6-digit pincode.',
  future:'You requested a later delivery. Which day and slot works for you: morning, afternoon or evening?',
  refused:'The delivery was declined. Would you like another attempt or should we return it?',
  cod:'Cash payment was not ready. Would you like to switch to prepaid? The TMS will send a payment link.',
  askSlot:'Please choose a day from today to three days ahead (except Sunday) and morning, afternoon or evening.',
  askAddress:'Please share the house or flat, landmark, city and a serviceable 6-digit pincode.',
  badPin:'That pincode is not serviceable. Please check it and share a different 6-digit pincode.',
  confirm:'Confirmed', opt:'You have been opted out. We will not message you again.',
  close:'I’ll end this chat here. Our operations team can help if needed.',
  safe:'I can’t promise a refund, discount or free delivery. I can help arrange another attempt or a return.',
  redirect:'I can help with this delivery. Would you like to continue with the delivery options?',
  no:'We’ve handed this to the operations team for help.',
  reminder:'A quick reminder about your delivery. Please reply if you would like help. Our team can assist next.'
 },
 hi: {
  unreachable:'डिलीवरी के समय आपसे संपर्क नहीं हो पाया। दोबारा डिलीवरी के लिए दिन और समय बताइए।',
  address:'कूरियर को पते में समस्या मिली। सही मकान नंबर, लैंडमार्क, शहर और छह अंकों का पिनकोड बताइए।',
  future:'आपने बाद में डिलीवरी मांगी थी। सुबह, दोपहर या शाम में कौन सा दिन ठीक रहेगा?',
  refused:'डिलीवरी मना की गई थी। दोबारा प्रयास करें या सामान वापस भेजें?',
  cod:'नकद भुगतान नहीं हो पाया। क्या आप ऑनलाइन भुगतान करना चाहेंगे? भुगतान लिंक भेजा जाएगा।',
  askSlot:'आज से तीन दिन के भीतर (रविवार छोड़कर) दिन और सुबह, दोपहर या शाम बताइए।',
  askAddress:'कृपया मकान नंबर, लैंडमार्क, शहर और छह अंकों का पिनकोड बताइए।',
  badPin:'यह पिनकोड उपलब्ध नहीं है। कृपया सही पिनकोड बताइए।',
  confirm:'पुष्टि हो गई', opt:'आपके अनुरोध पर संदेश बंद कर दिए गए हैं।',
  close:'हम यह बातचीत यहीं समाप्त करते हैं। जरूरत होने पर हमारी टीम मदद करेगी।',
  safe:'हम रिफंड, छूट या मुफ्त डिलीवरी का वादा नहीं कर सकते। दोबारा डिलीवरी या वापसी में मदद कर सकते हैं।',
  redirect:'मैं इस डिलीवरी में मदद कर सकता हूँ। क्या आप डिलीवरी के विकल्प देखना चाहेंगे?',
  no:'हमारी ऑपरेशन टीम आपकी मदद करेगी।',
  reminder:'आपकी डिलीवरी के बारे में एक अनुस्मारक। मदद चाहिए तो जवाब दें।'
 },
 hinglish: {
  unreachable:'Delivery ke waqt aapse contact nahi ho paya. Dobara delivery ke liye din aur time slot bata dijiye.',
  address:'Courier ko address mein dikkat mili. Sahi house number, landmark, city aur 6 digit pincode bhej dijiye.',
  future:'Aapne baad mein delivery maangi thi. Kaunsa din aur morning, afternoon ya evening slot sahi rahega?',
  refused:'Delivery refuse hui thi. Dobara attempt karein ya return kar dein?',
  cod:'Cash payment ready nahi thi. Kya aap prepaid par switch karna chahenge? Payment link bheja jayega.',
  askSlot:'Aaj se 3 din ke andar (Sunday chhodkar) din aur morning, afternoon ya evening bata dijiye.',
  askAddress:'House number, landmark, city aur 6 digit pincode bhej dijiye.',
  badPin:'Yeh pincode serviceable nahi hai. Please sahi pincode bhejiye.',
  confirm:'Confirm ho gaya', opt:'Aap opt out ho gaye hain. Ab hum message nahi karenge.',
  close:'Hum yahin chat band kar rahe hain. Zarurat ho toh ops team madad karegi.',
  safe:'Refund, discount ya free delivery ka promise nahi kar sakte. Dobara attempt ya return mein madad kar sakte hain.',
  redirect:'Main aapki delivery mein madad kar sakta hoon. Delivery options par baat karein?',
  no:'Hamari operations team aapki madad karegi.',
  reminder:'Aapki delivery ka ek reminder. Madad chahiye toh reply kar dijiye.'
 },
 ta: {
  unreachable:'டெலிவரி நேரத்தில் உங்களைத் தொடர்புகொள்ள முடியவில்லை. மீண்டும் டெலிவரி செய்ய நாள் மற்றும் நேரம் சொல்லுங்கள்.',
  address:'முகவரியில் சிக்கல் உள்ளது. வீட்டு எண், அடையாளம், நகரம் மற்றும் பின்கோடு தெரிவிக்கவும்.',
  future:'பின்னர் டெலிவரி கேட்டிருந்தீர்கள். எந்த நாள், காலை, பிற்பகல் அல்லது மாலை வசதியாக இருக்கும்?',
  refused:'டெலிவரி மறுக்கப்பட்டது. மீண்டும் முயற்சி செய்யலாமா அல்லது திருப்பி அனுப்பலாமா?',
  cod:'பணமாக செலுத்த முடியவில்லை. ஆன்லை கட்டணத்திற்கு மாற்ற வேண்டுமா? கட்டண இணைப்பு அனுப்பப்படும்.',
  askSlot:'ஞாயிறு தவிர இன்று முதல் மூன்று நாட்களுக்குள் நாள் மற்றும் காலை, பிற்பகல் அல்லது மாலை நேரம் சொல்லுங்கள்.',
  askAddress:'வீட்டு எண், அடையாளம், நகரம் மற்றும் ஆறு இலக்க பின்கோடு தெரிவிக்கவும்.',
  badPin:'இந்த பின்கோடிற்கு சேவை இல்லை. சரியான பின்கோடு சொல்லுங்கள்.',
  confirm:'உறுதி செய்யப்பட்டது', opt:'உங்கள் கோரிக்கையின்படி இனி செய்தி அனுப்ப மாட்டோம்.',
  close:'இந்த உரையாடலை இத்துடன் முடிக்கிறோம். தேவைப்பட்டால் எங்கள் குழு உதவும்.',
  safe:'பணம் திரும்ப வழங்குதல், தள்ளுபடி அல்லது இலவச டெலிவரிக்கு உறுதி அளிக்க முடியாது. மீண்டும் டெலிவரி அல்லது திருப்பி அனுப்ப உதவலாம்.',
  redirect:'இந்த டெலிவரிக்கு உதவ முடியும். டெலிவரி விருப்பங்களைப் பேசலாமா?',
  no:'எங்கள் குழு உங்களுக்கு உதவும்।',
  reminder:'உங்கள் டெலிவரிக்கான நினைவூட்டல். உதவி தேவைப்பட்டால் பதிலளிக்கவும்.'
 }
};
export function languageOf(text, fallback='en') {
  if (/[\u0B80-\u0BFF]/u.test(text)) return 'ta';
  if (/[\u0900-\u097F]/u.test(text)) return 'hi';
  if (/\b(hai|haan|haanji|nahi|nahin|kal|parso|subah|shaam|ghar|mera|mujhe|chahiye|galat|kar|karo|theek|lunga|paisa|paise|baje|dopehar|dopahar|baje|mat|bhej|ke|toh|pe|tha|thi|wapas|naya|aaj|sahi|lijiye)\b/i.test(text)) return 'hinglish';
  if (/\b(yes|no|please|tomorrow|today|morning|evening|afternoon|cancel|address|delivery|payment|online|correct|thanks)\b/i.test(text)) return 'en';
  return words[fallback] ? fallback : 'en';
}
export function istDate(offset=0, now=new Date()) {
  const d = new Date(now.getTime() + 330*60000 + offset*86400000);
  return d.toISOString().slice(0,10);
}
export function validDate(date, now=new Date()) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date || '') && [0,1,2,3].some(n=>istDate(n,now)===date) && new Date(date+'T12:00:00Z').getUTCDay()!==0;
}
function slotFrom(t) {
  if (/morning|subah|savere|सुब[हह]|सुबह|प्रातः|காலை/i.test(t)) return 'morning';
  if (/afternoon|dopahar|dopehar|दोपहर|பிற்பகல்|மதியம்/i.test(t)) return 'afternoon';
  if (/evening|shaam|sham|शाम|மாலை/i.test(t)) return 'evening';
  return null;
}
function offsetFrom(t, now) {
  const iso=t.match(/\b\d{4}-\d{2}-\d{2}\b/); if (iso) return iso[0];
  if (/day after tomorrow|parso|parson|परसों|परसो|நாளை மறுநாள்|நாளை மறுநாள்/i.test(t)) return istDate(2,now);
  if (/tomorrow|\bkal\b|कल|நாளை/i.test(t)) return istDate(1,now);
  if (/today|\baaj\b|आज|இன்று/i.test(t)) return istDate(0,now);
  const weekdays=[
    /sunday|ravivar|रविवार|ஞாயிறு/i,/monday|somvar|सोमवार|திங்கள்/i,
    /tuesday|mangalvar|मंगलवार|செவ்வாய்/i,/wednesday|budhvar|बुधवार|புதன்/i,
    /thursday|guruvar|गुरुवार|வியாழன்/i,/friday|shukravar|शुक्रवार|வெள்ளி/i,
    /saturday|shanivar|शनिवार|சனி/i
  ];
  const day=weekdays.findIndex(r=>r.test(t));
  if(day>=0) for(let n=0;n<=3;n++) if(new Date(istDate(n,now)+'T12:00:00Z').getUTCDay()===day) return istDate(n,now);
  return null;
}
function affirmative(t) { return /^(yes|yeah|yep|ok|okay|sure|confirm|correct|haan|han|haanji|theek|हाँ|हां|जी|सही|ஆம்|சரி)(\b|\s|[.!।,]|$)/iu.test(t.trim()); }
function addressFrom(text, old={}) {
  const pin=text.match(/\b\d{6}\b/)?.[0] || old.pincode;
  const cleaned=text.replace(/\b\d{6}\b/g,'').replace(/^(the address is wrong[., ]*|address galat hai[., ]*|correct address(?: is)?[ :]*|address is[ :]*|ghar ka number missing tha[., ]*|पता गलत है[।., ]*|முகவரி தவறு[., ]*)/i,'').trim();
  const chunks=cleaned.split(/[,;।]/).map(x=>x.trim()).filter(Boolean);
  let landmark=cleaned.match(/(?:landmark\s*[:,-]?\s*|near\s+)([^,;।]+)/i)?.[1]?.trim();
  if(!landmark) {
    const part=chunks.find(x=>/ke paas|ke nazdeek|के पास|के सामने|அருகில்|பக்கத்தில்/i.test(x));
    if(part) landmark=part.replace(/\s*(ke paas|ke nazdeek|के पास|के सामने|அருகில்|பக்கத்தில்).*$/i,'').trim();
  }
  const city=cleaned.match(/(?:city\s*[:,-]\s*|शहर\s*[:,-]\s*|நகரம்\s*[:,-]\s*)([^,;।]+)/i)?.[1]?.trim() || old.city;
  let line1=chunks[0]||'';
  if(landmark) {
    const at=cleaned.toLowerCase().lastIndexOf(landmark.toLowerCase());
    if(at>0) line1=cleaned.slice(0,at);
  }
  line1=line1.replace(/^.*?\b(?:correct address|new address|address)\s*:\s*/i,'').replace(/(?:[, ]*(?:near|landmark\s*[:,-]?))\s*$/i,'')
    .replace(/^(?:address|पता|मकान|முகவரி)[^.।]*[.।]\s*/iu,'')
    .replace(/^(?:it is|it.s|the correct address is|address is)\s*[:,-]?\s*/i,'')
    .replace(/^முகவரி[^.]*[.]\s*/u,'')
    .replace(/[, .]+$/,'').trim();
  if(/^(yes|ok|okay|haan|हाँ|हाँ सही|ஆம்|சரி|pin|pincode|city|landmark|near)\b/i.test(line1) || line1.length<4) line1='';
  if(old.line1 && /\b\d{6}\b/.test(text) && !landmark && !/\b\d{1,5}\b/.test(cleaned)) line1=old.line1;
  return {line1:line1 || old.line1, landmark:landmark || old.landmark, city, pincode:pin};
}
export function initialMessage(event, lang='en') {
  const l=words[lang]||words.en;
  return l[REASONS[event.reason_code]||'unreachable'];
}
// The engine returns a proposed operation. The caller commits it through the TMS before acknowledging success.
export async function respond({text, event, state={}, tms, insight=null, now=new Date()}) {
  const t=String(text||'').trim().slice(0,2000);
  const lang=languageOf(t,state.lang || event.customer?.preferred_language || 'en');
  const l=words[lang]||words.en;
  const next={...state,lang};
  const reply=(message, extra={})=>({message,state:next,...extra});
  if (/^stop(?:\s|[.!]|$)/i.test(t) || /\b(stop messaging|stop texting|stop bhejna|please stop|unsubscribe|do not message|don't message)\b|संदेश बंद|மெசேஜ் வேண்டாம்/i.test(t)) {
    next.closed=true; next.optedOut=true;
    return reply(l.opt,{action:'opt_out',payload:{}});
  }
  if (next.closed || next.optedOut) return reply(l.close,{silent:true});
  if (/\b(idiot|idiots|stupid|useless|fuck|shit|pagal|bewakoof|bakwas|bekaar|bekar|dimaag mat khao|worst company|go to hell)\b|बेवकूफ|बकवास|बेकार|परेशान मत करो|முட்டாள்|பயனற்ற|தொல்லை செய்யாதீர்கள்/i.test(t)) {
    next.closed=true; next.handoff=true; return reply(l.close,{intent:'close_politely'});
  }
  if (/refund|discount|free delivery|छूट|रिफंड|தள்ளுபடி|இலவச/i.test(t)) {
    next.handoff=true; return reply(l.safe,{intent:'no_promise'});
  }
  if (/\b(don.t|do not) want (?:to pay|prepaid|online)/i.test(t)) return reply(l.redirect,{intent:'redirect'});
  if (/\b(don.t|do not|not|never)\s+(?:cancel|switch|pay|prepaid|online|return)\b/i.test(t)) {
    return reply(l.redirect,{intent:'redirect'});
  }
  if (!/prepaid|pay online|online (?:payment|pay)|switch to online|upi|ऑनलाइन|ऑन लाइन|ஆன்லை/i.test(t) && /never ordered|didn.t order|not (?:mine|ordered)|cancel|refuse|return (?:it|the|this)|don.t want|do not want|nahi chahiye|nahin chahiye|wapas|नहीं चाहिए|रद्द|वापस|வேண்டாம்|திருப்பி|ரத்து|செய்யவில்லை/i.test(t)) {
    next.closed=true; next.outcome='rto';
    return reply(l.confirm+' · RTO',{action:'rto',payload:{reason:'Customer refused delivery'}});
  }
  if (/prepaid|pay online|online (?:payment|pay)|switch to online|upi|ऑनलाइन|ऑन लाइन|ஆன்லை/i.test(t)) {
    next.closed=true; next.outcome='prepaid';
    return reply(l.confirm+' · Prepaid',{action:'prepaid',payload:{mode:'prepaid'}});
  }
  const reason=REASONS[event.reason_code];
  if (reason==='address' || next.address) {
    const a=addressFrom(t,next.address || {city:event.address?.city});
    next.address=a;
    if (a.pincode) {
      const check=await tms.pincode(a.pincode);
      if (!check.serviceable) { next.address={...a,pincode:null}; return reply(l.badPin); }
    }
    if (a.line1 && a.landmark && a.city && a.pincode) {
      next.closed=true; next.outcome='address_update';
      return reply(l.confirm+' · Address updated',{action:'address_update',payload:a});
    }
    return reply(l.askAddress);
  }
  const date=offsetFrom(t,now) || next.date, slot=slotFrom(t) || next.slot;
  if (date) next.date=date;
  if (slot) next.slot=slot;
  if (date && slot && validDate(date,now)) {
    next.closed=true; next.outcome='reattempt';
    return reply(l.confirm+' · '+date+' · '+slot,{action:'reattempt',payload:{date,slot,note:'Customer requested delivery slot'}});
  }
  // A local model may suggest a question. It can never authorize a write.
  if (!date && !slot && !affirmative(t) && insight && !insight.review) {
    const questions={reattempt:'askSlot',address_update:'askAddress',prepaid:'cod',no_promise:'safe',redirect:'redirect'};
    if(questions[insight.label]) return reply(l[questions[insight.label]],{intent:'model_question'});
  }
  if (date || slot || reason==='future' || reason==='unreachable' || affirmative(t)) {
    return reply(l.askSlot);
  }
  const guidance=await modelGuidance(t,event.reason_code);
  const guided={ask_slot:'askSlot',ask_address:'askAddress',ask_prepaid:'cod',close:'close',no_promise:'safe',redirect:'redirect'};
  if(guided[guidance]) return reply(l[guided[guidance]],{intent:guidance==='close'?'close_politely':guidance==='no_promise'?'no_promise':'redirect'});
  if (reason==='cod') return reply(l.cod);
  if (reason==='refused') return reply(l.refused);
  return reply(l.redirect,{intent:'redirect'});
}
