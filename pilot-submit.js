(()=>{'use strict';
const form=document.querySelector('#intake');
if(!form)return;
const msg=document.querySelector('#result');
const button=form.querySelector('button[type=submit]');
let pending;
function display(s){msg.textContent=s;msg.hidden=false;msg.focus();}
const sample=document.querySelector('#sample');
if(sample)sample.addEventListener('click',()=>{
 const demo={name:'VIVCO QA',email:'pilot-intake-qa@example.com',brand:'Sample Sorrel',pack:'500 bottles, 12 oz',destination:'St. Croix',selling:'yes',timing:'90',budget:'yes',formula:'complete',production:'searching',run_budget:'$8,000 USD',approval:'yes',blocker:'Need a qualified bottling partner with capacity this quarter.'};
 for(const [key,value] of Object.entries(demo))form.elements.namedItem(key).value=value;
 msg.hidden=true;
});
button.disabled=false;
form.addEventListener('submit',async e=>{
 e.preventDefault(); if(button.disabled)return; button.disabled=true;
 const v=Object.fromEntries(new FormData(form));
 const key=JSON.stringify(v); if(pending?.key!==key)pending={key,requestId:crypto.randomUUID()};
 try{
   const res=await fetch('/api/pilot-intake',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...v,requestId:pending.requestId}),signal:AbortSignal.timeout(15000)});
   const answer=await res.json();
   if(!res.ok||answer.ok!==true)throw Object.assign(new Error(),{status:res.status});
   form.reset();pending=undefined;
   display('Thanks. VIVCO received your request and will review your run details. No payment was taken.');
 }catch(e){display(e.status===429?'Too many requests right now. Your answers are still here. Please try again later.':'We couldn’t confirm receipt. Your answers are still here. Please try again.');}
 finally{button.disabled=false;}
});
})();
