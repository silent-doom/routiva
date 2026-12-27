import http from 'node:http';
import {readFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join, extname} from 'node:path';
import {randomUUID, createHash, timingSafeEqual} from 'node:crypto';
import {Store} from './store.js';
import {runChecks} from './checks.js';
import {modelReport} from './intent.js';
import {productBrand,htmlText} from './product-brand.js';
import {TmsClient, LocalTms, DEFAULT_TMS} from './tms.js';
import {fromEvent, seed, contact, customerTurn, manualOutcome, metrics, publicShipment, message, timeline, reminder, handoffExpired, commit, runScenario} from './service.js';

if(existsSync('.env')) process.loadEnvFile('.env');
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const store=new Store(process.env.DATABASE_PATH||join(root,'data','rescue.sqlite'));
seed(store);
const liveEnabled=process.env.TMS_SYNC_ENABLED==='true';
if(liveEnabled && (!process.env.TMS_API_KEY || !process.env.CONSOLE_PASSWORD)) throw new Error('Live console requires TMS_API_KEY and CONSOLE_PASSWORD');
const local=new LocalTms(store);
const clients=new Map(), evalSessions=new Map(), evalByShipment=new Map(), locks=new Map();
function client(key) {
  const id=createHash('sha256').update(key).digest('hex');
  if(!clients.has(id)) clients.set(id,new TmsClient(key,{base:process.env.TMS_BASE_URL||DEFAULT_TMS}));
  return clients.get(id);
}
const live=liveEnabled?client(process.env.TMS_API_KEY):null;
function serial(key,fn) {
  const last=locks.get(key)||Promise.resolve();
  const task=last.catch(()=>{}).then(fn);
  locks.set(key,task);
  task.finally(()=>{if(locks.get(key)===task)locks.delete(key)}).catch(()=>{});
  return task;
}
let syncState={running:false,lastAt:null,error:null,count:0};
async function sync() {
  if(!live || syncState.running) return;
  syncState.running=true;syncState.error=null;
  try {
    for await (const e of live.events()) {
      const old=store.shipment(e.awb);
      if(!old) {
        const s=fromEvent(e);contact(s);store.save(s);
      }
      syncState.count++;
    }
    syncState.lastAt=new Date().toISOString();
  } catch { syncState.error='TMS sync paused. It will retry on the next cycle.'; }
  finally {syncState.running=false;}
}
if(live) {void sync();setInterval(()=>{syncState.count=0;void sync()},15*60000).unref();}
setInterval(()=>{
  for(const {s} of evalSessions.values()) {reminder(s);handoffExpired(s);}
  for(const s of store.list()) {
    if(locks.has(s.awb)) continue;
    if(reminder(s)||handoffExpired(s)) store.save(s);
  }
},60000).unref();

function json(res,status,data) {
  res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
  res.end(JSON.stringify(data));
}
async function body(req) {
  let text='';
  for await(const chunk of req) {text+=chunk;if(text.length>16000)throw new Error('Request too large');}
  try{return JSON.parse(text||'{}')}catch{throw new Error('Invalid JSON')}
}
function equal(a,b) {
  const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);
}
function consoleAllowed(req) {
  if(!liveEnabled) return true;
  const expected='Basic '+Buffer.from('ops:'+process.env.CONSOLE_PASSWORD).toString('base64');
  return equal(req.headers.authorization||'',expected);
}
function visible(s,workspace){return s && s.mode===(workspace==='demo'?'demo':'live') && (workspace==='demo'||liveEnabled);}
async function evalRoute(req,res,path) {
  if(process.env.EVAL_ENABLED!=='true') return json(res,404,{error:'Evaluation endpoints disabled'});
  const data=await body(req);
  if(path==='/api/eval/conversations') {
    if(typeof data.awb!=='string'||typeof data.tms_api_key!=='string'||!data.awb||!data.tms_api_key||data.awb.length>100||data.tms_api_key.length>500) return json(res,400,{error:'awb and tms_api_key are required'});
    const tms=client(data.tms_api_key);
    const identity=createHash('sha256').update(data.tms_api_key+'\0'+data.awb).digest('hex');
    return serial('eval-start:'+identity,async()=>{
      const existing=evalByShipment.get(identity);
      if(existing && evalSessions.has(existing)) return json(res,200,{conversation_id:existing,messages:[{text:evalSessions.get(existing).s.messages[0].text}]});
      const page=await tms.request('/v1/ndr?awb='+encodeURIComponent(data.awb));
      const event=(page.data||[]).find(e=>e.awb===data.awb);
      if(!event) return json(res,404,{error:'NDR not found'});
      const s=fromEvent(event,'eval');contact(s);
      const id=randomUUID();evalSessions.set(id,{s,tms,at:Date.now()});evalByShipment.set(identity,id);
      return json(res,200,{conversation_id:id,messages:[{text:s.messages[0].text}]});
    });
  }
  const match=path.match(/^\/api\/eval\/conversations\/([^/]+)\/messages$/);
  if(match) {
    const session=evalSessions.get(match[1]);
    if(!session) return json(res,404,{error:'Conversation not found'});
    if(typeof data.text!=='string'||!data.text.trim())return json(res,400,{error:'text is required'});
    return serial('eval:'+match[1],async()=>{
      const texts=await customerTurn(session.s,data.text,session.tms);
      return json(res,200,{messages:texts.map(text=>({text}))});
    });
  }
  return json(res,404,{error:'Not found'});
}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost'),path=url.pathname;
    if(req.method==='POST' && path.startsWith('/api/eval/')) return await evalRoute(req,res,path);
    const workspace=url.searchParams.get('workspace')==='demo'?'demo':'ops';
    const needsConsole=path==='/operations'||path==='/api/sync'||
      ((path==='/api/overview'||path.startsWith('/api/shipments/'))&&workspace!=='demo');
    if(needsConsole&&!consoleAllowed(req)) {res.writeHead(401,{'www-authenticate':'Basic realm="NDR Operations"'});return res.end('Sign in to the operations console.');}
    if(req.method==='GET' && path==='/api/brand') return json(res,200,productBrand());
    if(req.method==='POST' && path==='/api/demo/scenario') {
      const data=await body(req);
      const s=await runScenario(data.kind,local);store.save(s);
      return json(res,200,publicShipment(s));
    }
    if(req.method==='POST' && path==='/api/evaluation') return json(res,200,await runChecks());
    if(req.method==='GET' && path==='/api/overview') {
      const rows=store.list().filter(s=>visible(s,workspace)).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
      return json(res,200,{mode:workspace==='demo'?'demo':liveEnabled?'live':'disconnected',metrics:metrics(rows),shipments:rows.map(publicShipment),sync:syncState,model:modelReport()});
    }
    if(req.method==='POST' && path==='/api/sync') {
      if(!live)return json(res,400,{error:'Configure a TMS tenant to sync'});
      void sync();return json(res,202,{ok:true});
    }
    const match=path.match(/^\/api\/shipments\/([^/]+)\/(message|takeover|outcome|contact|retry)$/);
    if(req.method==='POST' && match) {
      const awb=decodeURIComponent(match[1]),action=match[2],data=await body(req);
      return await serial(awb,async()=>{
        const s=store.shipment(awb);if(!visible(s,workspace))return json(res,404,{error:'Shipment not found'});
        const tms=s.mode==='live'?live:local;
        if(action==='contact') contact(s);
        if(action==='takeover') {
          if(s.status==='opted_out') throw new Error('Customer has opted out');
          s.owner='human';s.status='handoff';timeline(s,'HANDOFF','Operations agent took over');
        }
        if(action==='message') {
          if(typeof data.text!=='string'||!data.text.trim()||data.text.length>2000)throw new Error('Enter a message of up to 2000 characters');
          if(data.role==='operator') {
            if(s.owner!=='human'||s.status==='opted_out')throw new Error('Take over before sending an operator message');
            message(s,'operator',data.text.trim());timeline(s,'OPERATOR_MESSAGE','Operations agent replied');
          } else await customerTurn(s,data.text.trim(),tms);
        }
        if(action==='outcome') await manualOutcome(s,data.action,data.payload||{},tms);
        if(action==='retry') {
          if(!s.pending) throw new Error('No pending update');
          if(s.pending.action==='opt_out') await commit(s,'opt_out',{},tms);
          else await manualOutcome(s,s.pending.action,s.pending.payload,tms);
          delete s.pending;
        }
        store.save(s);return json(res,200,publicShipment(s));
      });
    }
    const pages={'/':'home.html','/operations':'index.html','/demo':'index.html'};
    const assets=['/app.js','/styles.css','/product.css','/mark.svg','/brand.svg','/route-map.svg',
      '/fonts/plex-sans-400.ttf','/fonts/plex-sans-500.ttf','/fonts/plex-sans-600.ttf',
      '/fonts/plex-sans-700.ttf','/fonts/plex-mono-400.ttf','/fonts/LICENSE.txt'];
    if(req.method==='GET' && (Object.hasOwn(pages,path)||assets.includes(path))) {
      const file=join(root,'public',pages[path]||path.slice(1));
      res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'});
      if(Object.hasOwn(pages,path)) {
        const b=productBrand();
        return res.end(readFileSync(file,'utf8').replaceAll('{{PRODUCT_NAME}}',htmlText(b.name)).replaceAll('{{PRODUCT_LABEL}}',htmlText(b.label)));
      }
      return res.end(readFileSync(file));
    }
    return json(res,404,{error:'Not found'});
  } catch(e) {return json(res,400,{error:String(e.message||'Request failed').slice(0,180)});}
});
server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('NDR Rescue listening on port '+(process.env.PORT||3000)));
