// The model sees only tokens from a fixed vocabulary. Customer names, numbers and
// free-form addresses never enter the prompt. TMS actions remain deterministic.
const vocabulary=new Set(('delivery deliver delivered parcel order shipment slot day date today tomorrow morning afternoon evening later reschedule again attempt address wrong correct landmark pincode city house flat near payment cash online prepaid cod cancel return refuse ordered want yes no not help thanks refund discount free stop contact call missed available home '+
 'delivery nahi nahin chahiye kal parso aaj subah shaam sham ghar pata galat sahi dobara wapas paise online bhejo kar sakta haan hai mat chhod dopehar '+
 'डिलीवरी संपर्क दोबारा आज कल परसों सुबह दोपहर शाम पता गलत सही मकान भुगतान नकद ऑनलाइन रद्द वापस नहीं चाहिए हाँ जी छूट रिफंड '+
 'டெலிவரி இன்று நாளை காலை மாலை பிற்பகல் முகவரி பணம் ஆன்லைன் வேண்டாம் சரி ஆம் தள்ளுபடி').split(/\s+/));
export function maskedSignals(text) {
  return [...new Set((String(text).toLowerCase().match(/[\p{L}\p{M}]+/gu)||[]).filter(w=>vocabulary.has(w)))].slice(0,60);
}
export async function modelGuidance(text,reason) {
  if(!process.env.OPENAI_API_KEY) return null;
  const tokens=maskedSignals(text);
  if(!tokens.length) return 'redirect';
  try {
    const r=await fetch('https://api.openai.com/v1/chat/completions',{
      method:'POST',headers:{authorization:'Bearer '+process.env.OPENAI_API_KEY,'content-type':'application/json'},
      signal:AbortSignal.timeout(6000),
      body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',temperature:0,
        response_format:{type:'json_schema',json_schema:{name:'delivery_guidance',strict:true,schema:{type:'object',properties:{next:{type:'string',enum:['ask_slot','ask_address','ask_prepaid','close','no_promise','redirect']}},required:['next'],additionalProperties:false}}},
        messages:[{role:'system',content:'Choose a safe next question for a delivery support chat. Input contains only recognized vocabulary tokens. Never authorize a transaction.'},
          {role:'user',content:JSON.stringify({reason,tokens})}]})
    });
    if(!r.ok)return null;
    const out=await r.json();return JSON.parse(out.choices[0].message.content).next||null;
  } catch {return null;}
}
