import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,8,6,{ai:false});
await page.getByLabel('Abrir configuración').first().click(); await page.waitForTimeout(1200);
console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].filter(e=>e.offsetParent).map(e=>e.getAttribute('aria-label')+'@'+(e.getAttribute('role')||e.tagName)).filter(x=>/Estudio|Entreno|meta|Meta/.test(x))));
let t=await text(page); const i=t.indexOf('Configuración'); console.log(t.slice(i,i+1500).replace(/\n+/g,' | '));
await ctx.close();
