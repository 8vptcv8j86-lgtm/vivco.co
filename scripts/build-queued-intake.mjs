import {readFile,writeFile,cp,mkdir,rm} from 'node:fs/promises';
const isQA=process.argv.includes('--qa');
const m={
 '/':['index.html','text/html;charset=utf-8'],
 '/caribbean-beverage-co-packer.html':['caribbean-beverage-co-packer.html','text/html;charset=utf-8'],
 '/assets/guide.css':['assets/guide.css','text/css;charset=utf-8'],
 '/privacy':['privacy.html','text/html;charset=utf-8'],
 '/privacy.html':['privacy.html','text/html;charset=utf-8'],
 '/payment-success':['payment-success.html','text/html;charset=utf-8'],
 '/payment-success.html':['payment-success.html','text/html;charset=utf-8'],
 '/robots.txt':['robots.txt','text/plain;charset=utf-8'],
 '/sitemap.xml':['sitemap.xml','application/xml;charset=utf-8'],
 '/assets/vivco-logo.png':['assets/vivco-logo.png','image/png'],
 '/assets/vivco-logo.webp':['assets/vivco-logo.webp','image/webp'],
 '/assets/favicon.png':['assets/favicon.png','image/png'],
 '/assets/site.css':['assets/site.css','text/css;charset=utf-8'],
 '/assets/site.js':['assets/site.js','text/javascript;charset=utf-8'],
 '/pilot-submit.js':['pilot-submit.js','text/javascript;charset=utf-8']
};
const out={};
const entries=isQA?Object.entries(m).filter(([k])=>k==='/'||k==='/pilot-submit.js'):Object.entries(m);
for (const [k,[f,type]] of entries) out[k]=[type,(await readFile(f)).toString('base64')];
const template=await readFile('intake-worker.mjs','utf8');
const runtime=`
const assets=${JSON.stringify(out)};
export default {async fetch(req,env) {
 const p=new URL(req.url).pathname;
 if(p==='/api/pilot-intake')return intake(req,env,${isQA});
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405});
 const a=Object.hasOwn(assets,p)?assets[p]:null;
 if(!a)return new Response('Not found',{status:404});
 return new Response(req.method==='HEAD'?null:Uint8Array.from(atob(a[1]),c=>c.charCodeAt(0)),{headers:{
 'content-type':a[0],'x-content-type-options':'nosniff',
 'content-security-policy':"form-action 'none'; frame-ancestors 'none'; connect-src 'self'",
 'referrer-policy':'strict-origin-when-cross-origin',
 'cache-control':p.startsWith('/assets/')?'public, max-age=300':'no-store'
 }});
}};`;
await rm('dist',{recursive:true,force:true});
await mkdir('dist/.openai',{recursive:true});
await mkdir('dist/server',{recursive:true});
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await cp('drizzle','dist/drizzle',{recursive:true});
await writeFile('dist/server/index.js',template+'\n'+runtime);
