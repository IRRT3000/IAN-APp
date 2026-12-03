import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(18,19,45,{ai:false});
await page.getByLabel('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
let t=await text(page); let i=t.indexOf('En curso'); console.log('ENTRENOS:',t.slice(0,600).replace(/\n+/g,' | '));
const r=page.getByText('Reanudar',{exact:false}); console.log('reanudar?',await r.count());
if(!(await page.getByText('Usar lo de la última vez').count())) await c(page,'Empezar ejercicio',{w:1200});
t=await text(page); i=t.indexOf('En curso'); console.log(t.slice(i,i+400).replace(/\n+/g,' | '));
if(!(await page.getByText('Usar lo de la última vez').count())){ await page.getByLabel('Ejercicio reciente: Prensa de piernas 45°',{exact:true}).first().click(); await page.waitForTimeout(2000);} 
await c(page,'Usar lo de la última vez',{w:1000});
t=await text(page); i=t.indexOf('En curso'); console.log('ULTIMA:',t.slice(i,i+600).replace(/\n+/g,' | ')); await inputs(page);
const v=page.getByText(/Volver a la sugerencia/); console.log('volver count',await v.count()); if(await v.count()){ await v.last().click(); await page.waitForTimeout(800); await inputs(page);} 
await page.getByLabel('Descartar sesión activa').last().click(); await page.waitForTimeout(1000);
t=await text(page); console.log('DESCARTAR:',t.slice(-400).replace(/\n+/g,' | '));
await ctx.close();
