import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,7,53,{ai:true});
await page.getByLabel('Abrir configuración').first().click(); await page.waitForTimeout(1500);
await c(page,'Clave de Gemini',{w:1500});
const f=page.getByLabel('Clave de Gemini',{exact:true}).last(); await f.click(); await f.fill(process.env.GEMINI_KEY);
await c(page,'Probar y guardar clave',{w:8000});
let t=await text(page); t=t.slice(t.lastIndexOf('Estudio\n')+8); const i=t.indexOf('Clave de Gemini'); console.log(t.slice(i,i+700).replace(/AIza\S*/g,'***').replace(/\n+/g,' | '));
await ctx.close();
