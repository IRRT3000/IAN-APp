import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,8,40,{ai:false});
await c(page,'Registrar',{w:1000}); await c(page,'Comida',{w:1500});
let t=await text(page); console.log(t.slice(t.lastIndexOf('Físico\n')+7).replace(/\n+/g,' | ').slice(0,2500));
await inputs(page);
const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=tab]')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean)); console.log(b.slice(b.indexOf('Físico')+1).join(' || '));
await shot(page,'tmp-nut');
await ctx.close();
