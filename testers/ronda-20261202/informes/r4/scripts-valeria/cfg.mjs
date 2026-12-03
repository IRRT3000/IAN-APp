import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,7,50,{ai:false});
let t=await text(page); console.log(t.slice(0,700).replace(/\n/g,' | '));
await page.getByLabel('Abrir configuración').first().click(); await page.waitForTimeout(1500);
t=await text(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8).slice(0,3000).replace(/\n+/g,' | '));
await inputs(page);
await ctx.close();
