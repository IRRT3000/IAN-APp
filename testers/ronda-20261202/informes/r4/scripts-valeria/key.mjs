import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,7,52,{ai:false});
await page.getByLabel('Abrir configuración').first().click(); await page.waitForTimeout(1500);
await c(page,'Clave de Gemini',{w:1500});
let t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(-1200).replace(/\n+/g,' | '));
const fields=await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(e=>e.offsetParent).map(e=>e.placeholder+'|'+e.getAttribute('aria-label')+'|'+e.type));
console.log(fields);
const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean)); console.log(b.slice(-12).join(' || '));
await ctx.close();
