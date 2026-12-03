import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(17,13,0,{ai:false});
await page.getByLabel('Nutrición',{exact:true}).last().click(); await page.waitForTimeout(2000);
let t=await text(page); let i=t.indexOf('Calorías'); console.log(t.slice(i,i+300).replace(/\n+/g,' | '));
await page.getByLabel('Editar meta diaria').first().click(); await page.waitForTimeout(1500);
await page.getByLabel('Usar meta automática').last().click(); await page.waitForTimeout(1500);
t=await text(page); console.log('TRAS:',t.slice(-300).replace(/\n+/g,' | '));
const o=await ls(page); console.log(o['@fitness_tracker_meta_nutricion_v1']);
await ctx.close();
