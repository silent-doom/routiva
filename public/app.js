const icons={
 logo:'<path d="M3 6h12l8 6-8 6H3l6-6z" fill="currentColor" stroke="none"/><path d="M1 9h8l-3 3 3 3H1" fill="currentColor" stroke="none"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 chat:'<path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1.5-5A8 8 0 1 1 21 11z"/>',
 chart:'<path d="M4 20h16M7 16v-5m5 5V5m5 11V8"/>',
 book:'<path d="M5 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2zm0 14h14M8 7h8m-8 4h6"/>',
 box:'<path d="m12 3 9 5-9 5-9-5 9-5zm-9 5v9l9 5 9-5V8m-9 5v9"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 refresh:'<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>',
 chevron:'<path d="m9 6 6 6-6 6"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 send:'<path d="m3 3 19 9-19 9 4-9-4-9zm4 9h15"/>',
 shield:'<path d="m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-4z"/><path d="m8 12 3 3 5-6"/>'
};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||'')+'</svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reasons={CUSTOMER_NOT_REACHABLE:'Unreachable',ADDRESS_ISSUE:'Address issue',FUTURE_DELIVERY_REQUESTED:'Later delivery',CUSTOMER_REFUSED:'Refused',COD_NOT_READY:'COD not ready'};
const statuses={new:'New',contacted:'Contacted',resolved:'Resolved',handoff:'Handoff',returned:'Returned',opted_out:'Opted out',closed:'Closed'};
const intentLabels={reattempt:'Re-attempt',address_update:'Address update',prepaid:'Prepaid',rto:'Return',opt_out:'Opt-out',close_politely:'Polite closure',no_promise:'No promise',redirect:'Redirect'};
const lang={en:'English',hi:'Hindi',hinglish:'Hinglish',ta:'Tamil'};
const nav=[['desk','Operations desk','grid'],['conversations','Conversations','chat'],['evaluation','Evaluation','chart'],['runbook','Runbook','book']];
let data={shipments:[],metrics:{},mode:'demo'}, view='desk', filter='all', search='', selected=null, tab='conversation', composeRole='customer', evaluation=null, busy=false, limit=50;
const app=document.querySelector('#app');
const workspace=location.pathname==='/demo'?'demo':'ops';
let brand={name:'Routiva',label:'Delivery recovery'};
const fmtTime=t=>{try{return new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date(t))}catch{return ''}};
const fmtDate=t=>{try{return new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date(t))}catch{return ''}};
const badge=s=>'<span class="badge '+esc(s)+'">'+esc(statuses[s]||s)+'</span>';
function toast(t){const el=document.querySelector('#toast');el.textContent=t;el.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',3500)}
async function api(path,body){const r=await fetch(path+(path.includes('?')?'&':'?')+'workspace='+workspace,body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw new Error(j.error||'Request failed');return j}
async function load(){[brand,data]=await Promise.all([api('/api/brand'),api('/api/overview')]);if(!data.shipments.some(s=>s.awb===selected)) selected=(data.shipments.find(s=>s.status==='contacted')||data.shipments[0])?.awb;render()}
function shell(){
 const isDemo=workspace==='demo';
 return '<div class="layout"><header class="product-header"><div class="header-inner"><a class="product-brand" href="/" aria-label="'+esc(brand.name)+' home"><img src="/brand.svg" alt=""><span class="brand-lockup"><strong>'+esc(brand.name)+'</strong><span>'+esc(brand.label)+'</span></span></a><nav class="product-nav" aria-label="Main navigation"><a href="/">Product</a><a href="/operations" class="'+(!isDemo?'current':'')+'">Operations</a><a href="/demo" class="'+(isDemo?'current':'')+'">Pilot demo</a></nav><div class="account header-cta"><span>'+(isDemo?'Demo workspace':'Operations team')+'</span><div class="avatar">'+(isDemo?'PD':'OP')+'</div></div></div></header><div class="workspace-nav"><nav class="workspace-nav-inner" aria-label="Workspace navigation">'+(data.mode==='disconnected'?'<span class="setup-nav">Workspace setup</span>':nav.map(([id,label,i])=>'<button data-view="'+id+'" class="'+(id===view?'active':'')+'">'+icon(i)+'<span>'+label+'</span></button>').join(''))+'</nav></div><main><div class="content" id="content"></div></main></div>';
}
function hero(title,sub,action=''){return '<div class="hero"><div><div class="eyebrow">Last-mile operations</div><h1>'+title+'</h1><p class="subtitle">'+sub+'</p></div><div class="hero-actions"><span class="mode"><i class="dot"></i>'+ (data.mode==='live'?'TMS connected':data.mode==='demo'?'Demo data':'Not connected')+'</span>'+action+'</div></div>'}
function kpis(){
 const m=data.metrics;
 return '<div class="kpis">'+[
 ['NDR shipments',m.total,'In this workspace','box'],
 ['Contacted',m.contacted,'Conversations started','chat'],
 ['Rescue rate',m.rescueRate+'%',m.resolved+' completed cases','target'],
 ['Median resolution',m.medianMinutes+' min','Among completed cases','clock']
 ].map(([label,value,n,i])=>'<div class="kpi"><div class="kpi-top">'+label+'<div class="iconbox">'+icon(i)+'</div></div><div class="kpi-value">'+esc(value)+'</div><div class="kpi-note">'+n+'</div></div>').join('')+'</div>';
}
function filtered(){
 return data.shipments.filter(s=>(view!=='conversations'||s.messages.length>0) && (filter==='all'||(filter==='open'?['new','contacted','handoff'].includes(s.status):filter==='attention'?Boolean(s.priority):s.status===filter)) && [s.awb,s.brand,reasons[s.reason_code],s.customer?.name].join(' ').toLowerCase().includes(search.toLowerCase()));
}
function rows(){
 const list=filtered();
 return list.length?list.slice(0,limit).map(s=>'<button class="row '+(selected===s.awb?'selected':'')+'" data-select="'+esc(s.awb)+'"><div><div class="awb">'+esc(s.awb)+'</div><div class="small">'+esc(s.brand)+'</div></div><div class="reason">'+esc(reasons[s.reason_code]||s.reason_code)+'</div><div>'+badge(s.status)+'</div></button>').join(''):'<div class="empty">No shipments match these filters.</div>';
}
function listPanel(){return '<section class="panel"><div class="panelhead"><h2>Shipment queue</h2><span class="count" id="queue-count">'+filtered().length+'</span></div><div class="filters"><label class="search">'+icon('search')+'<input id="search" placeholder="Search AWB, brand or customer" value="'+esc(search)+'" aria-label="Search shipments"></label><div class="pills">'+[['all','All'],['open','Open'],['attention','Needs attention'],['contacted','Contacted'],['resolved','Resolved'],['handoff','Handoff']].map(([v,l])=>'<button class="pill '+(filter===v?'active':'')+'" data-filter="'+v+'">'+l+'</button>').join('')+'</div></div><div class="tablehead"><span>Shipment</span><span>Reason</span><span>Status</span></div><div class="rows" id="rows">'+rows()+'</div><div class="panelfoot"><span id="queue-foot">Showing '+Math.min(limit,filtered().length)+' of '+filtered().length+' shipments</span>'+(filtered().length>limit?'<button class="pill" data-action="more">Show more</button>':'<span>IST</span>')+'</div></section>'}
function details(){
 const s=data.shipments.find(x=>x.awb===selected);
 if(!s)return '<section class="panel"><div class="empty">Select a shipment to view its activity.</div></section>';
 const messages=s.messages||[];
 const body=tab==='timeline'?(s.timeline||[]).slice().reverse().map(t=>'<div class="timelineitem"><strong>'+esc(t.detail||t.event)+'</strong><div class="small">'+esc(t.event)+' · '+fmtDate(t.at)+'</div></div>').join(''):
 messages.length?'<div class="chatlabel">Delivery conversation · '+fmtDate(s.createdAt)+'</div>'+messages.map(m=>'<div class="bubblewrap '+esc(m.role)+'"><div class="bubble">'+esc(m.text)+'</div><div class="byline">'+esc(m.role==='agent'?'Rescue agent':m.role==='operator'?'Operations':'Customer')+' · '+fmtTime(m.at)+'</div></div>').join(''):'<div class="empty">No conversation yet. Start contact to open the delivery chat.</div>';
 const finished=['resolved','returned','opted_out','closed'].includes(s.status);
 return '<section class="panel"><div class="detail-head"><div class="detail-kicker">Shipment detail</div><div class="detail-title"><h2>'+esc(s.awb)+'</h2>'+badge(s.status)+'</div><p class="small">'+esc(s.brand)+' · '+esc(s.customer?.name)+'</p></div><div class="facts"><div class="fact"><span>Failure reason</span><strong>'+esc(reasons[s.reason_code]||s.reason_code)+'</strong></div><div class="fact"><span>Language</span><strong>'+esc(lang[s.state?.lang]||lang[s.customer?.preferred_language]||'English')+'</strong></div><div class="fact"><span>Payment</span><strong>'+esc(s.payment_mode)+' · ₹'+esc(s.cod_amount)+'</strong></div><div class="fact"><span>Owner</span><strong>'+(s.owner==='human'?'Operations':'Rescue agent')+'</strong></div></div>'+(s.priority?'<div class="priority-note">Attention · '+esc(s.priority)+'</div>':'')+(s.insight?'<div class="insight"><span>Local ML suggestion</span><strong>'+esc(s.insight.review?'Review suggested':intentLabels[s.insight.label]||s.insight.label)+'</strong><small>Model score '+Math.round(s.insight.score*100)+'% · Advisory only</small></div>':'')+'<div class="tabs"><button data-tab="conversation" class="'+(tab==='conversation'?'active':'')+'">Conversation</button><button data-tab="timeline" class="'+(tab==='timeline'?'active':'')+'">Timeline</button></div><div class="detailbody">'+body+'</div>'+
 (tab==='conversation'&&!finished&&messages.length&&(workspace==='demo'||s.owner==='human')?'<form class="compose" id="compose"><input name="text" aria-label="Message" placeholder="'+(s.owner==='human'?'Reply as operations':'Simulate customer reply')+'" required maxlength="2000"><button class="btn primary" aria-label="Send message">'+icon('send')+'</button></form>':'')+
 '<div class="detail-actions">'+(s.pending?'<button class="btn primary" data-action="retry">Retry pending update</button>':'')+(!messages.length?'<button class="btn primary" data-action="contact">Start contact</button>':'')+(!finished&&s.owner!=='human'?'<button class="btn" data-action="takeover">'+icon('user')+' Take over</button>':'')+(!finished&&s.owner==='human'?'<button class="btn primary" data-action="outcome">Record outcome</button>':'')+'</div></section>';
}
function modelPanel(){
 const m=data.model;if(!m)return '';
 return '<section class="panel widepanel model-panel"><div class="detail-kicker">LOCAL ML MODEL</div><h2>Intent classifier</h2><p>A lightweight Naive Bayes model suggests the next question. TMS writes still require validated rules.</p><div class="evalrow"><span>Grouped cross-validation</span><strong>'+esc(m.accuracy)+'%</strong></div><div class="evalrow"><span>High-score coverage</span><strong>'+esc(m.accepted)+' / '+esc(m.evaluated)+'</strong></div><div class="evalrow"><span>Accuracy on high-score cases</span><strong>'+esc(m.acceptedAccuracy)+'%</strong></div><p class="notice">Pilot-derived first turns only. Related templates may overlap across folds. Scores are uncalibrated.</p></section>';
}
function costPanel(){
 const sent=data.shipments.reduce((n,s)=>n+s.messages.filter(m=>['agent','operator'].includes(m.role)).length,0);
 const rescued=data.metrics.rescued||0;
 return '<section class="panel widepanel"><div class="detail-kicker">COST ESTIMATOR</div><h2>Messaging cost per rescue</h2><p>Estimate outbound messaging cost using an assumed price per message.</p><label class="cost-label">₹ per message <input id="message-cost" type="number" min="0" step="0.01" value="0.25"></label><div class="evalrow"><span>'+sent+' outbound messages · '+rescued+' rescue actions</span><strong id="cost-result">'+(rescued?'₹'+(sent*.25/rescued).toFixed(2):'—')+'</strong></div><p class="notice">Estimate excludes hosting and model costs. Rescue actions do not confirm delivery.</p></section>';
}
function scenarioBar(){
 return '<section class="scenario-bar"><div><div class="detail-kicker">GUIDED DEMO</div><strong>Run a customer scenario</strong></div><div class="scenario-actions">'+
 [['reschedule','Re-attempt'],['address','Address fix'],['prepaid','Tamil · Prepaid'],['optout','STOP opt-out']].map(([id,label])=>'<button class="btn" data-scenario="'+id+'">'+label+'</button>').join('')+'</div></section>';
}
function render(){
 app.innerHTML=shell();
 const c=document.querySelector('#content');
 if(data.mode==='disconnected'){
   c.innerHTML=hero('Delivery operations','Your live workspace for delivery recovery.')+'<section class="panel empty-workspace"><div><div class="overline"><span class="overline-rule"></span> WORKSPACE SETUP</div><h2>Connect your TMS</h2><p>Configure a TMS tenant to bring real delivery exceptions into this workspace. Setup instructions are in the project README. You can explore the complete workflow in the separate pilot demo.</p></div><a class="button-dark" href="/demo">Open pilot demo <span aria-hidden="true">↗</span></a></section>';
   return;
 }
 if(view==='desk'||view==='conversations'){
   c.innerHTML=hero(view==='desk'?(workspace==='demo'?'Pilot workspace':'Delivery operations'):'Conversations',view==='desk'?'Monitor delivery exceptions, conversations and resolution activity.':'Review customer chats and take over cases that need a human.', '<button class="btn" data-action="refresh">'+icon('refresh')+' Refresh</button>')+(view==='desk'?kpis():'')+(workspace==='demo'&&view==='desk'?scenarioBar():'')+'<div class="workspace">'+listPanel()+details()+'</div><p class="notice">'+(data.mode==='demo'?'Demo workspace · Synthetic shipments and simulated customer replies. No live TMS writes.':'Live TMS data · Updates are written to the configured sandbox.')+'</p>';
 } else if(view==='evaluation'){
   c.innerHTML=hero('Agent evaluation','Verify core conversation and TMS behaviors.', '<button class="btn primary" data-action="evaluate">'+icon('chart')+' Run checks</button>')+'<section class="panel widepanel"><h2>Behavior checks</h2><p>Run deterministic smoke checks against the local pilot adapter. The full 300-conversation evaluation is available through the project’s evaluation script.</p>'+(evaluation?evaluation.map(r=>'<div class="evalrow"><span>'+esc(r.name)+'</span>'+'<span class="badge '+(r.passed?'resolved':'handoff')+'">'+(r.passed?'Passed':'Failed')+'</span>'+'</div>').join('') :'<div class="empty">Run checks to see results.</div>')+'</section>'+modelPanel()+costPanel();
 } else {
   c.innerHTML=hero('Operations runbook','A guide to the pilot workflow and its boundaries.')+'<section class="panel widepanel"><h2>From failed attempt to resolution</h2><h3>1. Contact</h3><p>New NDRs open a reason-specific chat. Customers can respond in English, Hindi, Hinglish or Tamil.</p><h3>2. Resolve</h3><p>Collect a valid delivery slot, corrected address or prepaid preference. The agent confirms successful TMS updates. A refusal becomes an RTO.</p><h3>3. Handle exceptions</h3><p>Take over a conversation to reply as operations and record an outcome. After one unanswered reminder, the desk receives the case.</p><h3>4. Safety</h3><p>STOP opts the customer out. The agent never promises refunds, discounts or free delivery. The prototype keeps customer data out of model prompts and application logs.</p></section>';
 }
}
function updateRows(){const el=document.querySelector('#rows');if(!el)return;el.innerHTML=rows();document.querySelector('#queue-count').textContent=filtered().length;document.querySelector('.panelfoot').innerHTML='<span id="queue-foot">Showing '+Math.min(limit,filtered().length)+' of '+filtered().length+' shipments</span>'+(filtered().length>limit?'<button class="pill" data-action="more">Show more</button>':'<span>IST</span>')}
async function act(action,body={}){
 if(busy)return;busy=true;
 try{const s=await api('/api/shipments/'+encodeURIComponent(selected)+'/'+action,body);data.shipments=data.shipments.map(x=>x.awb===s.awb?s:x);await load();toast(action==='takeover'?'Conversation assigned to operations':action==='outcome'?'Outcome recorded':'Updated')}catch(e){toast(e.message)}finally{busy=false}
}
function outcomeModal(){
 const m=document.createElement('div');m.className='modalback';m.innerHTML='<form class="modal" id="outcome-form"><h2>Record outcome</h2><label>Action</label><select name="action"><option value="reattempt">Schedule re-attempt</option><option value="address_update">Update address</option><option value="prepaid">Switch to prepaid</option><option value="rto">Confirm return</option><option value="opt_out">Opt out</option></select><div id="fields"></div><div class="modalbuttons"><button type="button" class="btn" data-action="cancel">Cancel</button><button class="btn primary">Save outcome</button></div></form>';
 document.body.append(m);
 const form=m.querySelector('form');
 const fields=()=>{const a=form.elements.action.value;form.querySelector('#fields').innerHTML=a==='reattempt'?'<label>Date</label><input name="date" type="date" required><label>Slot</label><select name="slot"><option>morning</option><option>afternoon</option><option>evening</option></select>':a==='address_update'?['line1','landmark','city','pincode'].map(k=>'<label>'+k+'</label><input name="'+k+'" required>').join(''):a==='rto'?'<label>Reason</label><input name="reason" value="Customer refused delivery">':''};
 form.elements.action.onchange=fields;fields();
}
document.addEventListener('input',e=>{
 if(e.target.id==='message-cost'){
  const sent=data.shipments.reduce((n,s)=>n+s.messages.filter(m=>['agent','operator'].includes(m.role)).length,0),r=data.metrics.rescued||0;
  const price=Number(e.target.value);document.querySelector('#cost-result').textContent=r&&price>=0?'₹'+(sent*price/r).toFixed(2):'—';
 }
 if(e.target.id==='search'){search=e.target.value;limit=50;updateRows()}});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.scenario){
   if(busy)return;busy=true;b.disabled=true;
   try{
    const s=await api('/api/demo/scenario',{kind:b.dataset.scenario});selected=s.awb;tab='conversation';filter='all';search='';await load();toast('Scenario completed');
   }catch(err){toast(err.message)}finally{busy=false;b.disabled=false}
   return;
 }
 if(b.dataset.view){view=b.dataset.view;filter='all';search='';limit=50;render();return}
 if(b.dataset.select){selected=b.dataset.select;tab='conversation';render();return}
 if(b.dataset.filter){filter=b.dataset.filter;render();return}
 if(b.dataset.tab){tab=b.dataset.tab;render();return}
 const a=b.dataset.action;if(!a)return;
 if(a==='refresh'){try{await load();toast('Workspace refreshed')}catch(err){toast(err.message)}}
 else if(a==='more'){limit+=50;render()}
 else if(a==='cancel') b.closest('.modalback').remove();
 else if(a==='outcome')outcomeModal();
 else if(a==='evaluate'){b.disabled=true;try{evaluation=await api('/api/evaluation',{});render();toast('Behavior checks complete')}catch(err){toast(err.message);b.disabled=false}}
 else if(['takeover','contact','retry'].includes(a))await act(a);
});
document.addEventListener('submit',async e=>{
 if(e.target.id==='compose'){e.preventDefault();const text=e.target.elements.text.value.trim();if(!text)return;const s=data.shipments.find(x=>x.awb===selected);await act('message',{text,role:s.owner==='human'?'operator':'customer'});}
 if(e.target.id==='outcome-form'){e.preventDefault();const values=Object.fromEntries(new FormData(e.target));const {action,...payload}=values;e.target.closest('.modalback').remove();await act('outcome',{action,payload});}
});
load().catch(e=>{app.innerHTML='<div class="empty">Unable to load workspace. '+esc(e.message)+'</div>'});

// Refresh the live queue without interrupting a conversation being composed.
setInterval(async()=>{
 if(data.mode!=='live'||busy||document.activeElement?.matches('input,textarea,select')||document.querySelector('.modalback'))return;
 try {
  const latest=await api('/api/overview');
  if(JSON.stringify(latest.shipments)!==JSON.stringify(data.shipments)){data=latest;render();}
 } catch {}
},15000);
