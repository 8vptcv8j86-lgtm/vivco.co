const allowed = {
  selling: ['yes','no'], timing:['90','180','later','unknown'],
  budget:['yes','partial','no'], approval:['yes','other','lower','no'],
  formula:['complete','finalizing','formulator','assistance'],
  production:['internal','kitchen','manufacturer','searching','not_yet']
};
const bounds={name:100,email:180,brand:160,pack:160,destination:120,run_budget:120,blocker:300};
export function checkInput(x) {
  if (!x || Array.isArray(x) || typeof x!=='object' || x.website!=='' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x.requestId??'')) return null;
  const out={requestId:x.requestId};
  for(const [k,n] of Object.entries(bounds)) {
    if (typeof x[k]!=='string') return null;
    const t=x[k].trim();
    if (!t || t.length>n || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(t)) return null;
    out[k]=t;
  }
  out.email=out.email.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)) return null;
  for(const [k,list] of Object.entries(allowed)) {
    if (!list.includes(x[k])) return null;
    out[k]=x[k];
  }
  out.qualified=out.selling==='yes' && ['90','180'].includes(out.timing) && out.budget==='yes' && out.approval==='yes' &&
    ['complete','formulator'].includes(out.formula) && out.production!=='not_yet';
  return out;
}
const response=(status, body)=>Response.json(body,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
async function readBounded(req) {
  if (!req.body || Number(req.headers.get('content-length')??0)>8192) return null;
  const reader=req.body.getReader(); const decoder=new TextDecoder(); let t='',n=0;
  try { for (;;) { const a=await reader.read(); if(a.done)break; n+=a.value.length; if(n>8192){await reader.cancel();return null;} t+=decoder.decode(a.value,{stream:true}); } return JSON.parse(t+decoder.decode()); } catch{return null;}
}
async function sha(text) {
  const b=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)));
  return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
}
export async function intake(request,env,qa) {
  if(request.method!=='POST')return response(405,{ok:false});
  if(request.headers.get('origin')!==new URL(request.url).origin ||
    request.headers.get('sec-fetch-site')==='cross-site' ||
    !/^application\/json(?:;|$)/i.test(request.headers.get('content-type')??''))
    return response(403,{ok:false});
  const x=checkInput(await readBounded(request));
  if(!x || (qa && x.email!=='pilot-intake-qa@example.com') || (!qa && x.email==='pilot-intake-qa@example.com'))return response(400,{ok:false});
  if(!env?.PILOT_DB)return response(503,{ok:false});
  const payloadHash=await sha(JSON.stringify(x));
  try {
    const db=env.PILOT_DB;
    const old=await db.prepare('SELECT payload_hash FROM pilot_submissions WHERE request_id = ?').bind(x.requestId).first();
    if(old)return response(old.payload_hash===payloadHash?200:409,{ok:old.payload_hash===payloadHash});
    const now=new Date().toISOString();
    const out=await db.prepare(`INSERT INTO pilot_submissions
      (request_id,payload_hash,submitted_at,email,name,brand,pack,destination,selling,timing,budget,formula,production,run_budget,approval,blocker,qualified,fee_usd)
      SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,750
      WHERE (SELECT COUNT(*) FROM pilot_submissions WHERE submitted_at >= ?) < 40
        AND (SELECT COUNT(*) FROM pilot_submissions WHERE email = ? AND submitted_at >= ?) < 4
      ON CONFLICT(request_id) DO NOTHING`).bind(
        x.requestId,payloadHash,now,x.email,x.name,x.brand,x.pack,x.destination,x.selling,x.timing,x.budget,x.formula,x.production,x.run_budget,x.approval,x.blocker,Number(x.qualified),
        new Date(Date.now()-60000).toISOString(),x.email,new Date(Date.now()-3600000).toISOString()).run();
    if(out?.meta?.changes===1)return response(201,{ok:true});
    const again=await db.prepare('SELECT payload_hash FROM pilot_submissions WHERE request_id = ?').bind(x.requestId).first();
    if(again)return response(again.payload_hash===payloadHash?200:409,{ok:again.payload_hash===payloadHash});
    return response(429,{ok:false});
  }catch{return response(503,{ok:false});}
}
