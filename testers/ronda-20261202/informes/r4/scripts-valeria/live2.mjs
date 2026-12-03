import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(18,19,40,{ai:false});
await page.getByLabel('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
await c(page,'Empezar ejercicio',{w:1200});
await page.getByLabel('Ejercicio reciente: Prensa de piernas 45°',{exact:true}).first().click(); await page.waitForTimeout(2000);
let t=await text(page); let i=t.indexOf('En curso'); console.log(t.slice(i,i+900).replace(/\n+/g,' | ')); await inputs(page);
await shot(page,'16-live-una-sugerencia');
const f=page.getByLabel('Repeticiones, serie 1',{exact:true}); await f.click(); await f.fill('10'); await page.waitForTimeout(800);
t=await text(page); i=t.indexOf('En curso'); console.log('TRAS EDITAR:',t.slice(i,i+900).replace(/\n+/g,' | '));
const v=page.getByText(/Volver a la sugerencia/); if(await v.count()){ await v.last().click(); await page.waitForTimeout(800); await inputs(page);} 
const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean)); console.log(b.slice(-14).join(' || '));
await ctx.close();
