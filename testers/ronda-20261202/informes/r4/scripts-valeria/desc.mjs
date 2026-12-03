import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(18,19,55,{ai:false});
await page.getByLabel('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2500);
await page.getByLabel('Descartar sesión activa').last().click(); await page.waitForTimeout(1000);
let t=await text(page); console.log(t.slice(-400).replace(/\n+/g,' | '));
const d=page.getByText(/^Descartar$/); if(await d.count()){ await d.last().click(); await page.waitForTimeout(1200);} 
t=await text(page); console.log('TRAS:',t.slice(0,500).replace(/\n+/g,' | '));
const o=await ls(page); console.log((o['@fitness_tracker_entrenamientos_v1'].match(/"fecha":"2026-12-18"/g)||[]).length, Object.keys(o).filter(k=>/sesion|live|activa/i.test(k)));
await ctx.close();
