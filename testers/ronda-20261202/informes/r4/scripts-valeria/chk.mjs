import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,8,6,{ai:false});
const o=await ls(page); for(const k in o) if(!/cambios_fisicos|perfil_v1/.test(k)) console.log(k,o[k].slice(0,500));
await page.getByLabel('Abrir configuración').first().click(); await page.waitForTimeout(1200);
console.log(await page.evaluate(()=>[...document.querySelectorAll('input[type=checkbox]')].map(e=>e.getAttribute('aria-label')+'='+e.checked)));
let t=await text(page); t=t.slice(t.lastIndexOf('Estudio\n')+8); console.log(t.slice(0,1500).replace(/\n+/g,' | '));
await ctx.close();
